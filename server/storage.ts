/**
 * ============================================================================
 * CAMADA DE ARMAZENAMENTO - BookHotel
 * ============================================================================
 * Este ficheiro define a interface e implementação para acesso à base de dados.
 * Utiliza o padrão Repository para abstrair as operações CRUD da base de dados.
 * 
 * Estrutura:
 * - IStorage: Interface que define todos os métodos disponíveis
 * - DatabaseStorage: Implementação concreta usando Drizzle ORM
 * 
 * Benefícios deste padrão:
 * - Facilita testes unitários (pode-se criar uma implementação mock)
 * - Desacopla a lógica de negócio da base de dados
 * - Centraliza todas as queries num único local
 * ============================================================================
 */

import { 
  roomCategories, rooms, seasons, prices, userProfiles, reservations, news, roomNumbers,
  type RoomCategory, type InsertRoomCategory,
  type Room, type InsertRoom,
  type RoomNumber, type InsertRoomNumber,
  type Season, type InsertSeason,
  type Price, type InsertPrice,
  type UserProfile, type InsertUserProfile,
  type Reservation, type InsertReservation,
  type News, type InsertNews,
} from "@shared/schema";
import { db } from "./db";
import { eq, and, gte, lte, or, ne, desc, asc, sql, inArray } from "drizzle-orm";

/**
 * Interface que define todos os métodos de acesso à base de dados.
 * Organizada por entidade: Categorias, Quartos, Épocas, Preços, Perfis, Reservas, Notícias.
 */
export interface IStorage {
  // Operações de Categorias de Quartos
  getRoomCategories(): Promise<RoomCategory[]>;
  getRoomCategory(id: string): Promise<RoomCategory | undefined>;
  createRoomCategory(category: InsertRoomCategory): Promise<RoomCategory>;
  updateRoomCategory(id: string, category: Partial<InsertRoomCategory>): Promise<RoomCategory | undefined>;
  deleteRoomCategory(id: string): Promise<boolean>;

  // Operações de Quartos
  getRooms(): Promise<Room[]>;
  getRoom(id: number): Promise<Room | undefined>;
  getRoomsByCategory(categoryId: string): Promise<Room[]>;
  getActiveRooms(): Promise<Room[]>;
  createRoom(room: InsertRoom): Promise<Room>;
  updateRoom(id: number, room: Partial<InsertRoom>): Promise<Room | undefined>;
  deleteRoom(id: number): Promise<boolean>;

  // Operações de Números de Quarto
  getRoomNumbers(): Promise<RoomNumber[]>;
  getRoomNumber(id: number): Promise<RoomNumber | undefined>;
  getRoomNumbersByRoom(roomId: number): Promise<RoomNumber[]>;
  getActiveRoomNumbersByRoom(roomId: number): Promise<RoomNumber[]>;
  createRoomNumber(roomNumber: InsertRoomNumber): Promise<RoomNumber>;
  updateRoomNumber(id: number, roomNumber: Partial<InsertRoomNumber>): Promise<RoomNumber | undefined>;
  deleteRoomNumber(id: number): Promise<boolean>;
  getAvailableRoomNumbers(roomId: number, checkIn: string, checkOut: string, excludeReservationId?: number): Promise<RoomNumber[]>;

  // Operações de Épocas
  getSeasons(): Promise<Season[]>;
  getSeason(id: number): Promise<Season | undefined>;
  getSeasonForDate(date: string): Promise<Season | undefined>;
  createSeason(season: InsertSeason): Promise<Season>;
  updateSeason(id: number, season: Partial<InsertSeason>): Promise<Season | undefined>;
  deleteSeason(id: number): Promise<boolean>;

  // Operações de Preços
  getPrices(): Promise<Price[]>;
  getPrice(id: number): Promise<Price | undefined>;
  getPriceForCategoryAndSeason(categoryId: string, seasonId: number): Promise<Price | undefined>;
  createPrice(price: InsertPrice): Promise<Price>;
  updatePrice(id: number, price: Partial<InsertPrice>): Promise<Price | undefined>;
  deletePrice(id: number): Promise<boolean>;

