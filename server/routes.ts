import type { Express, Request, Response, NextFunction } from "express";
import { createServer, type Server } from "http";
import { storage } from "./storage";
import { createReservationRequestSchema, searchRoomsRequestSchema } from "@shared/schema";
import { createClient } from "@supabase/supabase-js";
import { differenceInDays, eachDayOfInterval, parseISO, format, startOfMonth, endOfMonth } from "date-fns";
import { sendReservationSMS, sendReservationEmail, sendStatusUpdateNotifications } from "./notifications";

// Initialize Supabase client for auth verification
const supabaseUrl = process.env.SUPABASE_URL || process.env.VITE_SUPABASE_URL || "";
const supabaseAnonKey = process.env.SUPABASE_ANON_KEY || process.env.VITE_SUPABASE_ANON_KEY || "";
const supabase = createClient(supabaseUrl, supabaseAnonKey, {
  auth: {
    persistSession: false,
    autoRefreshToken: false,
    detectSessionInUrl: false,
  }
});

// Auth middleware to verify Supabase JWT
async function authMiddleware(req: Request, res: Response, next: NextFunction) {
  const authHeader = req.headers.authorization;
  if (!authHeader?.startsWith("Bearer ")) {
    console.log('[Auth Middleware] Missing auth header');
    return res.status(401).json({ error: "Token de autenticação em falta" });
  }

  const token = authHeader.split(" ")[1];
  console.log('[Auth Middleware] Token received, length:', token?.length);
  
  const { data: { user }, error } = await supabase.auth.getUser(token);

  if (error || !user) {
    console.log('[Auth Middleware] Token validation error:', error?.message);
    return res.status(401).json({ error: "Token inválido" });
  }

  console.log('[Auth Middleware] User validated:', user.email);
  (req as any).user = user;
  next();
}

// Admin middleware
async function adminMiddleware(req: Request, res: Response, next: NextFunction) {
  const user = (req as any).user;
  if (!user) {
    return res.status(401).json({ error: "Não autenticado" });
  }

  const profile = await storage.getUserProfile(user.id);
  if (!profile || profile.role !== "admin") {
    return res.status(403).json({ error: "Acesso negado" });
  }

  next();
}

