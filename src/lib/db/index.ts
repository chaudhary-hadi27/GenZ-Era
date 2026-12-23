/**
 * Neon Serverless PostgreSQL connection (WebSocket Pool driver)
 *
 * Uses @neondatabase/serverless Pool + drizzle-orm/neon-serverless so interactive
 * transactions (`db.transaction`) are supported across order/stock/coin/coupon updates.
 */

import dns from "node:dns";
import { Pool, neonConfig } from "@neondatabase/serverless";
import { drizzle } from "drizzle-orm/neon-serverless";
import ws from "ws";
import * as schema from "./schema";

dns.setDefaultResultOrder("ipv4first");

class IPv4WebSocket extends ws {
  constructor(
    address: string | URL,
    protocols?: string | string[],
    options?: ws.ClientOptions
  ) {
    super(address, protocols, { ...options, family: 4 });
  }
}

neonConfig.webSocketConstructor = IPv4WebSocket as unknown as typeof WebSocket;

function createDb() {
  if (!process.env.DATABASE_URL) {
    throw new Error("DATABASE_URL environment variable is not set.");
  }
  const pool = new Pool({ connectionString: process.env.DATABASE_URL });
  return drizzle(pool, { schema, logger: process.env.NODE_ENV === "development" });
}

// Prevent multiple connections during Next.js hot-reload in development
const globalForDb = globalThis as unknown as {
  db: ReturnType<typeof createDb> | undefined;
};

export const db = globalForDb.db ?? createDb();

if (process.env.NODE_ENV !== "production") {
  globalForDb.db = db;
}

export type Db = typeof db;