  // Operações de Perfis de Utilizador
  getUserProfile(id: string): Promise<UserProfile | undefined>;
  getUserProfileByEmail(email: string): Promise<UserProfile | undefined>;
  createUserProfile(profile: InsertUserProfile): Promise<UserProfile>;
  updateUserProfile(id: string, profile: Partial<InsertUserProfile>): Promise<UserProfile | undefined>;

  // Operações de Reservas
  getReservations(): Promise<Reservation[]>;
  getReservation(id: number): Promise<Reservation | undefined>;
  getReservationsByUser(userId: string): Promise<Reservation[]>;
  getReservationsByRoom(roomId: number): Promise<Reservation[]>;
  getOverlappingReservations(roomId: number, checkIn: string, checkOut: string, excludeId?: number): Promise<Reservation[]>;
  createReservation(reservation: InsertReservation): Promise<Reservation>;
  updateReservation(id: number, reservation: Partial<InsertReservation>): Promise<Reservation | undefined>;
  cancelReservation(id: number): Promise<Reservation | undefined>;
  deleteReservation(id: number): Promise<boolean>;
  deleteReservations(ids: number[]): Promise<number>;
  deleteCancelledReservations(): Promise<number>;
  updateReservationsStatus(ids: number[], status: string): Promise<number>;

  // Operações de Notícias
  getNews(): Promise<News[]>;
  getPublishedNews(): Promise<News[]>;
  getNewsItem(id: number): Promise<News | undefined>;
  createNews(newsItem: InsertNews): Promise<News>;
  updateNews(id: number, newsItem: Partial<InsertNews>): Promise<News | undefined>;
  deleteNews(id: number): Promise<boolean>;

  // Pesquisa de Disponibilidade
  getAvailableRooms(checkIn: string, checkOut: string, adults: number, kids: number): Promise<Room[]>;
}

/**
 * Implementação da interface IStorage usando Drizzle ORM.
 * Todas as operações são assíncronas e devolvem Promises.
 */
export class DatabaseStorage implements IStorage {
  
  // =========================================================================
  // CATEGORIAS DE QUARTOS
  // =========================================================================
  
  /**
   * Obtém todas as categorias de quartos ordenadas por ID.
   */
  async getRoomCategories(): Promise<RoomCategory[]> {
    return db.select().from(roomCategories).orderBy(asc(roomCategories.id));
  }

  /**
   * Obtém uma categoria específica pelo ID.
   * @param id - Identificador da categoria (ex: 'basic', 'premium')
   */
  async getRoomCategory(id: string): Promise<RoomCategory | undefined> {
    const [category] = await db.select().from(roomCategories).where(eq(roomCategories.id, id));
    return category || undefined;
  }

  /**
   * Cria uma nova categoria de quartos.
   * @param category - Dados da categoria a criar
   */
  async createRoomCategory(category: InsertRoomCategory): Promise<RoomCategory> {
    const [created] = await db.insert(roomCategories).values(category).returning();
    return created;
  }

  /**
   * Atualiza uma categoria existente.
   * @param id - ID da categoria a atualizar
   * @param category - Campos a atualizar
   */
  async updateRoomCategory(id: string, category: Partial<InsertRoomCategory>): Promise<RoomCategory | undefined> {
    const [updated] = await db.update(roomCategories).set(category).where(eq(roomCategories.id, id)).returning();
    return updated || undefined;
  }

  /**
   * Elimina uma categoria de quartos.
   * ATENÇÃO: Falha se existirem quartos associados a esta categoria.
   * @param id - ID da categoria a eliminar
   */
  async deleteRoomCategory(id: string): Promise<boolean> {
    const result = await db.delete(roomCategories).where(eq(roomCategories.id, id));
    return (result.rowCount ?? 0) > 0;
  }

  // =========================================================================
  // QUARTOS
  // =========================================================================
  
  /**
   * Obtém todos os quartos ordenados por nome.
   */
  async getRooms(): Promise<Room[]> {
    return db.select().from(rooms).orderBy(asc(rooms.name));
  }

  /**
   * Obtém um quarto específico pelo ID.
   */
  async getRoom(id: number): Promise<Room | undefined> {
    const [room] = await db.select().from(rooms).where(eq(rooms.id, id));
    return room || undefined;
  }

