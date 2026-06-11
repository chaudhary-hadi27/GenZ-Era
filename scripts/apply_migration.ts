import { db } from "../src/lib/db";
import { sql } from "drizzle-orm";

async function main() {
  await db.execute(sql`ALTER TABLE "brand_settings" ADD COLUMN IF NOT EXISTS "whatsapp_community_link" varchar(500);`);
  console.log("Migration applied.");
}
main().catch(console.error).finally(() => process.exit(0));
