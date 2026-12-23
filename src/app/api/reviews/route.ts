import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { getApprovedReviews, submitReview, approveReview, getBrandSettings } from "@/lib/db/queries";
import { db } from "@/lib/db";
import { products, reviews, users } from "@/lib/db/schema";
import { eq, desc } from "drizzle-orm";
import { z } from "zod";
import { formRateLimiter, getClientIp, rateLimitResponse } from "@/lib/rate-limit";

const ReviewSchema = z.object({
  productId: z.string().uuid(),
  rating: z.number().int().min(1).max(5),
  title: z.string().max(150).optional(),
  comment: z.string().max(2000).optional(),
  guestName: z.string().max(100).optional(),
  imageUrl: z.string().url().nullish(),
  imagePublicId: z.string().max(255).nullish(),
});

// GET /api/reviews?productId=xxx OR /api/reviews?all=true (admin single-query)
export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url);
  const all = searchParams.get("all") === "true";
  const productId = searchParams.get("productId");

  const session = await getServerSession(authOptions);
  const isAdmin = session?.user?.role === "admin";

  if (all) {
    if (!isAdmin) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }
    const limit = Math.min(Math.max(1, Number(searchParams.get("limit") ?? 100) || 100), 200);
    const offset = Math.max(0, Number(searchParams.get("offset") ?? 0) || 0);

    const rows = await db
      .select({
        id: reviews.id,
        productId: reviews.productId,
        productName: products.name,
        userId: reviews.userId,
        userName: users.name,
        guestName: reviews.guestName,
        rating: reviews.rating,
        title: reviews.title,
        comment: reviews.comment,
        isApproved: reviews.isApproved,
        isFeatured: reviews.isFeatured,
        createdAt: reviews.createdAt,
      })
      .from(reviews)
      .leftJoin(products, eq(reviews.productId, products.id))
      .leftJoin(users, eq(reviews.userId, users.id))
      .orderBy(desc(reviews.createdAt))
      .limit(limit)
      .offset(offset);

    return NextResponse.json({ reviews: rows });
  }

  if (!productId) {
    return NextResponse.json({ error: "productId required" }, { status: 400 });
  }

  // Check if moderation is enabled
  const settings = await getBrandSettings();
  const moderationOn = settings.reviewModerationEnabled !== false;

  if (isAdmin) {
    const rows = await db
      .select()
      .from(reviews)
      .where(eq(reviews.productId, productId))
      .orderBy(desc(reviews.createdAt));
    return NextResponse.json({ reviews: rows });
  }

  if (!moderationOn) {
    // Moderation OFF — show ALL reviews
    const rows = await db
      .select({
        review: reviews,
        userName: users.name,
        userImage: users.image,
      })
      .from(reviews)
      .leftJoin(users, eq(reviews.userId, users.id))
      .where(eq(reviews.productId, productId))
      .orderBy(desc(reviews.createdAt))
      .limit(50);
    return NextResponse.json({ reviews: rows });
  }

  // Moderation ON — only approved reviews
  const rows = await getApprovedReviews(productId);
  return NextResponse.json({ reviews: rows });
}

// POST /api/reviews — submit review
export async function POST(req: NextRequest) {
  const limit = formRateLimiter.check(`reviews:${getClientIp(req.headers)}`);
  if (!limit.allowed) {
    return rateLimitResponse(limit.retryAfterSec);
  }
  try {
    const body = await req.json();
    const parsed = ReviewSchema.parse(body);
    const session = await getServerSession(authOptions);
    const userId = session?.user?.id ?? null;

    // Require login OR guestName for guest reviews
    if (!userId && !parsed.guestName) {
      return NextResponse.json(
        { error: "Please sign in or provide your name to submit a review." },
        { status: 400 }
      );
    }

    // Check if moderation is enabled
    const settings = await getBrandSettings();
    const moderationOn = settings.reviewModerationEnabled !== false;

    await submitReview({
      ...parsed,
      userId,
      isApproved: !moderationOn,
    });

    return NextResponse.json({
      message: "Thank you for your review! It has been submitted successfully.",
    });
  } catch (e) {
    if (e instanceof z.ZodError) {
      return NextResponse.json({ error: (e as z.ZodError<any>).issues }, { status: 400 });
    }
    return NextResponse.json({ error: "Submit failed" }, { status: 500 });
  }
}

// PATCH /api/reviews — admin approve/reject
export async function PATCH(req: NextRequest) {
  const session = await getServerSession(authOptions);
  if (!session || session.user?.role !== "admin") {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { reviewId, action } = await req.json();
  if (!reviewId || !action) {
    return NextResponse.json({ error: "reviewId and action required" }, { status: 400 });
  }

  if (action === "approve") {
    const review = await approveReview(reviewId);
    return NextResponse.json({ review });
  }

  if (action === "reject") {
    await db.delete(reviews).where(eq(reviews.id, reviewId));
    return NextResponse.json({ ok: true });
  }

  return NextResponse.json({ error: "Invalid action" }, { status: 400 });
}