  /**
   * Obtém todos os quartos de uma categoria específica.
   */
  async getRoomsByCategory(categoryId: string): Promise<Room[]> {
    return db.select().from(rooms).where(eq(rooms.categoryId, categoryId));
  }

  /**
   * Obtém apenas os quartos ativos.
   * A disponibilidade real é determinada pelos room_numbers configurados.
   */
  async getActiveRooms(): Promise<Room[]> {
    // Retorna quartos ativos - a disponibilidade real é determinada pelos room_numbers configurados
    return db.select().from(rooms).where(
      eq(rooms.isActive, true)
    ).orderBy(asc(rooms.name));
  }

  /**
   * Cria um novo quarto.
   */
  async createRoom(room: InsertRoom): Promise<Room> {
    const [created] = await db.insert(rooms).values(room).returning();
    return created;
  }

  /**
   * Atualiza um quarto existente.
   */
  async updateRoom(id: number, room: Partial<InsertRoom>): Promise<Room | undefined> {
    const [updated] = await db.update(rooms).set(room).where(eq(rooms.id, id)).returning();
    return updated || undefined;
  }

  /**
   * Elimina um quarto.
   * ATENÇÃO: Pode falhar se existirem reservas associadas.
   */
  async deleteRoom(id: number): Promise<boolean> {
    const result = await db.delete(rooms).where(eq(rooms.id, id));
    return (result.rowCount ?? 0) > 0;
  }

  // =========================================================================
  // NÚMEROS DE QUARTO (INVENTÁRIO FÍSICO)
  // =========================================================================
  
  /**
   * Obtém todos os números de quarto.
   */
  async getRoomNumbers(): Promise<RoomNumber[]> {
    return db.select().from(roomNumbers).orderBy(asc(roomNumbers.number));
  }

  /**
   * Obtém um número de quarto específico pelo ID.
   */
  async getRoomNumber(id: number): Promise<RoomNumber | undefined> {
    const [roomNumber] = await db.select().from(roomNumbers).where(eq(roomNumbers.id, id));
    return roomNumber || undefined;
  }

  /**
   * Obtém todos os números de quarto de um tipo de quarto específico.
   */
  async getRoomNumbersByRoom(roomId: number): Promise<RoomNumber[]> {
    return db.select().from(roomNumbers)
      .where(eq(roomNumbers.roomId, roomId))
      .orderBy(asc(roomNumbers.number));
  }

  /**
   * Obtém apenas os números de quarto ativos de um tipo de quarto.
   */
  async getActiveRoomNumbersByRoom(roomId: number): Promise<RoomNumber[]> {
    return db.select().from(roomNumbers)
      .where(and(eq(roomNumbers.roomId, roomId), eq(roomNumbers.isActive, true)))
      .orderBy(asc(roomNumbers.number));
  }

  /**
   * Cria um novo número de quarto.
   */
  async createRoomNumber(roomNumber: InsertRoomNumber): Promise<RoomNumber> {
    const [created] = await db.insert(roomNumbers).values(roomNumber).returning();
    return created;
  }

  /**
   * Atualiza um número de quarto existente.
   */
  async updateRoomNumber(id: number, roomNumber: Partial<InsertRoomNumber>): Promise<RoomNumber | undefined> {
    const [updated] = await db.update(roomNumbers).set(roomNumber).where(eq(roomNumbers.id, id)).returning();
    return updated || undefined;
  }

  /**
   * Elimina um número de quarto.
   */
  async deleteRoomNumber(id: number): Promise<boolean> {
    const result = await db.delete(roomNumbers).where(eq(roomNumbers.id, id));
    return (result.rowCount ?? 0) > 0;
  }

