import { 
  roomCategories, rooms, seasons, prices, userProfiles, reservations, news,
  type RoomCategory, type InsertRoomCategory,
  type Room, type InsertRoom,
  type Season, type InsertSeason,
  type Price, type InsertPrice,
  type UserProfile, type InsertUserProfile,
  type Reservation, type InsertReservation,
  type News, type InsertNews,
} from "@shared/schema";
import { db } from "./db";
import { eq, and, gte, lte, or, ne, desc, asc, sql, inArray } from "drizzle-orm";

export interface IStorage {
  // Room Categories
  getRoomCategories(): Promise<RoomCategory[]>;
  getRoomCategory(id: string): Promise<RoomCategory | undefined>;
  createRoomCategory(category: InsertRoomCategory): Promise<RoomCategory>;
  updateRoomCategory(id: string, category: Partial<InsertRoomCategory>): Promise<RoomCategory | undefined>;
  deleteRoomCategory(id: string): Promise<boolean>;

  // Rooms
  getRooms(): Promise<Room[]>;
  getRoom(id: number): Promise<Room | undefined>;
  getRoomsByCategory(categoryId: string): Promise<Room[]>;
  getActiveRooms(): Promise<Room[]>;
  createRoom(room: InsertRoom): Promise<Room>;
  updateRoom(id: number, room: Partial<InsertRoom>): Promise<Room | undefined>;
  deleteRoom(id: number): Promise<boolean>;

  // Seasons
  getSeasons(): Promise<Season[]>;
  getSeason(id: number): Promise<Season | undefined>;
  getSeasonForDate(date: string): Promise<Season | undefined>;
  createSeason(season: InsertSeason): Promise<Season>;
  updateSeason(id: number, season: Partial<InsertSeason>): Promise<Season | undefined>;
  deleteSeason(id: number): Promise<boolean>;

  // Prices
  getPrices(): Promise<Price[]>;
  getPrice(id: number): Promise<Price | undefined>;
  getPriceForCategoryAndSeason(categoryId: string, seasonId: number): Promise<Price | undefined>;
  createPrice(price: InsertPrice): Promise<Price>;
  updatePrice(id: number, price: Partial<InsertPrice>): Promise<Price | undefined>;
  deletePrice(id: number): Promise<boolean>;

  // User Profiles
  getUserProfile(id: string): Promise<UserProfile | undefined>;
  getUserProfileByEmail(email: string): Promise<UserProfile | undefined>;
  createUserProfile(profile: InsertUserProfile): Promise<UserProfile>;
  updateUserProfile(id: string, profile: Partial<InsertUserProfile>): Promise<UserProfile | undefined>;

  // Reservations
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

  // News
  getNews(): Promise<News[]>;
  getPublishedNews(): Promise<News[]>;
  getNewsItem(id: number): Promise<News | undefined>;
  createNews(newsItem: InsertNews): Promise<News>;
  updateNews(id: number, newsItem: Partial<InsertNews>): Promise<News | undefined>;
  deleteNews(id: number): Promise<boolean>;

  // Availability
  getAvailableRooms(checkIn: string, checkOut: string, adults: number, kids: number): Promise<Room[]>;
}

export class DatabaseStorage implements IStorage {
  // Room Categories
  async getRoomCategories(): Promise<RoomCategory[]> {
    return db.select().from(roomCategories).orderBy(asc(roomCategories.id));
  }

  async getRoomCategory(id: string): Promise<RoomCategory | undefined> {
    const [category] = await db.select().from(roomCategories).where(eq(roomCategories.id, id));
    return category || undefined;
  }

  async createRoomCategory(category: InsertRoomCategory): Promise<RoomCategory> {
    const [created] = await db.insert(roomCategories).values(category).returning();
    return created;
  }

  async updateRoomCategory(id: string, category: Partial<InsertRoomCategory>): Promise<RoomCategory | undefined> {
    const [updated] = await db.update(roomCategories).set(category).where(eq(roomCategories.id, id)).returning();
    return updated || undefined;
  }

  async deleteRoomCategory(id: string): Promise<boolean> {
    const result = await db.delete(roomCategories).where(eq(roomCategories.id, id));
    return (result.rowCount ?? 0) > 0;
  }

  // Rooms
  async getRooms(): Promise<Room[]> {
    return db.select().from(rooms).orderBy(asc(rooms.name));
  }

  async getRoom(id: number): Promise<Room | undefined> {
    const [room] = await db.select().from(rooms).where(eq(rooms.id, id));
    return room || undefined;
  }

