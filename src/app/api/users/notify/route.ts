// PATH: src/app/api/users/notify/route.ts

import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { db } from "@/lib/db";
import { notifications } from "@/lib/db/schema";

export async function POST(req: NextRequest) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user || (session.user as any).role !== "admin") {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { userId, type, customMessage } = await req.json();

    // membership_expiring = admin manually sends renewal reminder
    // The message is built in PeopleClient and passed as customMessage
    const title = type === "membership_expiring"
      ? "⏳ Membership Expiring Soon"
      : "⚠️ Admin Notice";

    const body = customMessage || "Please check your membership status.";

    await db.insert(notifications).values({
      userId,
      type,
      title,
      body,
      isRead: false,
      createdAt: new Date(),
    });

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("Notify error:", error);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}