export async function registerRoutes(
  httpServer: Server,
  app: Express
): Promise<Server> {
  
  // =====================
  // PUBLIC ROUTES
  // =====================

  // Get user profile by ID (requires auth - user can only fetch own profile)
  app.get("/api/profiles/:id", authMiddleware, async (req, res) => {
    try {
      const { id } = req.params;
      const user = (req as any).user;
      
      // Verificar que o utilizador só pode obter o seu próprio perfil
      if (user.id !== id) {
        return res.status(403).json({ error: "Acesso negado" });
      }
      
      const profile = await storage.getUserProfile(id);
      
      if (!profile) {
        // Return default user role if no profile exists
        return res.json({ id, role: 'user' });
      }
      
      res.json(profile);
    } catch (error) {
      console.error("Error fetching profile:", error);
      res.json({ id: req.params.id, role: 'user' });
    }
  });

  // Update user profile (requires auth - user can only update own profile)
  app.patch("/api/profiles/:id", authMiddleware, async (req, res) => {
    try {
      const { id } = req.params;
      const user = (req as any).user;
      
      // Verificar que o utilizador só pode atualizar o seu próprio perfil
      if (user.id !== id) {
        return res.status(403).json({ error: "Acesso negado" });
      }
      
      // Validar payload - campos de texto opcionais
      const { fullName, phone, address, city, postalCode, country } = req.body;
      const stringFields = { fullName, phone, address, city, postalCode, country };
      
      for (const [key, value] of Object.entries(stringFields)) {
        if (typeof value !== 'undefined' && value !== null && typeof value !== 'string') {
          return res.status(400).json({ error: `${key} deve ser uma string` });
        }
      }
      
      const updated = await storage.updateUserProfile(id, { 
        fullName, 
        phone, 
        address,
        city,
        postalCode,
        country
      });
      
      if (!updated) {
        return res.status(404).json({ error: "Perfil não encontrado" });
      }
      
      res.json(updated);
    } catch (error) {
      console.error("Error updating profile:", error);
      res.status(500).json({ error: "Erro ao atualizar perfil" });
    }
  });

  // Get all active rooms with category info and current price
  app.get("/api/rooms", async (req, res) => {
    try {
      const rooms = await storage.getActiveRooms();
      const allRoomNumbers = await storage.getRoomNumbers();
      const categories = await storage.getRoomCategories();
      const seasons = await storage.getSeasons();
      const prices = await storage.getPrices();

      // Filter rooms that have at least one room number configured
      const roomsWithNumbers = rooms.filter(room => 
        allRoomNumbers.some(rn => rn.roomId === room.id && rn.isActive)
      );

      // Find current season
      const today = format(new Date(), "yyyy-MM-dd");
      const currentSeason = seasons.find(
        s => s.isActive && s.startDate <= today && s.endDate >= today
      );

      // Enrich rooms with category and price
      const enrichedRooms = roomsWithNumbers.map(room => {
        const category = categories.find(c => c.id === room.categoryId);
        let pricePerNight = null;
        
        if (currentSeason) {
          const price = prices.find(
            p => p.categoryId === room.categoryId && p.seasonId === currentSeason.id
          );
          pricePerNight = price ? parseFloat(price.pricePerNight) : null;
        }

        return {
          ...room,
          category: category?.name || room.categoryId,
          pricePerNight,
        };
      });

      res.json(enrichedRooms);
    } catch (error) {
      console.error("Error fetching rooms:", error);
      res.status(500).json({ error: "Erro ao obter quartos" });
    }
  });

  // Get a single room
  app.get("/api/rooms/:id", async (req, res) => {
    try {
      const room = await storage.getRoom(parseInt(req.params.id));
      if (!room) {
        return res.status(404).json({ error: "Quarto não encontrado" });
      }
      res.json(room);
    } catch (error) {
      res.status(500).json({ error: "Erro ao obter quarto" });
    }
  });

  // Search available rooms
  app.post("/api/rooms/search", async (req, res) => {
    try {
      const parsed = searchRoomsRequestSchema.safeParse(req.body);
      if (!parsed.success) {
        return res.status(400).json({ error: "Dados inválidos", details: parsed.error.errors });
      }

      const { checkIn, checkOut, adults, children } = parsed.data;
      const availableRooms = await storage.getAvailableRooms(checkIn, checkOut, adults, children);
      
      // Calculate prices for the date range
      const categories = await storage.getRoomCategories();
      const seasons = await storage.getSeasons();
      const prices = await storage.getPrices();

      const enrichedRooms = await Promise.all(availableRooms.map(async room => {
        const category = categories.find(c => c.id === room.categoryId);
        const totalPrice = room.categoryId 
          ? await calculateTotalPrice(room.categoryId, checkIn, checkOut, seasons, prices)
          : null;

        return {
          ...room,
          category: category?.name || room.categoryId,
          totalPrice,
          nights: differenceInDays(parseISO(checkOut), parseISO(checkIn)),
        };
      }));

      res.json(enrichedRooms);
    } catch (error) {
      console.error("Error searching rooms:", error);
      res.status(500).json({ error: "Erro ao pesquisar quartos" });
    }
  });

  // Get published news
  app.get("/api/news", async (req, res) => {
    try {
      const newsItems = await storage.getPublishedNews();
      res.json(newsItems);
    } catch (error) {
      res.status(500).json({ error: "Erro ao obter notícias" });
    }
  });

  // Get single news item
  app.get("/api/news/:id", async (req, res) => {
    try {
      const newsItem = await storage.getNewsItem(parseInt(req.params.id));
      if (!newsItem || !newsItem.isPublished) {
        return res.status(404).json({ error: "Notícia não encontrada" });
      }
      res.json(newsItem);
    } catch (error) {
      res.status(500).json({ error: "Erro ao obter notícia" });
    }
  });

  // Get room categories
  app.get("/api/categories", async (req, res) => {
    try {
      const categories = await storage.getRoomCategories();
      res.json(categories);
    } catch (error) {
      res.status(500).json({ error: "Erro ao obter categorias" });
    }
  });

  // =====================
  // AUTHENTICATED ROUTES
  // =====================

  // Get or create user profile
  app.post("/api/auth/profile", authMiddleware, async (req, res) => {
    try {
      const user = (req as any).user;
      console.log("Profile request for user:", user.id, user.email);
      
      let profile = await storage.getUserProfile(user.id);
      console.log("Existing profile:", profile);
      
      if (!profile) {
        console.log("Creating new profile for:", user.id);
        profile = await storage.createUserProfile({
          id: user.id,
          email: user.email || "",
          role: "user",
          createdAt: new Date(),
        });
        console.log("Profile created:", profile);
      }

      res.json(profile);
    } catch (error) {
      console.error("Error with profile:", error);
      res.status(500).json({ error: "Erro ao obter perfil" });
    }
  });

  // Update user profile
  app.patch("/api/auth/profile", authMiddleware, async (req, res) => {
    try {
      const user = (req as any).user;
      const { role } = req.body;
      
      const profile = await storage.updateUserProfile(user.id, { role });
      if (!profile) {
        return res.status(404).json({ error: "Perfil não encontrado" });
      }

      res.json(profile);
    } catch (error) {
      res.status(500).json({ error: "Erro ao atualizar perfil" });
    }
  });

  // Get user's reservations
  app.get("/api/reservations/my", authMiddleware, async (req, res) => {
    try {
      const user = (req as any).user;
      const reservations = await storage.getReservationsByUser(user.id);
      
      // Enrich with room info and room number
      const rooms = await storage.getRooms();
      const allRoomNumbers = await storage.getRoomNumbers();
      const enriched = reservations.map(r => ({
        ...r,
        room: rooms.find(room => room.id === r.roomId),
        roomNumber: r.roomNumberId ? allRoomNumbers.find(rn => rn.id === r.roomNumberId) : null,
      }));

      res.json(enriched);
    } catch (error) {
      res.status(500).json({ error: "Erro ao obter reservas" });
    }
  });

  // Create a reservation
  app.post("/api/reservations", authMiddleware, async (req, res) => {
    try {
      const user = (req as any).user;
      const parsed = createReservationRequestSchema.safeParse(req.body);
      
      if (!parsed.success) {
        return res.status(400).json({ error: "Dados inválidos", details: parsed.error.errors });
      }

      const { roomId, checkIn, checkOut, adults, children, guestName, guestEmail, guestPhone, specialRequests } = parsed.data;

      // Verify room exists and is active
      const room = await storage.getRoom(roomId);
      if (!room || !room.isActive) {
        return res.status(400).json({ error: "Quarto não disponível" });
      }

      // Check capacity
      if (adults > room.capacityAdults || children > room.capacityKids) {
        return res.status(400).json({ error: "Capacidade do quarto excedida" });
      }

      // Check for available room numbers (allows N concurrent reservations for N room_numbers)
      const availableRoomNumbers = await storage.getAvailableRoomNumbers(roomId, checkIn, checkOut);
      if (availableRoomNumbers.length === 0) {
        // Get existing reservations for error message
        const overlapping = await storage.getOverlappingReservations(roomId, checkIn, checkOut);
        return res.status(400).json({ 
          error: "Quarto não disponível para as datas selecionadas",
          conflictingDates: overlapping.map(r => ({ checkIn: r.checkIn, checkOut: r.checkOut }))
        });
      }

      // Auto-assign the first available room number
      const assignedRoomNumberId = availableRoomNumbers[0].id;

      // Calculate total price
      const seasons = await storage.getSeasons();
      const prices = await storage.getPrices();
      const totalPrice = room.categoryId 
        ? await calculateTotalPrice(room.categoryId, checkIn, checkOut, seasons, prices)
        : null;

      if (totalPrice === null) {
        return res.status(400).json({ error: "Não foi possível calcular o preço para as datas selecionadas" });
      }

      // Ensure user profile exists
      let profile = await storage.getUserProfile(user.id);
      if (!profile) {
        profile = await storage.createUserProfile({
          id: user.id,
          email: user.email || guestEmail,
          role: "user",
          createdAt: new Date(),
        });
      }

      // Create reservation with auto-assigned room number
      const reservation = await storage.createReservation({
        userId: user.id,
        roomId,
        roomNumberId: assignedRoomNumberId,
        checkIn,
        checkOut,
        adults,
        children,
        totalPrice: totalPrice.toString(),
        status: "pending",
        guestName,
        guestEmail,
        guestPhone: guestPhone || null,
        specialRequests: specialRequests || null,
        createdAt: new Date(),
      });

      // Enrich response with room number info
      const roomNumber = assignedRoomNumberId 
        ? availableRoomNumbers.find(rn => rn.id === assignedRoomNumberId)
        : null;

      // Send notifications (async, don't wait)
      const notificationData = {
        guestName,
        guestEmail,
        guestPhone: guestPhone || undefined,
        roomName: room.name,
        checkIn,
        checkOut,
        adults,
        children,
        totalPrice,
        reservationId: reservation.id,
        status: "pending"
      };
      
      // Fire and forget - don't block the response
      Promise.all([
        sendReservationEmail(notificationData).catch(err => console.error('Email notification failed:', err)),
        sendReservationSMS(notificationData).catch(err => console.error('SMS notification failed:', err))
      ]);

      res.status(201).json({ ...reservation, roomNumber });
    } catch (error) {
      console.error("Error creating reservation:", error);
      res.status(500).json({ error: "Erro ao criar reserva" });
    }
  });

  // Cancel user's reservation
  app.patch("/api/reservations/:id/cancel", authMiddleware, async (req, res) => {
    try {
      const user = (req as any).user;
      const reservationId = parseInt(req.params.id);
      
      const reservation = await storage.getReservation(reservationId);
      if (!reservation) {
        return res.status(404).json({ error: "Reserva não encontrada" });
      }

      if (reservation.userId !== user.id) {
        return res.status(403).json({ error: "Acesso negado" });
      }

      if (reservation.status === "cancelled") {
        return res.status(400).json({ error: "Reserva já cancelada" });
      }

      const updated = await storage.cancelReservation(reservationId);
      res.json(updated);
    } catch (error) {
      res.status(500).json({ error: "Erro ao cancelar reserva" });
    }
  });

  // =====================
  // ADMIN ROUTES
  // =====================

  // Get all reservations (admin)
  app.get("/api/admin/reservations", authMiddleware, adminMiddleware, async (req, res) => {
    try {
      const reservations = await storage.getReservations();
      const rooms = await storage.getRooms();
      const allRoomNumbers = await storage.getRoomNumbers();
      
      const enriched = reservations.map(r => ({
        ...r,
        room: rooms.find(room => room.id === r.roomId),
        roomNumber: r.roomNumberId ? allRoomNumbers.find(rn => rn.id === r.roomNumberId) : null,
      }));

      res.json(enriched);
    } catch (error) {
      res.status(500).json({ error: "Erro ao obter reservas" });
    }
  });

  // Update reservation status (admin)
  app.patch("/api/admin/reservations/:id", authMiddleware, adminMiddleware, async (req, res) => {
    try {
      const { status, specialRequests, roomNumberId } = req.body;
      const reservationId = parseInt(req.params.id);
      
      // Get original reservation to check if status changed
      const originalReservation = await storage.getReservation(reservationId);
      if (!originalReservation) {
        return res.status(404).json({ error: "Reserva não encontrada" });
      }
      
      const reservation = await storage.updateReservation(reservationId, { status, specialRequests, roomNumberId });
      
      if (!reservation) {
        return res.status(404).json({ error: "Reserva não encontrada" });
      }

      // Send notifications if status changed
      if (status && status !== originalReservation.status && reservation.roomId) {
        const room = await storage.getRoom(reservation.roomId);
        if (room && reservation.guestEmail) {
          const notificationData = {
            guestName: reservation.guestName || 'Hóspede',
            guestEmail: reservation.guestEmail,
            guestPhone: reservation.guestPhone || undefined,
            roomName: room.name,
            checkIn: reservation.checkIn,
            checkOut: reservation.checkOut,
            adults: reservation.adults,
            children: reservation.children,
            totalPrice: reservation.totalPrice,
            reservationId: reservation.id,
            status: reservation.status
          };
          
          // Fire and forget
          sendStatusUpdateNotifications(notificationData, status)
            .catch(err => console.error('Status update notification failed:', err));
        }
      }

      res.json(reservation);
    } catch (error) {
      res.status(500).json({ error: "Erro ao atualizar reserva" });
    }
  });

  // Bulk update reservations status (admin)
  app.patch("/api/admin/reservations/bulk/status", authMiddleware, adminMiddleware, async (req, res) => {
    try {
      const { ids, status } = req.body;
      if (!Array.isArray(ids) || ids.length === 0) {
        return res.status(400).json({ error: "IDs inválidos" });
      }
      if (!['pending', 'confirmed', 'cancelled', 'completed'].includes(status)) {
        return res.status(400).json({ error: "Estado inválido" });
      }
      const count = await storage.updateReservationsStatus(ids.map((id: number) => Number(id)), status);
      res.json({ updated: count });
    } catch (error) {
      res.status(500).json({ error: "Erro ao atualizar reservas" });
    }
  });

  // Bulk delete reservations (admin)
  app.delete("/api/admin/reservations/bulk", authMiddleware, adminMiddleware, async (req, res) => {
    try {
      const { ids } = req.body;
      if (!Array.isArray(ids) || ids.length === 0) {
        return res.status(400).json({ error: "IDs inválidos" });
      }
      const count = await storage.deleteReservations(ids.map((id: number) => Number(id)));
      res.json({ deleted: count });
    } catch (error) {
      res.status(500).json({ error: "Erro ao eliminar reservas" });
    }
  });

  // Delete all cancelled reservations (admin)
  app.delete("/api/admin/reservations/cancelled", authMiddleware, adminMiddleware, async (req, res) => {
    try {
      const count = await storage.deleteCancelledReservations();
      res.json({ deleted: count });
    } catch (error) {
      res.status(500).json({ error: "Erro ao limpar reservas canceladas" });
    }
  });

  // CRUD for rooms (admin)
  app.get("/api/admin/rooms", authMiddleware, adminMiddleware, async (req, res) => {
    try {
      const rooms = await storage.getRooms();
      res.json(rooms);
    } catch (error) {
      res.status(500).json({ error: "Erro ao obter quartos" });
    }
  });

  app.post("/api/admin/rooms", authMiddleware, adminMiddleware, async (req, res) => {
    try {
      const room = await storage.createRoom(req.body);
      res.status(201).json(room);
    } catch (error) {
      console.error("Error creating room:", error);
      res.status(500).json({ error: "Erro ao criar quarto" });
    }
  });

  app.patch("/api/admin/rooms/:id", authMiddleware, adminMiddleware, async (req, res) => {
    try {
      const room = await storage.updateRoom(parseInt(req.params.id), req.body);
      if (!room) {
        return res.status(404).json({ error: "Quarto não encontrado" });
      }
      res.json(room);
    } catch (error) {
      res.status(500).json({ error: "Erro ao atualizar quarto" });
    }
  });

  app.delete("/api/admin/rooms/:id", authMiddleware, adminMiddleware, async (req, res) => {
    try {
      const deleted = await storage.deleteRoom(parseInt(req.params.id));
      if (!deleted) {
        return res.status(404).json({ error: "Quarto não encontrado" });
      }
      res.status(204).send();
    } catch (error) {
      res.status(500).json({ error: "Erro ao eliminar quarto" });
    }
  });

  // CRUD for room numbers (admin)
  app.get("/api/admin/room-numbers", authMiddleware, adminMiddleware, async (req, res) => {
    try {
      const roomNumbers = await storage.getRoomNumbers();
      res.json(roomNumbers);
    } catch (error) {
      console.error("Error fetching room numbers:", error);
      res.status(500).json({ error: "Erro ao obter números de quarto" });
    }
  });

  app.get("/api/admin/rooms/:roomId/room-numbers", authMiddleware, adminMiddleware, async (req, res) => {
    try {
      const roomNumbers = await storage.getRoomNumbersByRoom(parseInt(req.params.roomId));
      res.json(roomNumbers);
    } catch (error) {
      res.status(500).json({ error: "Erro ao obter números de quarto" });
    }
  });

  app.post("/api/admin/room-numbers", authMiddleware, adminMiddleware, async (req, res) => {
    try {
      const { roomId, number, floor, isActive, notes } = req.body;
      if (!roomId || !number) {
        return res.status(400).json({ error: "roomId e number são obrigatórios" });
      }
      const roomNumber = await storage.createRoomNumber({ roomId, number, floor, isActive, notes });
      res.status(201).json(roomNumber);
    } catch (error) {
      console.error("Error creating room number:", error);
      res.status(500).json({ error: "Erro ao criar número de quarto" });
    }
  });

  app.patch("/api/admin/room-numbers/:id", authMiddleware, adminMiddleware, async (req, res) => {
    try {
      const roomNumber = await storage.updateRoomNumber(parseInt(req.params.id), req.body);
      if (!roomNumber) {
        return res.status(404).json({ error: "Número de quarto não encontrado" });
      }
      res.json(roomNumber);
    } catch (error) {
      res.status(500).json({ error: "Erro ao atualizar número de quarto" });
    }
  });

  app.delete("/api/admin/room-numbers/:id", authMiddleware, adminMiddleware, async (req, res) => {
    try {
      const deleted = await storage.deleteRoomNumber(parseInt(req.params.id));
      if (!deleted) {
        return res.status(404).json({ error: "Número de quarto não encontrado" });
      }
      res.status(204).send();
    } catch (error) {
      res.status(500).json({ error: "Erro ao eliminar número de quarto" });
    }
  });

  // Get available room numbers for a reservation period
  app.get("/api/admin/room-numbers/available", authMiddleware, adminMiddleware, async (req, res) => {
    try {
      const { roomId, checkIn, checkOut, excludeReservationId } = req.query;
      
      if (!roomId || !checkIn || !checkOut) {
        return res.status(400).json({ error: "roomId, checkIn e checkOut são obrigatórios" });
      }
      
      const available = await storage.getAvailableRoomNumbers(
        parseInt(roomId as string),
        checkIn as string,
        checkOut as string,
        excludeReservationId ? parseInt(excludeReservationId as string) : undefined
      );
      
      res.json(available);
    } catch (error) {
      console.error("Error getting available room numbers:", error);
      res.status(500).json({ error: "Erro ao obter números de quarto disponíveis" });
    }
  });

  // Update reservation room number assignment (admin)
  app.patch("/api/admin/reservations/:id/room-number", authMiddleware, adminMiddleware, async (req, res) => {
    try {
      const { roomNumberId } = req.body;
      const reservationId = parseInt(req.params.id);
      
      // Validate that the room number exists and is available
      const reservation = await storage.getReservation(reservationId);
      if (!reservation) {
        return res.status(404).json({ error: "Reserva não encontrada" });
      }
      
      if (roomNumberId !== null) {
        const roomNumber = await storage.getRoomNumber(roomNumberId);
        if (!roomNumber) {
          return res.status(400).json({ error: "Número de quarto não encontrado" });
        }
        
        // Check if room number belongs to the same room type
        if (roomNumber.roomId !== reservation.roomId) {
          return res.status(400).json({ error: "Número de quarto não pertence ao tipo de quarto da reserva" });
        }
        
        // Check availability for the reservation dates
        const available = await storage.getAvailableRoomNumbers(
          reservation.roomId!,
          reservation.checkIn,
          reservation.checkOut,
          reservationId
        );
        
        if (!available.find(rn => rn.id === roomNumberId)) {
          return res.status(400).json({ error: "Número de quarto não disponível para estas datas" });
        }
      }
      
      const updated = await storage.updateReservation(reservationId, { roomNumberId });
      res.json(updated);
    } catch (error) {
      console.error("Error updating reservation room number:", error);
      res.status(500).json({ error: "Erro ao atribuir número de quarto" });
    }
  });

  // CRUD for categories (admin)
  app.get("/api/admin/categories", authMiddleware, adminMiddleware, async (req, res) => {
    try {
      const categories = await storage.getRoomCategories();
      res.json(categories);
    } catch (error) {
      res.status(500).json({ error: "Erro ao obter categorias" });
    }
  });

  app.post("/api/admin/categories", authMiddleware, adminMiddleware, async (req, res) => {
    try {
      const category = await storage.createRoomCategory(req.body);
      res.status(201).json(category);
    } catch (error) {
      console.error("Error creating category:", error);
      res.status(500).json({ error: "Erro ao criar categoria" });
    }
  });

  app.patch("/api/admin/categories/:id", authMiddleware, adminMiddleware, async (req, res) => {
    try {
      const category = await storage.updateRoomCategory(req.params.id, req.body);
      if (!category) {
        return res.status(404).json({ error: "Categoria não encontrada" });
      }
      res.json(category);
    } catch (error) {
      res.status(500).json({ error: "Erro ao atualizar categoria" });
    }
  });

  app.delete("/api/admin/categories/:id", authMiddleware, adminMiddleware, async (req, res) => {
    try {
      const deleted = await storage.deleteRoomCategory(req.params.id);
      if (!deleted) {
        return res.status(404).json({ error: "Categoria não encontrada" });
      }
      res.status(204).send();
    } catch (error) {
      res.status(500).json({ error: "Erro ao eliminar categoria" });
    }
  });

  // CRUD for seasons (admin)
  app.get("/api/admin/seasons", authMiddleware, adminMiddleware, async (req, res) => {
    try {
      const seasons = await storage.getSeasons();
      res.json(seasons);
    } catch (error) {
      res.status(500).json({ error: "Erro ao obter épocas" });
    }
  });

  app.post("/api/admin/seasons", authMiddleware, adminMiddleware, async (req, res) => {
    try {
      const season = await storage.createSeason(req.body);
      res.status(201).json(season);
    } catch (error) {
      console.error("Error creating season:", error);
      res.status(500).json({ error: "Erro ao criar época" });
    }
  });

  app.patch("/api/admin/seasons/:id", authMiddleware, adminMiddleware, async (req, res) => {
    try {
      const season = await storage.updateSeason(parseInt(req.params.id), req.body);
      if (!season) {
        return res.status(404).json({ error: "Época não encontrada" });
      }
      res.json(season);
    } catch (error) {
      res.status(500).json({ error: "Erro ao atualizar época" });
    }
  });

  app.delete("/api/admin/seasons/:id", authMiddleware, adminMiddleware, async (req, res) => {
    try {
      const deleted = await storage.deleteSeason(parseInt(req.params.id));
      if (!deleted) {
        return res.status(404).json({ error: "Época não encontrada" });
      }
      res.status(204).send();
    } catch (error) {
      res.status(500).json({ error: "Erro ao eliminar época" });
    }
  });

  // CRUD for prices (admin)
  app.get("/api/admin/prices", authMiddleware, adminMiddleware, async (req, res) => {
    try {
      const prices = await storage.getPrices();
      const categories = await storage.getRoomCategories();
      const seasons = await storage.getSeasons();

      const enriched = prices.map(p => ({
        ...p,
        category: categories.find(c => c.id === p.categoryId),
        season: seasons.find(s => s.id === p.seasonId),
      }));

      res.json(enriched);
    } catch (error) {
      res.status(500).json({ error: "Erro ao obter preços" });
    }
  });

  app.post("/api/admin/prices", authMiddleware, adminMiddleware, async (req, res) => {
    try {
      const price = await storage.createPrice(req.body);
      res.status(201).json(price);
    } catch (error) {
      console.error("Error creating price:", error);
      res.status(500).json({ error: "Erro ao criar preço" });
    }
  });

  app.patch("/api/admin/prices/:id", authMiddleware, adminMiddleware, async (req, res) => {
    try {
      const price = await storage.updatePrice(parseInt(req.params.id), req.body);
      if (!price) {
        return res.status(404).json({ error: "Preço não encontrado" });
      }
      res.json(price);
    } catch (error) {
      res.status(500).json({ error: "Erro ao atualizar preço" });
    }
  });

  app.delete("/api/admin/prices/:id", authMiddleware, adminMiddleware, async (req, res) => {
    try {
      const deleted = await storage.deletePrice(parseInt(req.params.id));
      if (!deleted) {
        return res.status(404).json({ error: "Preço não encontrado" });
      }
      res.status(204).send();
    } catch (error) {
      res.status(500).json({ error: "Erro ao eliminar preço" });
    }
  });

  // CRUD for news (admin)
  app.get("/api/admin/news", authMiddleware, adminMiddleware, async (req, res) => {
    try {
      const newsItems = await storage.getNews();
      res.json(newsItems);
    } catch (error) {
      res.status(500).json({ error: "Erro ao obter notícias" });
    }
  });

  app.post("/api/admin/news", authMiddleware, adminMiddleware, async (req, res) => {
    try {
      const newsItem = await storage.createNews(req.body);
      res.status(201).json(newsItem);
    } catch (error) {
      console.error("Error creating news:", error);
      res.status(500).json({ error: "Erro ao criar notícia" });
    }
  });

  app.patch("/api/admin/news/:id", authMiddleware, adminMiddleware, async (req, res) => {
    try {
      const newsItem = await storage.updateNews(parseInt(req.params.id), req.body);
      if (!newsItem) {
        return res.status(404).json({ error: "Notícia não encontrada" });
      }
      res.json(newsItem);
    } catch (error) {
      res.status(500).json({ error: "Erro ao atualizar notícia" });
    }
  });

  app.delete("/api/admin/news/:id", authMiddleware, adminMiddleware, async (req, res) => {
    try {
      const deleted = await storage.deleteNews(parseInt(req.params.id));
      if (!deleted) {
        return res.status(404).json({ error: "Notícia não encontrada" });
      }
      res.status(204).send();
    } catch (error) {
      res.status(500).json({ error: "Erro ao eliminar notícia" });
    }
  });

  // Get room occupancy stats (active reservations per room - real-time snapshot for TODAY only)
  app.get("/api/admin/rooms/occupancy", authMiddleware, adminMiddleware, async (req, res) => {
    try {
      const rooms = await storage.getRooms();
      const reservations = await storage.getReservations();
      const today = format(new Date(), "yyyy-MM-dd");

      // Count reservations where TODAY falls between check-in and check-out (real-time occupancy)
      // Only pending or confirmed status count as occupied
      const occupancy: Record<number, number> = {};
      
      for (const room of rooms) {
        const activeReservations = reservations.filter(r => 
          r.roomId === room.id &&
          (r.status === 'pending' || r.status === 'confirmed') &&
          r.checkIn <= today &&
          r.checkOut > today
        );
        occupancy[room.id] = activeReservations.length;
      }

      res.json(occupancy);
    } catch (error) {
      console.error("Error fetching room occupancy:", error);
      res.status(500).json({ error: "Erro ao obter ocupação dos quartos" });
    }
  });

  // Admin statistics
  app.get("/api/admin/stats", authMiddleware, adminMiddleware, async (req, res) => {
    try {
      const reservations = await storage.getReservations();
      const rooms = await storage.getRooms();
      const roomNumbers = await storage.getRoomNumbers();
      
      const today = format(new Date(), "yyyy-MM-dd");
      
      // Calcular quartos ocupados HOJE (reservas ativas onde hoje está entre check-in e check-out)
      const activeRooms = rooms.filter(r => r.isActive);
      
      // Contar números de quarto ativos (associados a tipos de quarto ativos)
      const activeRoomNumbers = roomNumbers.filter(rn => {
        const room = rooms.find(r => r.id === rn.roomId);
        return room && room.isActive && rn.isActive;
      });
      
      // Total de números de quartos (ativos e inativos)
      const totalRoomNumbers = roomNumbers.filter(rn => rn.isActive).length;
      
      // Contar reservas ativas hoje (status pendente ou confirmada e hoje está entre check-in e check-out)
      // Cada reserva ocupa um número de quarto
      const occupiedRoomsToday = reservations.filter(r => 
        (r.status === 'pending' || r.status === 'confirmed') &&
        r.checkIn <= today &&
        r.checkOut > today
      ).length;
      
      // Taxa de ocupação = (Quartos ocupados / Total de quartos disponíveis) x 100
      const occupancyRate = activeRoomNumbers.length > 0
        ? Math.round((occupiedRoomsToday / activeRoomNumbers.length) * 100)
        : 0;
      
      const stats = {
        totalReservations: reservations.length,
        pendingReservations: reservations.filter(r => r.status === "pending").length,
        confirmedReservations: reservations.filter(r => r.status === "confirmed").length,
        cancelledReservations: reservations.filter(r => r.status === "cancelled").length,
        totalRooms: totalRoomNumbers, // Total de números de quartos
        activeRooms: activeRoomNumbers.length, // Números de quartos ativos
        occupiedRoomsToday: occupiedRoomsToday,
        occupancyRate: occupancyRate,
        totalRevenue: reservations
          .filter(r => r.status !== "cancelled")
          .reduce((sum, r) => sum + parseFloat(r.totalPrice), 0),
        upcomingReservations: reservations.filter(r => r.checkIn >= today && r.status !== "cancelled").length,
      };

      res.json(stats);
    } catch (error) {
      res.status(500).json({ error: "Erro ao obter estatísticas" });
    }
  });

  // Admin detailed statistics for charts
  app.get("/api/admin/stats/detailed", authMiddleware, adminMiddleware, async (req, res) => {
    try {
      const year = parseInt(req.query.year as string) || new Date().getFullYear();
      const reservations = await storage.getReservations();
      const rooms = await storage.getRooms();
      
      const monthNames = ['Jan', 'Fev', 'Mar', 'Abr', 'Mai', 'Jun', 'Jul', 'Ago', 'Set', 'Out', 'Nov', 'Dez'];
      
      // Filter reservations for the selected year (non-cancelled)
      const yearReservations = reservations.filter(r => {
        const checkInYear = new Date(r.checkIn).getFullYear();
        return checkInYear === year && r.status !== 'cancelled';
      });

      // Monthly data
      const monthlyData = monthNames.map((month, index) => {
        const monthReservations = yearReservations.filter(r => {
          const checkInMonth = new Date(r.checkIn).getMonth();
          return checkInMonth === index;
        });

        const revenue = monthReservations.reduce((sum, r) => sum + parseFloat(r.totalPrice), 0);
        const reservationCount = monthReservations.length;

        // Calculate occupancy: count total room-nights booked vs available
        const daysInMonth = new Date(year, index + 1, 0).getDate();
        const totalRoomNightsAvailable = rooms.filter(r => r.isActive).reduce((sum, room) => sum + (room.quantity || 1) * daysInMonth, 0);
        
        let roomNightsBooked = 0;
        monthReservations.forEach(r => {
          const checkIn = new Date(r.checkIn);
          const checkOut = new Date(r.checkOut);
          const nights = Math.ceil((checkOut.getTime() - checkIn.getTime()) / (1000 * 60 * 60 * 24));
          roomNightsBooked += nights;
        });

        const occupancy = totalRoomNightsAvailable > 0 
          ? Math.round((roomNightsBooked / totalRoomNightsAvailable) * 100) 
          : 0;

        return {
          month,
          revenue,
          reservations: reservationCount,
          occupancy: Math.min(occupancy, 100),
        };
      });

      // Category distribution
      const categoryMap: Record<string, { name: string; count: number; color: string }> = {
        basic: { name: 'Básico', count: 0, color: 'hsl(var(--chart-1))' },
        premium: { name: 'Premium', count: 0, color: 'hsl(var(--chart-2))' },
        ultra: { name: 'Ultra', count: 0, color: 'hsl(var(--chart-3))' },
      };

      yearReservations.forEach(r => {
        const room = rooms.find(room => room.id === r.roomId);
        if (room && room.categoryId && categoryMap[room.categoryId]) {
          categoryMap[room.categoryId].count++;
        }
      });

      const totalCategoryReservations = Object.values(categoryMap).reduce((sum, c) => sum + c.count, 0);
      const categoryData = Object.values(categoryMap).map(c => ({
        name: c.name,
        value: totalCategoryReservations > 0 ? Math.round((c.count / totalCategoryReservations) * 100) : 0,
        count: c.count,
        color: c.color,
      }));

      // Annual summary
      const totalRevenue = yearReservations.reduce((sum, r) => sum + parseFloat(r.totalPrice), 0);
      const avgOccupancy = monthlyData.reduce((sum, m) => sum + m.occupancy, 0) / 12;
      
      // Calculate average stay duration
      let totalNights = 0;
      yearReservations.forEach(r => {
        const checkIn = new Date(r.checkIn);
        const checkOut = new Date(r.checkOut);
        totalNights += Math.ceil((checkOut.getTime() - checkIn.getTime()) / (1000 * 60 * 60 * 24));
      });
      const avgStay = yearReservations.length > 0 ? (totalNights / yearReservations.length).toFixed(1) : '0';

      res.json({
        monthlyData,
        categoryData,
        summary: {
          totalReservations: yearReservations.length,
          totalRevenue,
          avgOccupancy: Math.round(avgOccupancy),
          avgStay: parseFloat(avgStay),
        },
        year,
      });
    } catch (error) {
      console.error("Error fetching detailed stats:", error);
      res.status(500).json({ error: "Erro ao obter estatísticas detalhadas" });
    }
  });

  // Admin user profiles
  app.get("/api/admin/users", authMiddleware, adminMiddleware, async (req, res) => {
    try {
      // This would need a method to get all users - for now return empty
      res.json([]);
    } catch (error) {
      res.status(500).json({ error: "Erro ao obter utilizadores" });
    }
  });

  // Set user as admin (admin only)
  app.patch("/api/admin/users/:id/role", authMiddleware, adminMiddleware, async (req, res) => {
    try {
      const { role } = req.body;
      if (!["user", "admin"].includes(role)) {
        return res.status(400).json({ error: "Role inválido" });
      }

      const profile = await storage.updateUserProfile(req.params.id, { role });
      if (!profile) {
        return res.status(404).json({ error: "Utilizador não encontrado" });
      }

      res.json(profile);
    } catch (error) {
      res.status(500).json({ error: "Erro ao atualizar role" });
    }
  });

  // Get daily price breakdown for a category and date range
  app.post("/api/prices/daily-breakdown", async (req, res) => {
    try {
      const { categoryId, checkIn, checkOut } = req.body;
      
      if (!categoryId || !checkIn || !checkOut) {
        return res.status(400).json({ error: "Dados em falta" });
      }

      const seasons = await storage.getSeasons();
      const prices = await storage.getPrices();
      
      const breakdown = getDailyPriceBreakdown(categoryId, checkIn, checkOut, seasons, prices);
      
      if (!breakdown) {
        return res.status(400).json({ error: "Não foi possível calcular os preços para as datas selecionadas" });
      }

      res.json(breakdown);
    } catch (error) {
      console.error("Error getting price breakdown:", error);
      res.status(500).json({ error: "Erro ao obter preços" });
    }
  });

  // Get monthly calendar with prices and availability
  app.post("/api/prices/monthly-calendar", async (req, res) => {
    try {
      const { roomId, categoryId, year, month, checkIn, checkOut } = req.body;
      
      if (!roomId || !categoryId || !year || !month) {
        return res.status(400).json({ error: "Dados em falta" });
      }

      const seasons = await storage.getSeasons();
      const prices = await storage.getPrices();
      
      // Get room numbers only for the specific selected room
      const roomNumbers = await storage.getActiveRoomNumbersByRoom(roomId);
      const totalCapacity = roomNumbers.length;

      // Get all reservations for this specific room
      const allReservations = await storage.getReservations();
      const categoryRoomIds = [roomId];
      
      const calendar = getMonthlyCalendarWithAvailability(
        categoryId, 
        year, 
        month, 
        checkIn || null,
        checkOut || null,
        seasons, 
        prices, 
        allReservations,
        categoryRoomIds,
        totalCapacity
      );

      console.log(`[Monthly Calendar] Room ID: ${roomId}, Category: ${categoryId}, Total Capacity: ${totalCapacity}`);
      console.log(`[Monthly Calendar] Total Reservations: ${allReservations.length}, Room Reservations: ${allReservations.filter(r => r.roomId === roomId).length}`);

      res.json(calendar);
    } catch (error) {
      console.error("Error getting monthly calendar:", error);
      res.status(500).json({ error: "Erro ao obter calendário mensal" });
    }
  });

  return httpServer;
}

