/**
 * ============================================================================
 * SCHEMA DA BASE DE DADOS - BookHotel
 * ============================================================================
 * Este ficheiro define a estrutura completa da base de dados usando Drizzle ORM.
 * Contém todas as tabelas, relações, esquemas de validação (Zod) e tipos TypeScript.
 * 
 * Organização:
 * - Categorias de Quartos (room_categories)
 * - Quartos (rooms)
 * - Épocas/Temporadas (seasons)
 * - Preços (prices)
 * - Perfis de Utilizador (profiles)
 * - Reservas (reservations)
 * - Notícias (news)
 * - Esquemas de Validação para API
 * ============================================================================
 */

import { pgTable, text, varchar, integer, boolean, date, timestamp, decimal, uuid } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod";
import { relations } from "drizzle-orm";

// ============================================================================
// CATEGORIAS DE QUARTOS
// ============================================================================
/**
 * Tabela que define as categorias de quartos do hotel.
 * Exemplos: 'basic' (Básico), 'premium' (Premium), 'ultra' (Ultra Luxo)
 * O ID é uma string descritiva que serve como identificador único.
 */
export const roomCategories = pgTable("room_categories", {
  id: varchar("id", { length: 50 }).primaryKey(), // ID único da categoria (ex: 'basic', 'premium')
  name: text("name").notNull(), // Nome apresentável da categoria (ex: 'Quarto Básico')
  description: text("description"), // Descrição opcional da categoria
});

// Esquema Zod para inserção de categorias
export const insertRoomCategorySchema = createInsertSchema(roomCategories);
export type InsertRoomCategory = z.infer<typeof insertRoomCategorySchema>;
export type RoomCategory = typeof roomCategories.$inferSelect;

// ============================================================================
// QUARTOS
// ============================================================================
/**
 * Tabela principal de quartos do hotel.
 * Cada quarto pertence a uma categoria e tem capacidade definida para adultos e crianças.
 * O campo 'quantity' permite gerir múltiplas unidades do mesmo tipo de quarto.
 */
export const rooms = pgTable("rooms", {
  id: integer("id").primaryKey().generatedAlwaysAsIdentity(), // ID auto-incrementado
  categoryId: varchar("category_id", { length: 50 }).references(() => roomCategories.id), // FK para categoria
  name: text("name").notNull(), // Nome do quarto (ex: 'Suite Deluxe 201')
  description: text("description"), // Descrição detalhada do quarto
  capacityAdults: integer("capacity_adults").notNull().default(2), // Capacidade máxima de adultos
  capacityKids: integer("capacity_kids").notNull().default(0), // Capacidade máxima de crianças
  imageUrl: text("image_url"), // URL da imagem principal (legado)
  images: text("images").array(), // Array de URLs de imagens para galeria
  amenities: text("amenities").array(), // Lista de comodidades (ex: ['WiFi', 'TV', 'Ar Condicionado'])
  isActive: boolean("is_active").notNull().default(true), // Se o quarto está disponível para reservas
  quantity: integer("quantity").notNull().default(1), // Quantidade de unidades deste tipo de quarto
});

/**
 * Relação: Cada quarto pertence a uma categoria.
 * Permite fazer queries como: room.category.name
 */
export const roomsRelations = relations(rooms, ({ one }) => ({
  category: one(roomCategories, {
    fields: [rooms.categoryId],
    references: [roomCategories.id],
  }),
}));

export const insertRoomSchema = createInsertSchema(rooms);
export type InsertRoom = z.infer<typeof insertRoomSchema>;
export type Room = typeof rooms.$inferSelect;

// ============================================================================
// NÚMEROS DE QUARTO (INVENTÁRIO FÍSICO)
// ============================================================================
/**
 * Tabela que representa os números de quarto físicos do hotel.
 * Cada tipo de quarto (rooms) pode ter múltiplos números de quarto (ex: 101, 102, 103).
 * Esta tabela permite gestão individual de cada unidade física.
 */
export const roomNumbers = pgTable("room_numbers", {
  id: integer("id").primaryKey().generatedAlwaysAsIdentity(),
  roomId: integer("room_id").references(() => rooms.id).notNull(),
  number: varchar("number", { length: 20 }).notNull(),
  floor: integer("floor"),
  isActive: boolean("is_active").notNull().default(true),
  notes: text("notes"),
});

export const roomNumbersRelations = relations(roomNumbers, ({ one }) => ({
  room: one(rooms, {
    fields: [roomNumbers.roomId],
    references: [rooms.id],
  }),
}));

