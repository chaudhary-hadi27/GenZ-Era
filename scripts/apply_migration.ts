import dotenv from "dotenv";
dotenv.config({ path: ".env.local" });

import { db } from "../src/lib/db";
import { sql } from "drizzle-orm";

async function main() {
  console.log("Applying migrations...");
  const queries = [
    `ALTER TABLE "brand_settings" ADD COLUMN IF NOT EXISTS "header_bg_color" varchar(7) DEFAULT '#ffffff' NOT NULL;`,
    `ALTER TABLE "brand_settings" ADD COLUMN IF NOT EXISTS "header_text_color" varchar(7) DEFAULT '#020617' NOT NULL;`,
    `ALTER TABLE "brand_settings" ADD COLUMN IF NOT EXISTS "footer_bg_color" varchar(7) DEFAULT '#ffffff' NOT NULL;`,
    `ALTER TABLE "brand_settings" ADD COLUMN IF NOT EXISTS "footer_text_color" varchar(7) DEFAULT '#64748b' NOT NULL;`,
    `ALTER TABLE "brand_settings" ADD COLUMN IF NOT EXISTS "button_bg_color" varchar(7) DEFAULT '#e94560' NOT NULL;`,
    `ALTER TABLE "brand_settings" ADD COLUMN IF NOT EXISTS "button_text_color" varchar(7) DEFAULT '#ffffff' NOT NULL;`,
    `ALTER TABLE "brand_settings" ADD COLUMN IF NOT EXISTS "body_bg_color" varchar(7) DEFAULT '#ffffff' NOT NULL;`,
    `ALTER TABLE "brand_settings" ADD COLUMN IF NOT EXISTS "body_text_color" varchar(7) DEFAULT '#020617' NOT NULL;`,
    `ALTER TABLE "brand_settings" ADD COLUMN IF NOT EXISTS "card_bg_color" varchar(7) DEFAULT '#ffffff' NOT NULL;`,
    `ALTER TABLE "brand_settings" ADD COLUMN IF NOT EXISTS "membership_fee" integer DEFAULT 999 NOT NULL;`
  ];

  for (const query of queries) {
    console.log(`Executing: ${query}`);
    await db.execute(sql.raw(query));
  }
  
  console.log("Migration applied successfully.");
}

main().catch(console.error).finally(() => process.exit(0));
