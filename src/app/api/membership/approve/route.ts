import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { db } from "@/lib/db";
import { membershipRequests, users } from "@/lib/db/schema";
import { eq } from "drizzle-orm";

export async function POST(req: Request) {
  const session = await getServerSession(authOptions);
  // @ts-expect-error
  if (session?.user?.role !== "admin") {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { requestId, userId, action } = await req.json();

  if (!requestId || !userId || !action) {
    return NextResponse.json({ error: "Missing data" }, { status: 400 });
  }

  try {
    // 1. Update the request status
    await db
      .update(membershipRequests)
      .set({ status: action, updatedAt: new Date() })
      .where(eq(membershipRequests.id, requestId));

    // 2. If approved, update the user to be PRO
    if (action === "approved") {
      await db
        .update(users)
        .set({ isPro: true })
        .where(eq(users.id, userId));
    }

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("FAILED_MEMBERSHIP_ACTION:", error);
    return NextResponse.json({ error: "Internal error" }, { status: 500 });
  }
}