export const insertRoomNumberSchema = createInsertSchema(roomNumbers);
export type InsertRoomNumber = z.infer<typeof insertRoomNumberSchema>;
export type RoomNumber = typeof roomNumbers.$inferSelect;

// ============================================================================
// ÉPOCAS/TEMPORADAS
// ============================================================================
/**
 * Tabela de épocas do ano para definição de preços sazonais.
 * Exemplos: 'Época Alta' (Verão), 'Época Baixa' (Inverno), 'Natal/Ano Novo'
 * Cada época tem datas de início e fim que determinam quando está ativa.
 */
export const seasons = pgTable("seasons", {
  id: integer("id").primaryKey().generatedAlwaysAsIdentity(), // ID auto-incrementado
  name: text("name").notNull(), // Nome da época (ex: 'Época Alta 2025')
  startDate: date("start_date").notNull(), // Data de início da época
  endDate: date("end_date").notNull(), // Data de fim da época
  isActive: boolean("is_active").notNull().default(true), // Se a época está ativa
});

export const insertSeasonSchema = createInsertSchema(seasons);
export type InsertSeason = z.infer<typeof insertSeasonSchema>;
export type Season = typeof seasons.$inferSelect;

// ============================================================================
// PREÇOS
// ============================================================================
/**
 * Tabela de preços por noite.
 * Define o preço para cada combinação de categoria de quarto + época.
 * Exemplo: 'Quarto Premium' na 'Época Alta' custa 150€ por noite.
 */
export const prices = pgTable("prices", {
  id: integer("id").primaryKey().generatedAlwaysAsIdentity(), // ID auto-incrementado
  categoryId: varchar("category_id", { length: 50 }).references(() => roomCategories.id), // FK para categoria
  seasonId: integer("season_id").references(() => seasons.id), // FK para época
  pricePerNight: decimal("price_per_night", { precision: 10, scale: 2 }).notNull(), // Preço por noite em € (dias de semana)
  weekendPricePerNight: decimal("weekend_price_per_night", { precision: 10, scale: 2 }), // Preço por noite em € (fim de semana: Sáb/Dom)
});

/**
 * Relações: Cada preço está ligado a uma categoria e uma época.
 */
export const pricesRelations = relations(prices, ({ one }) => ({
  category: one(roomCategories, {
    fields: [prices.categoryId],
    references: [roomCategories.id],
  }),
  season: one(seasons, {
    fields: [prices.seasonId],
    references: [seasons.id],
  }),
}));

export const insertPriceSchema = createInsertSchema(prices);
export type InsertPrice = z.infer<typeof insertPriceSchema>;
export type Price = typeof prices.$inferSelect;

// ============================================================================
// PERFIS DE UTILIZADOR
// ============================================================================
/**
 * Tabela de perfis que estende a autenticação do Supabase.
 * O ID corresponde ao UUID do utilizador no Supabase Auth.
 * O campo 'role' determina se é utilizador normal ('user') ou administrador ('admin').
 */
export const profiles = pgTable("profiles", {
  id: uuid("id").primaryKey(), // UUID do Supabase Auth
  email: text("email").notNull(), // Email do utilizador
  role: text("role").notNull().default("user"), // Papel: 'user' ou 'admin'
  fullName: text("full_name"), // Nome completo do utilizador
  phone: text("phone"), // Telemóvel do utilizador
  address: text("address"), // Rua/Morada do utilizador
  city: text("city"), // Cidade do utilizador
  postalCode: text("postal_code"), // Código postal do utilizador
  country: text("country"), // País do utilizador (código ISO)
  createdAt: timestamp("created_at").notNull().defaultNow(), // Data de criação do perfil
});

export const insertProfileSchema = createInsertSchema(profiles);
export type InsertProfile = z.infer<typeof insertProfileSchema>;
export type Profile = typeof profiles.$inferSelect;

// Aliases para compatibilidade retroativa com código antigo
export const userProfiles = profiles;
export type UserProfile = Profile;
export type InsertUserProfile = InsertProfile;

// ============================================================================
// RESERVAS
// ============================================================================
/**
 * Tabela principal de reservas do hotel.
 * Guarda todas as informações sobre cada reserva incluindo:
 * - Quarto e datas (check-in/check-out)
 * - Informações do hóspede
 * - Estado da reserva (pendente, confirmada, cancelada, concluída)
 * - Preço total calculado
 */