  /**
   * Obtém números de quarto disponíveis para um período específico.
   * Considera que reservas com estado 'completed' ou 'cancelled' libertam o quarto.
   * @param roomId - ID do tipo de quarto
   * @param checkIn - Data de entrada
   * @param checkOut - Data de saída
   * @param excludeReservationId - ID da reserva a excluir (para edição)
   */
  async getAvailableRoomNumbers(roomId: number, checkIn: string, checkOut: string, excludeReservationId?: number): Promise<RoomNumber[]> {
    // Primeiro, obter todos os números de quarto ativos deste tipo
    const allRoomNumbers = await this.getActiveRoomNumbersByRoom(roomId);
    
    // Encontrar reservas que ocupam estes números no período especificado
    const occupiedQuery = db.select({ roomNumberId: reservations.roomNumberId })
      .from(reservations)
      .where(and(
        // Apenas reservas pendentes ou confirmadas ocupam quartos
        or(
          eq(reservations.status, 'pending'),
          eq(reservations.status, 'confirmed')
        ),
        // Verificar sobreposição de datas
        or(
          and(lte(reservations.checkIn, checkIn), gte(reservations.checkOut, checkIn)),
          and(lte(reservations.checkIn, checkOut), gte(reservations.checkOut, checkOut)),
          and(gte(reservations.checkIn, checkIn), lte(reservations.checkOut, checkOut))
        ),
        // Excluir uma reserva específica se fornecida
        excludeReservationId ? ne(reservations.id, excludeReservationId) : sql`1=1`
      ));
    
    const occupiedRoomNumbers = await occupiedQuery;
    const occupiedIds = new Set(occupiedRoomNumbers.map(r => r.roomNumberId).filter(Boolean));
    
    // Retornar apenas os números de quarto que não estão ocupados
    return allRoomNumbers.filter(rn => !occupiedIds.has(rn.id));
  }

  // =========================================================================
  // ÉPOCAS/TEMPORADAS
  // =========================================================================
  
  /**
   * Obtém todas as épocas ordenadas por data de início.
   */
  async getSeasons(): Promise<Season[]> {
    return db.select().from(seasons).orderBy(asc(seasons.startDate));
  }

  /**
   * Obtém uma época específica pelo ID.
   */
  async getSeason(id: number): Promise<Season | undefined> {
    const [season] = await db.select().from(seasons).where(eq(seasons.id, id));
    return season || undefined;
  }

  /**
   * Encontra a época ativa para uma data específica.
   * Usado para determinar o preço aplicável a uma reserva.
   * @param date - Data no formato YYYY-MM-DD
   */
  async getSeasonForDate(date: string): Promise<Season | undefined> {
    const [season] = await db.select().from(seasons)
      .where(and(
        lte(seasons.startDate, date), // A data é >= início da época
        gte(seasons.endDate, date),   // A data é <= fim da época
        eq(seasons.isActive, true)    // A época está ativa
      ));
    return season || undefined;
  }

  /**
   * Cria uma nova época.
   */
  async createSeason(season: InsertSeason): Promise<Season> {
    const [created] = await db.insert(seasons).values(season).returning();
    return created;
  }

  /**
   * Atualiza uma época existente.
   */
  async updateSeason(id: number, season: Partial<InsertSeason>): Promise<Season | undefined> {
    const [updated] = await db.update(seasons).set(season).where(eq(seasons.id, id)).returning();
    return updated || undefined;
  }

  /**
   * Elimina uma época.
   * ATENÇÃO: Pode afetar preços associados a esta época.
   */
  async deleteSeason(id: number): Promise<boolean> {
    const result = await db.delete(seasons).where(eq(seasons.id, id));
    return (result.rowCount ?? 0) > 0;
  }

  // =========================================================================
  // PREÇOS
  // =========================================================================
  
  /**
   * Obtém todos os preços configurados.
   */
  async getPrices(): Promise<Price[]> {
    return db.select().from(prices);
  }

  /**
   * Obtém um preço específico pelo ID.
   */
  async getPrice(id: number): Promise<Price | undefined> {
    const [price] = await db.select().from(prices).where(eq(prices.id, id));
    return price || undefined;
  }

  /**
   * Obtém o preço para uma combinação específica de categoria e época.
   * Este é o método principal para calcular custos de reservas.
   */
  async getPriceForCategoryAndSeason(categoryId: string, seasonId: number): Promise<Price | undefined> {
    const [price] = await db.select().from(prices)
      .where(and(eq(prices.categoryId, categoryId), eq(prices.seasonId, seasonId)));
    return price || undefined;
  }

