import { drizzle } from "drizzle-orm/node-postgres";
import pg from "pg";
import * as schema from "@shared/schema";

const { Pool } = pg;

// Use Supabase PostgreSQL database
const databaseUrl = process.env.SUPABASE_DATABASE_URL;

// --- INÍCIO DO DEBUG ---
// Isto vai imprimir o link no terminal para vermos se é o novo ou o velho
console.log("\n\n----------------------------------------------------");
console.log("🔍 DEBUG: O código está a ler este endereço:");
console.log(databaseUrl); 
console.log("----------------------------------------------------\n\n");
// --- FIM DO DEBUG ---

if (!databaseUrl) {
  throw new Error(
    "SUPABASE_DATABASE_URL must be set. Configure your Supabase database connection string.",
  );
}

export const pool = new Pool({ connectionString: databaseUrl });
export const db = drizzle(pool, { schema });

// Run migrations on startup
async function runMigrations() {
  try {
    // Add weekend_price_per_night column if it doesn't exist
    await pool.query(`
      ALTER TABLE prices 
      ADD COLUMN IF NOT EXISTS weekend_price_per_night DECIMAL(10,2)
    `);
    console.log("Database schema initialized successfully");
  } catch (error) {
    console.error("Migration error:", error);
  }
}

runMigrations();