// Helper function to get monthly calendar with prices and availability
function getMonthlyCalendarWithAvailability(
  categoryId: string,
  year: number,
  month: number,
  checkIn: string | null,
  checkOut: string | null,
  seasons: any[],
  prices: any[],
  allReservations: any[],
  categoryRoomIds: number[],
  totalCapacity: number
): {
  days: {
    date: string;
    dayOfWeek: number;
    price: number | null;
    isWeekend: boolean;
    seasonName: string | null;
    isStayNight: boolean;
    isCheckIn?: boolean;
    isCheckOut?: boolean;
    availability: number;
    isSoldOut: boolean;
  }[];
  totalCapacity: number;
  monthName: string;
  year: number;
} {
  // Create date for first day of the month
  const monthStart = new Date(year, month - 1, 1);
  const monthEnd = endOfMonth(monthStart);
  
  // Get all days in the month
  const allDaysInMonth = eachDayOfInterval({
    start: monthStart,
    end: monthEnd,
  });

  const checkInDate = checkIn ? parseISO(checkIn) : null;
  const checkOutDate = checkOut ? parseISO(checkOut) : null;
  
  // Get stay nights if checkIn and checkOut are provided
  let stayNightDates = new Set<string>();
  let checkInStr = '';
  let checkOutStr = '';
  
  if (checkInDate && checkOutDate) {
    const stayNights = eachDayOfInterval({
      start: checkInDate,
      end: checkOutDate,
    }).slice(0, -1);
    stayNightDates = new Set(stayNights.map(d => format(d, "yyyy-MM-dd")));
    checkInStr = format(checkInDate, "yyyy-MM-dd");
    checkOutStr = format(checkOutDate, "yyyy-MM-dd");
  }

  const dailyData = [];

  for (const day of allDaysInMonth) {
    const dateStr = format(day, "yyyy-MM-dd");
    const dayOfWeek = day.getDay();
    const isWeekend = dayOfWeek === 0 || dayOfWeek === 6;
    const isStayNight = stayNightDates.has(dateStr);
    const isCheckIn = dateStr === checkInStr;
    const isCheckOut = dateStr === checkOutStr;
    
    // Find season for this day
    const season = seasons.find(s => {
      const startDate = typeof s.startDate === 'string' ? s.startDate : format(new Date(s.startDate), "yyyy-MM-dd");
      const endDate = typeof s.endDate === 'string' ? s.endDate : format(new Date(s.endDate), "yyyy-MM-dd");
      return s.isActive && startDate <= dateStr && endDate >= dateStr;
    });

    // Find price for this category/season
    let nightPrice: number | null = null;
    let seasonName: string | null = null;

    if (season) {
      seasonName = season.name;
      const priceRecord = prices.find(
        p => p.categoryId === categoryId && p.seasonId === season.id
      );
      
      if (priceRecord) {
        nightPrice = isWeekend && priceRecord.weekendPricePerNight 
          ? parseFloat(priceRecord.weekendPricePerNight) 
          : parseFloat(priceRecord.pricePerNight);
      }
    }

    // Calculate availability for this day
    // Count reservations that occupy rooms on this date
    // Only count 'pending' and 'confirmed' reservations, exclude 'completed' and 'cancelled'
    const occupiedCount = allReservations.filter(reservation => {
      // Check if reservation is for a room in this category
      if (!categoryRoomIds.includes(reservation.roomId)) {
        return false;
      }
      
      // Only count pending and confirmed reservations
      if (reservation.status !== 'pending' && reservation.status !== 'confirmed') {
        return false;
      }
      
      // Check if this date falls within the reservation period
      // A reservation occupies from checkIn (inclusive) to checkOut (exclusive)
      const resCheckIn = typeof reservation.checkIn === 'string' 
        ? reservation.checkIn 
        : format(new Date(reservation.checkIn), "yyyy-MM-dd");
      const resCheckOut = typeof reservation.checkOut === 'string' 
        ? reservation.checkOut 
        : format(new Date(reservation.checkOut), "yyyy-MM-dd");
      
      return dateStr >= resCheckIn && dateStr < resCheckOut;
    }).length;

    const availability = totalCapacity - occupiedCount;
    const isSoldOut = availability <= 0;
    
    // Debug log for days with reservations
    if (occupiedCount > 0) {
      console.log(`[Availability] ${dateStr}: ${occupiedCount} occupied, ${availability} available, isSoldOut: ${isSoldOut}`);
    }
    
    dailyData.push({
      date: dateStr,
      dayOfWeek,
      price: nightPrice,
      isWeekend,
      seasonName,
      isStayNight,
      isCheckIn,
      isCheckOut,
      availability,
      isSoldOut,
    });
  }

  // Get month name in Portuguese
  const monthNames = ['Janeiro', 'Fevereiro', 'Março', 'Abril', 'Maio', 'Junho', 
                      'Julho', 'Agosto', 'Setembro', 'Outubro', 'Novembro', 'Dezembro'];

  return {
    days: dailyData,
    totalCapacity,
    monthName: monthNames[month - 1],
    year,
  };
}