  /**
   * Cria um novo preço.
   */
  async createPrice(price: InsertPrice): Promise<Price> {
    const [created] = await db.insert(prices).values(price).returning();
    return created;
  }

  /**
   * Atualiza um preço existente.
   */
  async updatePrice(id: number, price: Partial<InsertPrice>): Promise<Price | undefined> {
    const [updated] = await db.update(prices).set(price).where(eq(prices.id, id)).returning();
    return updated || undefined;
  }

  /**
   * Elimina um preço.
   */
  async deletePrice(id: number): Promise<boolean> {
    const result = await db.delete(prices).where(eq(prices.id, id));
    return (result.rowCount ?? 0) > 0;
  }

  // =========================================================================
  // PERFIS DE UTILIZADOR
  // =========================================================================
  
  /**
   * Obtém o perfil de um utilizador pelo UUID do Supabase.
   * Nota: Usa query SQL raw para evitar erros se as colunas full_name, phone, address
   * não existirem ainda na base de dados Supabase.
   */
  async getUserProfile(id: string): Promise<UserProfile | undefined> {
    try {
      // Tentar primeiro com todas as colunas
      const [profile] = await db.select().from(userProfiles).where(eq(userProfiles.id, id));
      return profile || undefined;
    } catch (error: any) {
      // Se der erro de coluna inexistente, usar query simplificada
      if (error?.code === '42703') {
        console.log('Using simplified profile query (some columns may not exist)');
        const result = await db.execute(
          sql`SELECT id, email, role, created_at as "createdAt" FROM profiles WHERE id = ${id}`
        );
        const row = (result as any).rows?.[0];
        if (row) {
          return {
            id: row.id,
            email: row.email,
            role: row.role,
            createdAt: row.createdAt,
            fullName: null,
            phone: null,
            address: null,
            city: null,
            postalCode: null,
            country: null,
          } as UserProfile;
        }
        return undefined;
      }
      throw error;
    }
  }

  /**
   * Obtém o perfil de um utilizador pelo email.
   */
  async getUserProfileByEmail(email: string): Promise<UserProfile | undefined> {
    const [profile] = await db.select().from(userProfiles).where(eq(userProfiles.email, email));
    return profile || undefined;
  }

  /**
   * Cria um novo perfil de utilizador.
   * Chamado automaticamente no primeiro login.
   */
  async createUserProfile(profile: InsertUserProfile): Promise<UserProfile> {
    const [created] = await db.insert(userProfiles).values(profile).returning();
    return created;
  }

  /**
   * Atualiza o perfil de um utilizador.
   * Usado para alterar o papel (role) de user para admin.
   */
  async updateUserProfile(id: string, profile: Partial<InsertUserProfile>): Promise<UserProfile | undefined> {
    // Filtrar undefined values e incluir apenas campos que existem na tabela
    const cleanProfile: Record<string, any> = {};
    if (profile.fullName !== undefined) cleanProfile.fullName = profile.fullName;
    if (profile.phone !== undefined) cleanProfile.phone = profile.phone;
    if (profile.address !== undefined) cleanProfile.address = profile.address;
    if (profile.city !== undefined) cleanProfile.city = profile.city;
    if (profile.postalCode !== undefined) cleanProfile.postalCode = profile.postalCode;
    if (profile.country !== undefined) cleanProfile.country = profile.country;
    
    console.log('Updating profile with:', cleanProfile);
    
    if (Object.keys(cleanProfile).length === 0) {
      // Nothing to update, return current profile
      return this.getUserProfile(id);
    }
    
    const [updated] = await db.update(userProfiles).set(cleanProfile).where(eq(userProfiles.id, id)).returning();
    return updated || undefined;
  }

  // =========================================================================
  // RESERVAS
  // =========================================================================
  
  /**
   * Obtém todas as reservas ordenadas por data de criação (mais recentes primeiro).
   */
  async getReservations(): Promise<Reservation[]> {
    return db.select().from(reservations).orderBy(desc(reservations.createdAt));
  }

