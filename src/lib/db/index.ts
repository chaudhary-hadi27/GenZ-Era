/**
 * Neon Serverless PostgreSQL connection
 *
 * Uses @neondatabase/serverless for edge-compatible, connection-pooled access.
 * Single instance pattern — Next.js hot-reload safe via global cache.
 * Free tier: 0.5 GB storage, 190 compute hours/month — plenty for a small store.
 */

import { neon, neonConfig } from "@neondatabase/serverless";
import { drizzle } from "drizzle-orm/neon-http";
import * as schema from "./schema";
import https from "https";

// Custom fetch for Neon that enforces IPv4 using https.request
neonConfig.fetchFunction = async (url: any, options: any) => {
  const urlObj = new URL(url.toString());
  return new Promise((resolve, reject) => {
    const req = https.request({
      hostname: urlObj.hostname,
      port: 443,
      path: urlObj.pathname + urlObj.search,
      method: options?.method || 'POST',
      headers: options?.headers as Record<string, string>,
      family: 4, // Strictly enforce IPv4
    }, (res) => {
      let data = '';
      res.on('data', (chunk) => data += chunk);
      res.on('end', () => {
        resolve({
          ok: res.statusCode! >= 200 && res.statusCode! < 300,
          status: res.statusCode,
          json: async () => JSON.parse(data),
          text: async () => data,
        } as Response);
      });
    });
    req.on('error', reject);
    if (options?.body) req.write(options.body);
    req.end();
  });
};

// Enable connection caching
neonConfig.fetchConnectionCache = true;

function createDb() {
  if (!process.env.DATABASE_URL) {
    throw new Error("DATABASE_URL environment variable is not set.");
  }
  const sql = neon(process.env.DATABASE_URL);
  return drizzle(sql, { schema, logger: process.env.NODE_ENV === "development" });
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