// Helper function to get monthly calendar with daily price breakdown
function getDailyPriceBreakdown(
  categoryId: string,
  checkIn: string,
  checkOut: string,
  seasons: any[],
  prices: any[]
): { 
  days: { 
    date: string; 
    dayOfWeek: number; 
    price: number | null; 
    isWeekend: boolean; 
    seasonName: string | null;
    isStayNight: boolean;
    isCheckIn?: boolean;
    isCheckOut?: boolean;
  }[]; 
  total: number;
  monthName: string;
  year: number;
} | null {
  const checkInDate = parseISO(checkIn);
  const checkOutDate = parseISO(checkOut);
  
  // Get the start and end of the check-in month
  const monthStart = startOfMonth(checkInDate);
  const monthEnd = endOfMonth(checkInDate);
  
  // Get all days in the month
  const allDaysInMonth = eachDayOfInterval({
    start: monthStart,
    end: monthEnd,
  });

  // Get stay nights (excluding checkout day)
  const stayNights = eachDayOfInterval({
    start: checkInDate,
    end: checkOutDate,
  }).slice(0, -1);

  if (stayNights.length === 0) {
    return null;
  }

  const stayNightDates = new Set(stayNights.map(d => format(d, "yyyy-MM-dd")));
  const checkInStr = format(checkInDate, "yyyy-MM-dd");
  const checkOutStr = format(checkOutDate, "yyyy-MM-dd");

  const dailyPrices: { 
    date: string; 
    dayOfWeek: number; 
    price: number | null; 
    isWeekend: boolean; 
    seasonName: string | null;
    isStayNight: boolean;
    isCheckIn?: boolean;
    isCheckOut?: boolean;
  }[] = [];
  let total = 0;

  for (const day of allDaysInMonth) {
    const dateStr = format(day, "yyyy-MM-dd");
    const dayOfWeek = day.getDay();
    const isWeekend = dayOfWeek === 0 || dayOfWeek === 6;
    const isStayNight = stayNightDates.has(dateStr);
    const isCheckIn = dateStr === checkInStr;
    const isCheckOut = dateStr === checkOutStr;
    
    // Find season for this day
    const season = seasons.find(s => {
      const startDate = typeof s.startDate === 'string' ? s.startDate : format(new Date(s.startDate), "yyyy-MM-dd");
      const endDate = typeof s.endDate === 'string' ? s.endDate : format(new Date(s.endDate), "yyyy-MM-dd");
      return s.isActive && startDate <= dateStr && endDate >= dateStr;
    });

    // Find price for this category/season
    let nightPrice: number | null = null;
    let seasonName: string | null = null;

    if (season) {
      seasonName = season.name;
      const priceRecord = prices.find(
        p => p.categoryId === categoryId && p.seasonId === season.id
      );
      
      if (priceRecord) {
        nightPrice = isWeekend && priceRecord.weekendPricePerNight 
          ? parseFloat(priceRecord.weekendPricePerNight) 
          : parseFloat(priceRecord.pricePerNight);
      }
    }

    // Only add to total if it's a stay night
    if (isStayNight && nightPrice !== null) {
      total += nightPrice;
    }
    
    dailyPrices.push({
      date: dateStr,
      dayOfWeek,
      price: nightPrice,
      isWeekend,
      seasonName,
      isStayNight,
      isCheckIn,
      isCheckOut,
    });
  }

  // Get month name in Portuguese
  const monthNames = ['Janeiro', 'Fevereiro', 'Março', 'Abril', 'Maio', 'Junho', 
                      'Julho', 'Agosto', 'Setembro', 'Outubro', 'Novembro', 'Dezembro'];

  return { 
    days: dailyPrices, 
    total,
    monthName: monthNames[checkInDate.getMonth()],
    year: checkInDate.getFullYear()
  };
}

