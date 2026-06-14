// /api/users/notify/route.ts
// Sends a warning notification that appears in the user's account

import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { db } from "@/lib/db";
import { notifications } from "@/lib/db/schema";

export async function POST(req: NextRequest) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user || session.user.role !== "admin") {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { userId, type } = await req.json();

    const messages: Record<string, { title: string; body: string }> = {
      pro_unpaid: {
        title: "⚠️ Membership Payment Required",
        body: "Your Pro membership payment could not be verified. Please submit a valid payment receipt to avoid losing your Pro benefits. Contact support if you believe this is an error.",
      },
      account_warning: {
        title: "⚠️ Account Warning",
        body: "Your account has received a warning from our team. Please review our community guidelines. Continued violations may result in account suspension.",
      },
      payment_failed: {
        title: "💳 Payment Issue Detected",
        body: "We noticed an issue with a recent payment. Please update your payment information or contact support.",
      },
    };

    const msg = messages[type] || {
      title: "⚠️ Admin Notice",
      body: "You have received a notice from the admin team. Please check your account.",
    };

    // Insert notification into DB — shown in user's account notifications panel
    await db.insert(notifications).values({
      userId,
      type: "warning",
      title: msg.title,
      body: msg.body,
      isRead: false,
      createdAt: new Date(),
    });

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("Notify error:", error);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}