  async getRoomsByCategory(categoryId: string): Promise<Room[]> {
    return db.select().from(rooms).where(eq(rooms.categoryId, categoryId));
  }

  async getActiveRooms(): Promise<Room[]> {
    return db.select().from(rooms).where(
      and(eq(rooms.isActive, true), sql`${rooms.quantity} > 0`)
    ).orderBy(asc(rooms.name));
  }

  async createRoom(room: InsertRoom): Promise<Room> {
    const [created] = await db.insert(rooms).values(room).returning();
    return created;
  }

  async updateRoom(id: number, room: Partial<InsertRoom>): Promise<Room | undefined> {
    const [updated] = await db.update(rooms).set(room).where(eq(rooms.id, id)).returning();
    return updated || undefined;
  }

  async deleteRoom(id: number): Promise<boolean> {
    const result = await db.delete(rooms).where(eq(rooms.id, id));
    return (result.rowCount ?? 0) > 0;
  }

  // Seasons
  async getSeasons(): Promise<Season[]> {
    return db.select().from(seasons).orderBy(asc(seasons.startDate));
  }

  async getSeason(id: number): Promise<Season | undefined> {
    const [season] = await db.select().from(seasons).where(eq(seasons.id, id));
    return season || undefined;
  }

  async getSeasonForDate(date: string): Promise<Season | undefined> {
    const [season] = await db.select().from(seasons)
      .where(and(
        lte(seasons.startDate, date),
        gte(seasons.endDate, date),
        eq(seasons.isActive, true)
      ));
    return season || undefined;
  }

  async createSeason(season: InsertSeason): Promise<Season> {
    const [created] = await db.insert(seasons).values(season).returning();
    return created;
  }

  async updateSeason(id: number, season: Partial<InsertSeason>): Promise<Season | undefined> {
    const [updated] = await db.update(seasons).set(season).where(eq(seasons.id, id)).returning();
    return updated || undefined;
  }

  async deleteSeason(id: number): Promise<boolean> {
    const result = await db.delete(seasons).where(eq(seasons.id, id));
    return (result.rowCount ?? 0) > 0;
  }

  // Prices
  async getPrices(): Promise<Price[]> {
    return db.select().from(prices);
  }

  async getPrice(id: number): Promise<Price | undefined> {
    const [price] = await db.select().from(prices).where(eq(prices.id, id));
    return price || undefined;
  }

  async getPriceForCategoryAndSeason(categoryId: string, seasonId: number): Promise<Price | undefined> {
    const [price] = await db.select().from(prices)
      .where(and(eq(prices.categoryId, categoryId), eq(prices.seasonId, seasonId)));
    return price || undefined;
  }

  async createPrice(price: InsertPrice): Promise<Price> {
    const [created] = await db.insert(prices).values(price).returning();
    return created;
  }

  async updatePrice(id: number, price: Partial<InsertPrice>): Promise<Price | undefined> {
    const [updated] = await db.update(prices).set(price).where(eq(prices.id, id)).returning();
    return updated || undefined;
  }

  async deletePrice(id: number): Promise<boolean> {
    const result = await db.delete(prices).where(eq(prices.id, id));
    return (result.rowCount ?? 0) > 0;
  }

  // User Profiles
  async getUserProfile(id: string): Promise<UserProfile | undefined> {
    const [profile] = await db.select().from(userProfiles).where(eq(userProfiles.id, id));
    return profile || undefined;
  }

  async getUserProfileByEmail(email: string): Promise<UserProfile | undefined> {
    const [profile] = await db.select().from(userProfiles).where(eq(userProfiles.email, email));
    return profile || undefined;
  }

  async createUserProfile(profile: InsertUserProfile): Promise<UserProfile> {
    const [created] = await db.insert(userProfiles).values(profile).returning();
    return created;
  }

  async updateUserProfile(id: string, profile: Partial<InsertUserProfile>): Promise<UserProfile | undefined> {
    const [updated] = await db.update(userProfiles).set(profile).where(eq(userProfiles.id, id)).returning();
    return updated || undefined;
  }

  // Reservations
  async getReservations(): Promise<Reservation[]> {
    return db.select().from(reservations).orderBy(desc(reservations.createdAt));
  }

  async getReservation(id: number): Promise<Reservation | undefined> {
    const [reservation] = await db.select().from(reservations).where(eq(reservations.id, id));
    return reservation || undefined;
  }

