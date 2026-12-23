import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { db } from "@/lib/db";
import { membershipRequests } from "@/lib/db/schema";
import { formRateLimiter, getClientIp, rateLimitResponse } from "@/lib/rate-limit";

export async function POST(req: Request) {
  const limit = formRateLimiter.check(`membership:${getClientIp(req.headers)}`);
  if (!limit.allowed) {
    return rateLimitResponse(limit.retryAfterSec);
  }
  const session = await getServerSession(authOptions);
  
  if (!session?.user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const data = await req.json();
    const { receiptUrl, receiptPublicId, paymentMethod, amount } = data;

    if (!receiptUrl || !paymentMethod) {
      return NextResponse.json({ error: "Missing required fields" }, { status: 400 });
    }

    // Create the membership request
    await db.insert(membershipRequests).values({
      userId: session.user.id,
      receiptUrl,
      receiptPublicId,
      paymentMethod,
      amount: amount || 999,
      status: "pending",
    });

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("MEMBERSHIP_REQUEST_ERROR:", error);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}
