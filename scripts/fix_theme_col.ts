
import { neon } from '@neondatabase/serverless';
import { config } from 'dotenv';

config({ path: '/home/findme/WebstormProjects/shopos/.env.local' });

async function migrate() {
  const sql = neon(process.env.DATABASE_URL!);
  
  console.log('Adding theme column to brand_settings...');
  try {
    await sql`ALTER TABLE "brand_settings" ADD COLUMN IF NOT EXISTS "theme" varchar(20) DEFAULT 'dark' NOT NULL`;
    console.log('Successfully added theme column.');
  } catch (err) {
    console.error('Error adding theme column:', err);
  }
}

migrate();