  /**
   * Obtém uma reserva específica pelo ID.
   */
  async getReservation(id: number): Promise<Reservation | undefined> {
    const [reservation] = await db.select().from(reservations).where(eq(reservations.id, id));
    return reservation || undefined;
  }

  /**
   * Obtém todas as reservas de um utilizador específico.
   * Usado na área "As Minhas Reservas" do utilizador.
   */
  async getReservationsByUser(userId: string): Promise<Reservation[]> {
    return db.select().from(reservations)
      .where(eq(reservations.userId, userId))
      .orderBy(desc(reservations.checkIn));
  }

  /**
   * Obtém todas as reservas para um quarto específico.
   */
  async getReservationsByRoom(roomId: number): Promise<Reservation[]> {
    return db.select().from(reservations)
      .where(eq(reservations.roomId, roomId))
      .orderBy(desc(reservations.checkIn));
  }

  /**
   * Encontra reservas que se sobrepõem a um período específico.
   * CRÍTICO: Este método é usado para validar disponibilidade antes de criar reservas.
   * 
   * Lógica de sobreposição:
   * - Apenas considera reservas com estado 'pending' ou 'confirmed'
   * - Reservas 'cancelled' ou 'completed' NÃO bloqueiam datas
   * 
   * @param roomId - ID do quarto a verificar
   * @param checkIn - Data de entrada pretendida
   * @param checkOut - Data de saída pretendida
   * @param excludeId - ID de reserva a excluir (usado ao editar uma reserva existente)
   */
  async getOverlappingReservations(roomId: number, checkIn: string, checkOut: string, excludeId?: number): Promise<Reservation[]> {
    const conditions = [
      eq(reservations.roomId, roomId),
      // Apenas reservas pendentes ou confirmadas bloqueiam datas
      or(
        eq(reservations.status, 'pending'),
        eq(reservations.status, 'confirmed')
      ),
      // Verifica sobreposição de datas (três cenários possíveis)
      or(
        // Cenário 1: Nova reserva começa durante uma reserva existente
        and(lte(reservations.checkIn, checkIn), gte(reservations.checkOut, checkIn)),
        // Cenário 2: Nova reserva termina durante uma reserva existente
        and(lte(reservations.checkIn, checkOut), gte(reservations.checkOut, checkOut)),
        // Cenário 3: Nova reserva engloba completamente uma reserva existente
        and(gte(reservations.checkIn, checkIn), lte(reservations.checkOut, checkOut))
      )
    ];
    
    // Excluir uma reserva específica (útil ao editar)
    if (excludeId) {
      conditions.push(ne(reservations.id, excludeId));
    }

    return db.select().from(reservations).where(and(...conditions));
  }

  /**
   * Cria uma nova reserva.
   */
  async createReservation(reservation: InsertReservation): Promise<Reservation> {
    const [created] = await db.insert(reservations).values(reservation).returning();
    return created;
  }

  /**
   * Atualiza uma reserva existente.
   */
  async updateReservation(id: number, reservation: Partial<InsertReservation>): Promise<Reservation | undefined> {
    const [updated] = await db.update(reservations).set(reservation).where(eq(reservations.id, id)).returning();
    return updated || undefined;
  }

  /**
   * Cancela uma reserva (altera o estado para 'cancelled').
   * Método específico para cancelamento pelo utilizador.
   */
  async cancelReservation(id: number): Promise<Reservation | undefined> {
    const [updated] = await db.update(reservations)
      .set({ status: 'cancelled' })
      .where(eq(reservations.id, id))
      .returning();
    return updated || undefined;
  }

  /**
   * Elimina permanentemente uma reserva.
   * Usado apenas por administradores.
   */
  async deleteReservation(id: number): Promise<boolean> {
    const result = await db.delete(reservations).where(eq(reservations.id, id));
    return (result.rowCount ?? 0) > 0;
  }

  /**
   * Elimina múltiplas reservas de uma vez (operação em lote).
   * @param ids - Array de IDs das reservas a eliminar
   * @returns Número de reservas eliminadas
   */
  async deleteReservations(ids: number[]): Promise<number> {
    if (ids.length === 0) return 0;
    const result = await db.delete(reservations).where(inArray(reservations.id, ids));
    return result.rowCount ?? 0;
  }

