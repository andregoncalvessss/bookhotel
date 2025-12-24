import { pgTable, text, varchar, integer, boolean, date, timestamp, decimal, uuid } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod";
import { relations } from "drizzle-orm";

// Room Categories
export const roomCategories = pgTable("room_categories", {
  id: varchar("id", { length: 50 }).primaryKey(),
  name: text("name").notNull(),
  description: text("description"),
});

export const insertRoomCategorySchema = createInsertSchema(roomCategories);
export type InsertRoomCategory = z.infer<typeof insertRoomCategorySchema>;
export type RoomCategory = typeof roomCategories.$inferSelect;

// Rooms
export const rooms = pgTable("rooms", {
  id: integer("id").primaryKey().generatedAlwaysAsIdentity(),
  categoryId: varchar("category_id", { length: 50 }).references(() => roomCategories.id),
  name: text("name").notNull(),
  description: text("description"),
  capacityAdults: integer("capacity_adults").notNull().default(2),
  capacityKids: integer("capacity_kids").notNull().default(0),
  imageUrl: text("image_url"),
  images: text("images").array(),
  amenities: text("amenities").array(),
  isActive: boolean("is_active").notNull().default(true),
  quantity: integer("quantity").notNull().default(1),
});

export const roomsRelations = relations(rooms, ({ one }) => ({
  category: one(roomCategories, {
    fields: [rooms.categoryId],
    references: [roomCategories.id],
  }),
}));

export const insertRoomSchema = createInsertSchema(rooms);
export type InsertRoom = z.infer<typeof insertRoomSchema>;
export type Room = typeof rooms.$inferSelect;

// Seasons
export const seasons = pgTable("seasons", {
  id: integer("id").primaryKey().generatedAlwaysAsIdentity(),
  name: text("name").notNull(),
  startDate: date("start_date").notNull(),
  endDate: date("end_date").notNull(),
  isActive: boolean("is_active").notNull().default(true),
});

export const insertSeasonSchema = createInsertSchema(seasons);
export type InsertSeason = z.infer<typeof insertSeasonSchema>;
export type Season = typeof seasons.$inferSelect;

// Prices (per category per season)
export const prices = pgTable("prices", {
  id: integer("id").primaryKey().generatedAlwaysAsIdentity(),
  categoryId: varchar("category_id", { length: 50 }).references(() => roomCategories.id),
  seasonId: integer("season_id").references(() => seasons.id),
  pricePerNight: decimal("price_per_night", { precision: 10, scale: 2 }).notNull(),
});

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

// User Profiles (matches Supabase public.profiles table)
export const profiles = pgTable("profiles", {
  id: uuid("id").primaryKey(),
  email: text("email").notNull(),
  role: text("role").notNull().default("user"),
  createdAt: timestamp("created_at").notNull().defaultNow(),
});

export const insertProfileSchema = createInsertSchema(profiles);
export type InsertProfile = z.infer<typeof insertProfileSchema>;
export type Profile = typeof profiles.$inferSelect;

// Alias for backward compatibility
export const userProfiles = profiles;
export type UserProfile = Profile;
export type InsertUserProfile = InsertProfile;

// Reservations
export const reservations = pgTable("reservations", {
  id: integer("id").primaryKey().generatedAlwaysAsIdentity(),
  roomId: integer("room_id").references(() => rooms.id),
  userId: uuid("user_id"),
  checkIn: date("check_in").notNull(),
  checkOut: date("check_out").notNull(),
  adults: integer("adults").notNull().default(1),
  children: integer("children").notNull().default(0),
  totalPrice: decimal("total_price", { precision: 10, scale: 2 }).notNull(),
  status: varchar("status", { length: 20 }).notNull().default("pending"),
  guestName: text("guest_name").notNull(),
  guestEmail: text("guest_email").notNull(),
  guestPhone: text("guest_phone"),
  specialRequests: text("special_requests"),
  createdAt: timestamp("created_at").notNull().defaultNow(),
});

export const reservationsRelations = relations(reservations, ({ one }) => ({
  room: one(rooms, {
    fields: [reservations.roomId],
    references: [rooms.id],
  }),
}));

export const insertReservationSchema = createInsertSchema(reservations);
export type InsertReservation = z.infer<typeof insertReservationSchema>;
export type Reservation = typeof reservations.$inferSelect;

// News/Blog Posts
export const news = pgTable("news", {
  id: integer("id").primaryKey().generatedAlwaysAsIdentity(),
  title: text("title").notNull(),
  content: text("content").notNull(),
  excerpt: text("excerpt"),
  imageUrl: text("image_url"),
  isPublished: boolean("is_published").notNull().default(false),
  publishedAt: timestamp("published_at"),
  createdAt: timestamp("created_at").notNull().defaultNow(),
});

export const insertNewsSchema = createInsertSchema(news);
export type InsertNews = z.infer<typeof insertNewsSchema>;
export type News = typeof news.$inferSelect;

// Validation schemas for API requests
export const createReservationRequestSchema = z.object({
  roomId: z.number(),
  checkIn: z.string(),
  checkOut: z.string(),
  adults: z.number().min(1).max(6),
  children: z.number().min(0).max(4),
  guestName: z.string().min(1),
  guestEmail: z.string().email(),
  guestPhone: z.string().optional(),
  specialRequests: z.string().optional(),
});

export type CreateReservationRequest = z.infer<typeof createReservationRequestSchema>;

export const searchRoomsRequestSchema = z.object({
  checkIn: z.string(),
  checkOut: z.string(),
  adults: z.number().min(1),
  children: z.number().min(0),
});

export type SearchRoomsRequest = z.infer<typeof searchRoomsRequestSchema>;