export const reservations = pgTable("reservations", {
  id: integer("id").primaryKey().generatedAlwaysAsIdentity(), // ID auto-incrementado
  roomId: integer("room_id").references(() => rooms.id), // FK para o tipo de quarto
  roomNumberId: integer("room_number_id").references(() => roomNumbers.id), // FK para o número de quarto físico (atribuído pelo admin)
  userId: uuid("user_id"), // UUID do utilizador que fez a reserva (do Supabase Auth)
  checkIn: date("check_in").notNull(), // Data de entrada
  checkOut: date("check_out").notNull(), // Data de saída
  adults: integer("adults").notNull().default(1), // Número de adultos
  children: integer("children").notNull().default(0), // Número de crianças
  totalPrice: decimal("total_price", { precision: 10, scale: 2 }).notNull(), // Preço total em €
  status: varchar("status", { length: 20 }).notNull().default("pending"), // Estado: pending, confirmed, cancelled, completed
  guestName: text("guest_name").notNull(), // Nome do hóspede principal
  guestEmail: text("guest_email").notNull(), // Email de contacto
  guestPhone: text("guest_phone"), // Telefone (opcional)
  specialRequests: text("special_requests"), // Pedidos especiais (ex: 'Berço para bebé')
  createdAt: timestamp("created_at").notNull().defaultNow(), // Data de criação da reserva
});

/**
 * Relação: Cada reserva está associada a um quarto.
 * Permite fazer queries como: reservation.room.name
 */
export const reservationsRelations = relations(reservations, ({ one }) => ({
  room: one(rooms, {
    fields: [reservations.roomId],
    references: [rooms.id],
  }),
}));

export const insertReservationSchema = createInsertSchema(reservations);
export type InsertReservation = z.infer<typeof insertReservationSchema>;
export type Reservation = typeof reservations.$inferSelect;

// ============================================================================
// NOTÍCIAS
// ============================================================================
/**
 * Tabela de notícias/blog do hotel.
 * Permite publicar novidades, promoções e informações para os hóspedes.
 */
export const news = pgTable("news", {
  id: integer("id").primaryKey().generatedAlwaysAsIdentity(), // ID auto-incrementado
  title: text("title").notNull(), // Título da notícia
  content: text("content").notNull(), // Conteúdo completo (pode ser HTML ou Markdown)
  excerpt: text("excerpt"), // Resumo curto para listagens
  imageUrl: text("image_url"), // URL da imagem de destaque
  isPublished: boolean("is_published").notNull().default(false), // Se está publicada ou em rascunho
  publishedAt: timestamp("published_at"), // Data de publicação
  createdAt: timestamp("created_at").notNull().defaultNow(), // Data de criação
});

export const insertNewsSchema = createInsertSchema(news);
export type InsertNews = z.infer<typeof insertNewsSchema>;
export type News = typeof news.$inferSelect;

// ============================================================================
// ESQUEMAS DE VALIDAÇÃO PARA API
// ============================================================================

/**
 * Esquema de validação para criar uma nova reserva.
 * Usado na rota POST /api/reservations para validar os dados enviados pelo cliente.
 */
export const createReservationRequestSchema = z.object({
  roomId: z.number(), // ID do quarto a reservar
  checkIn: z.string(), // Data de entrada (formato: YYYY-MM-DD)
  checkOut: z.string(), // Data de saída (formato: YYYY-MM-DD)
  adults: z.number().min(1).max(6), // Número de adultos (1-6)
  children: z.number().min(0).max(4), // Número de crianças (0-4)
  guestName: z.string().min(1), // Nome obrigatório
  guestEmail: z.string().email(), // Email válido obrigatório
  guestPhone: z.string().optional(), // Telefone opcional
  specialRequests: z.string().optional(), // Pedidos especiais opcionais
});

export type CreateReservationRequest = z.infer<typeof createReservationRequestSchema>;

/**
 * Esquema de validação para pesquisa de quartos disponíveis.
 * Usado na rota POST /api/rooms/search para filtrar quartos por disponibilidade.
 */
export const searchRoomsRequestSchema = z.object({
  checkIn: z.string(), // Data de entrada desejada
  checkOut: z.string(), // Data de saída desejada
  adults: z.number().min(1), // Mínimo 1 adulto
  children: z.number().min(0), // 0 ou mais crianças
});

export type SearchRoomsRequest = z.infer<typeof searchRoomsRequestSchema>;
