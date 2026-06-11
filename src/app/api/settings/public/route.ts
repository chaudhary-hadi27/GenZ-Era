import { NextResponse } from "next/server";
import { getBrandSettings } from "@/lib/db/queries";

// Fully generic public settings endpoint
export const revalidate = 60; // Cache for 60 seconds

export async function GET() {
  try {
    const settings = await getBrandSettings();
    return NextResponse.json({ settings });
  } catch (error) {
    return NextResponse.json({ error: "Failed to load brand settings" }, { status: 500 });
  }
}