  async getReservationsByUser(userId: string): Promise<Reservation[]> {
    return db.select().from(reservations)
      .where(eq(reservations.userId, userId))
      .orderBy(desc(reservations.checkIn));
  }

  async getReservationsByRoom(roomId: number): Promise<Reservation[]> {
    return db.select().from(reservations)
      .where(eq(reservations.roomId, roomId))
      .orderBy(desc(reservations.checkIn));
  }

  async getOverlappingReservations(roomId: number, checkIn: string, checkOut: string, excludeId?: number): Promise<Reservation[]> {
    const conditions = [
      eq(reservations.roomId, roomId),
      // Only pending or confirmed reservations block dates (not cancelled or completed)
      or(
        eq(reservations.status, 'pending'),
        eq(reservations.status, 'confirmed')
      ),
      or(
        and(lte(reservations.checkIn, checkIn), gte(reservations.checkOut, checkIn)),
        and(lte(reservations.checkIn, checkOut), gte(reservations.checkOut, checkOut)),
        and(gte(reservations.checkIn, checkIn), lte(reservations.checkOut, checkOut))
      )
    ];
    
    if (excludeId) {
      conditions.push(ne(reservations.id, excludeId));
    }

    return db.select().from(reservations).where(and(...conditions));
  }

  async createReservation(reservation: InsertReservation): Promise<Reservation> {
    const [created] = await db.insert(reservations).values(reservation).returning();
    return created;
  }

  async updateReservation(id: number, reservation: Partial<InsertReservation>): Promise<Reservation | undefined> {
    const [updated] = await db.update(reservations).set(reservation).where(eq(reservations.id, id)).returning();
    return updated || undefined;
  }

  async cancelReservation(id: number): Promise<Reservation | undefined> {
    const [updated] = await db.update(reservations)
      .set({ status: 'cancelled' })
      .where(eq(reservations.id, id))
      .returning();
    return updated || undefined;
  }

  async deleteReservation(id: number): Promise<boolean> {
    const result = await db.delete(reservations).where(eq(reservations.id, id));
    return (result.rowCount ?? 0) > 0;
  }

  async deleteReservations(ids: number[]): Promise<number> {
    if (ids.length === 0) return 0;
    const result = await db.delete(reservations).where(inArray(reservations.id, ids));
    return result.rowCount ?? 0;
  }

  async deleteCancelledReservations(): Promise<number> {
    const result = await db.delete(reservations).where(eq(reservations.status, 'cancelled'));
    return result.rowCount ?? 0;
  }

  async updateReservationsStatus(ids: number[], status: string): Promise<number> {
    if (ids.length === 0) return 0;
    const result = await db.update(reservations).set({ status }).where(inArray(reservations.id, ids));
    return result.rowCount ?? 0;
  }

  // News
  async getNews(): Promise<News[]> {
    return db.select().from(news).orderBy(desc(news.createdAt));
  }

  async getPublishedNews(): Promise<News[]> {
    return db.select().from(news)
      .where(eq(news.isPublished, true))
      .orderBy(desc(news.publishedAt));
  }

  async getNewsItem(id: number): Promise<News | undefined> {
    const [item] = await db.select().from(news).where(eq(news.id, id));
    return item || undefined;
  }

  async createNews(newsItem: InsertNews): Promise<News> {
    const [created] = await db.insert(news).values(newsItem).returning();
    return created;
  }

  async updateNews(id: number, newsItem: Partial<InsertNews>): Promise<News | undefined> {
    const [updated] = await db.update(news).set(newsItem).where(eq(news.id, id)).returning();
    return updated || undefined;
  }

  async deleteNews(id: number): Promise<boolean> {
    const result = await db.delete(news).where(eq(news.id, id));
    return (result.rowCount ?? 0) > 0;
  }

  // Availability
  async getAvailableRooms(checkIn: string, checkOut: string, adults: number, kids: number): Promise<Room[]> {
    // Get all active rooms with quantity > 0 that can accommodate the guests
    const eligibleRooms = await db.select().from(rooms)
      .where(and(
        eq(rooms.isActive, true),
        sql`${rooms.quantity} > 0`,
        gte(rooms.capacityAdults, adults),
        gte(rooms.capacityKids, kids)
      ));

    // Filter out rooms that have overlapping reservations
    const availableRooms: Room[] = [];
    for (const room of eligibleRooms) {
      const overlapping = await this.getOverlappingReservations(room.id, checkIn, checkOut);
      if (overlapping.length === 0) {
        availableRooms.push(room);
      }
    }

    return availableRooms;
  }
}

export const storage = new DatabaseStorage();