  /**
   * Elimina todas as reservas com estado 'cancelled'.
   * Função de limpeza para administradores.
   */
  async deleteCancelledReservations(): Promise<number> {
    const result = await db.delete(reservations).where(eq(reservations.status, 'cancelled'));
    return result.rowCount ?? 0;
  }

  /**
   * Atualiza o estado de múltiplas reservas de uma vez.
   * @param ids - Array de IDs das reservas a atualizar
   * @param status - Novo estado ('pending', 'confirmed', 'cancelled', 'completed')
   */
  async updateReservationsStatus(ids: number[], status: string): Promise<number> {
    if (ids.length === 0) return 0;
    const result = await db.update(reservations).set({ status }).where(inArray(reservations.id, ids));
    return result.rowCount ?? 0;
  }

  // =========================================================================
  // NOTÍCIAS
  // =========================================================================
  
  /**
   * Obtém todas as notícias (publicadas e rascunhos).
   * Usado na área de administração.
   */
  async getNews(): Promise<News[]> {
    return db.select().from(news).orderBy(desc(news.createdAt));
  }

  /**
   * Obtém apenas as notícias publicadas.
   * Usado na página pública de notícias.
   */
  async getPublishedNews(): Promise<News[]> {
    return db.select().from(news)
      .where(eq(news.isPublished, true))
      .orderBy(desc(news.publishedAt));
  }

  /**
   * Obtém uma notícia específica pelo ID.
   */
  async getNewsItem(id: number): Promise<News | undefined> {
    const [item] = await db.select().from(news).where(eq(news.id, id));
    return item || undefined;
  }

  /**
   * Cria uma nova notícia.
   */
  async createNews(newsItem: InsertNews): Promise<News> {
    const [created] = await db.insert(news).values(newsItem).returning();
    return created;
  }

  /**
   * Atualiza uma notícia existente.
   */
  async updateNews(id: number, newsItem: Partial<InsertNews>): Promise<News | undefined> {
    const [updated] = await db.update(news).set(newsItem).where(eq(news.id, id)).returning();
    return updated || undefined;
  }

  /**
   * Elimina uma notícia.
   */
  async deleteNews(id: number): Promise<boolean> {
    const result = await db.delete(news).where(eq(news.id, id));
    return (result.rowCount ?? 0) > 0;
  }

  // =========================================================================
  // DISPONIBILIDADE
  // =========================================================================
  
  /**
   * Encontra quartos disponíveis para um período e capacidade específicos.
   * 
   * Lógica:
   * 1. Filtra quartos ativos com quantidade > 0
   * 2. Filtra por capacidade (adultos e crianças)
   * 3. Exclui quartos com reservas sobrepostas (pending ou confirmed)
   * 
   * @param checkIn - Data de entrada (YYYY-MM-DD)
   * @param checkOut - Data de saída (YYYY-MM-DD)
   * @param adults - Número de adultos
   * @param kids - Número de crianças
   */
  async getAvailableRooms(checkIn: string, checkOut: string, adults: number, kids: number): Promise<Room[]> {
    // Passo 1: Obter quartos elegíveis (ativos, com capacidade suficiente)
    const eligibleRooms = await db.select().from(rooms)
      .where(and(
        eq(rooms.isActive, true),
        gte(rooms.capacityAdults, adults),
        gte(rooms.capacityKids, kids)
      ));

    // Passo 2: Verificar disponibilidade baseada nos números de quarto físicos
    // Um tipo de quarto está disponível se tiver pelo menos um número de quarto livre
    const availableRooms: Room[] = [];
    for (const room of eligibleRooms) {
      // Usar getAvailableRoomNumbers que verifica ocupação por número de quarto individual
      const availableRoomNumbers = await this.getAvailableRoomNumbers(room.id, checkIn, checkOut);
      // Se há pelo menos um número de quarto disponível, o tipo está disponível
      if (availableRoomNumbers.length > 0) {
        availableRooms.push(room);
      }
    }

    return availableRooms;
  }
}

// Exporta uma instância singleton do storage para uso em toda a aplicação
export const storage = new DatabaseStorage();
