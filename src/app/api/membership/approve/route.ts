// PATH: src/app/api/membership/approve/route.ts

import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { db } from "@/lib/db";
import { users, membershipRequests } from "@/lib/db/schema";
import { eq } from "drizzle-orm";

export async function POST(req: NextRequest) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user || (session.user as any).role !== "admin") {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { requestId, userId, action, durationMonths } = await req.json();

    if (!requestId || !userId || !["approved", "rejected"].includes(action)) {
      return NextResponse.json({ error: "Invalid request" }, { status: 400 });
    }

    // Update request status
    await db
      .update(membershipRequests)
      .set({ status: action, updatedAt: new Date() })
      .where(eq(membershipRequests.id, requestId));

    if (action === "approved") {
      // Calculate expiry: durationMonths from now
      const proExpiresAt = new Date();
      proExpiresAt.setMonth(proExpiresAt.getMonth() + (durationMonths ?? 1));

      await db
        .update(users)
        .set({
          isPro: true,
          proExpiresAt,
          proGrantedAt: new Date(),
        })
        .where(eq(users.id, userId));
    }

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("Membership approve error:", error);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}