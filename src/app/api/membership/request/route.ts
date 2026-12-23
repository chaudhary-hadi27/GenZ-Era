import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { db } from "@/lib/db";
import { getBrandSettings } from "@/lib/db/queries";
import { membershipRequests } from "@/lib/db/schema";
import { resolveMembershipPricing } from "@/lib/membership";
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
    const { receiptUrl, receiptPublicId, paymentMethod, durationMonths } = data as {
      receiptUrl?: string;
      receiptPublicId?: string;
      paymentMethod?: string;
      durationMonths?: number;
    };

    if (!receiptUrl || !paymentMethod) {
      return NextResponse.json({ error: "Missing required fields" }, { status: 400 });
    }

    const months = Number(durationMonths ?? 1);
    const settings = await getBrandSettings();
    const tiers = resolveMembershipPricing(settings.membershipPricing, settings.membershipFee);
    const matchedTier = tiers.find((t) => t.months === months);

    if (!matchedTier) {
      return NextResponse.json(
        { error: "Invalid membership duration selected." },
        { status: 400 }
      );
    }

    // Server-authoritative pricing from DB brand_settings
    await db.insert(membershipRequests).values({
      userId: session.user.id,
      receiptUrl,
      receiptPublicId: receiptPublicId ?? "",
      paymentMethod,
      durationMonths: matchedTier.months,
      amount: matchedTier.price,
      status: "pending",
    });

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("MEMBERSHIP_REQUEST_ERROR:", error);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}