// Helper function to calculate total price across date range
async function calculateTotalPrice(
  categoryId: string,
  checkIn: string,
  checkOut: string,
  seasons: any[],
  prices: any[]
): Promise<number | null> {
  const days = eachDayOfInterval({
    start: parseISO(checkIn),
    end: parseISO(checkOut),
  }).slice(0, -1); // Exclude checkout day

  if (days.length === 0) {
    console.log("[calculateTotalPrice] No days in range:", { checkIn, checkOut });
    return null;
  }

  let totalPrice = 0;

  for (const day of days) {
    const dateStr = format(day, "yyyy-MM-dd");
    const dayOfWeek = day.getDay(); // 0 = Sunday, 6 = Saturday
    const isWeekend = dayOfWeek === 0 || dayOfWeek === 6;
    
    // Compare dates as strings - ensure season dates are also in string format
    const season = seasons.find(s => {
      const startDate = typeof s.startDate === 'string' ? s.startDate : format(new Date(s.startDate), "yyyy-MM-dd");
      const endDate = typeof s.endDate === 'string' ? s.endDate : format(new Date(s.endDate), "yyyy-MM-dd");
      return s.isActive && startDate <= dateStr && endDate >= dateStr;
    });

    if (!season) {
      console.log("[calculateTotalPrice] No season found for date:", dateStr, "Available seasons:", seasons.map(s => ({ id: s.id, start: s.startDate, end: s.endDate, active: s.isActive })));
      return null; // No season defined for this date
    }

    const price = prices.find(
      p => p.categoryId === categoryId && p.seasonId === season.id
    );

    if (!price) {
      console.log("[calculateTotalPrice] No price found for category:", categoryId, "season:", season.id);
      return null; // No price defined for this category/season
    }

    // Use weekend price if available and it's a weekend, otherwise use regular price
    const nightPrice = isWeekend && price.weekendPricePerNight 
      ? parseFloat(price.weekendPricePerNight) 
      : parseFloat(price.pricePerNight);
    
    totalPrice += nightPrice;
  }

  return totalPrice;
}
