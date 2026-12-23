import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { contactMessages } from "@/lib/db/schema";
import { eq } from "drizzle-orm";
import { requireAdmin } from "@/lib/api-auth";
import { formRateLimiter, getClientIp, rateLimitResponse } from "@/lib/rate-limit";

export async function POST(request: NextRequest) {
  const limit = formRateLimiter.check(`contact:${getClientIp(request.headers)}`);
  if (!limit.allowed) {
    return rateLimitResponse(limit.retryAfterSec);
  }
  try {
    const body = await request.json();
    const { name, email, subject, message } = body;

    if (!name?.trim() || !email?.trim() || !message?.trim()) {
      return NextResponse.json(
        { error: "Name, email, and message are required" },
        { status: 400 }
      );
    }

    // Basic email validation
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      return NextResponse.json(
        { error: "Invalid email address" },
        { status: 400 }
      );
    }

    const [msg] = await db
      .insert(contactMessages)
      .values({
        name: name.trim(),
        email: email.trim(),
        subject: subject?.trim() || null,
        message: message.trim(),
      })
      .returning();

    return NextResponse.json({ success: true, id: msg.id });
  } catch (error) {
    console.error("[Contact API]", error);
    return NextResponse.json(
      { error: "Failed to send message" },
      { status: 500 }
    );
  }
}

export async function PATCH(request: NextRequest) {
  const { error } = await requireAdmin();
  if (error) return error;

  try {
    const body = await request.json();
    const { messageId, markAllRead } = body as { messageId?: string; markAllRead?: boolean };

    if (markAllRead) {
      await db
        .update(contactMessages)
        .set({ isRead: true })
        .where(eq(contactMessages.isRead, false));
      return NextResponse.json({ success: true });
    }

    if (messageId) {
      await db
        .update(contactMessages)
        .set({ isRead: true })
        .where(eq(contactMessages.id, messageId));
      return NextResponse.json({ success: true });
    }

    return NextResponse.json({ error: "messageId or markAllRead is required" }, { status: 400 });
  } catch (err) {
    console.error("[Contact PATCH API]", err);
    return NextResponse.json({ error: "Failed to update message status" }, { status: 500 });
  }
}
