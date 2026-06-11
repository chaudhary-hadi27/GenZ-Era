import { db } from "../src/lib/db";
import { brandSettings } from "../src/lib/db/schema";
import { eq } from "drizzle-orm";

async function main() {
  await db.update(brandSettings).set({
    whatsappGroupLink: "https://chat.whatsapp.com/testgroup",
    whatsappCommunityLink: "https://chat.whatsapp.com/testcommunity",
  }).where(eq(brandSettings.id, 1));
  console.log("Updated WhatsApp settings.");
}

main().catch(console.error).finally(() => process.exit(0));
