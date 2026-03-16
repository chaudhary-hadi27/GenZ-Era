import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { getApprovedReviews, submitReview, approveReview } from "@/lib/db/queries";
import { db } from "@/lib/db";
import { reviews } from "@/lib/db/schema";
import { eq, desc } from "drizzle-orm";
import { z } from "zod";

const ReviewSchema = z.object({
  productId: z.string().uuid(),
  rating: z.number().int().min(1).max(5),
  title: z.string().max(150).optional(),
  comment: z.string().max(2000).optional(),
  guestName: z.string().max(100).optional(),
});

// GET /api/reviews?productId=xxx
export async function GET(req: NextRequest) {
  const productId = new URL(req.url).searchParams.get("productId");
  if (!productId) {
    return NextResponse.json({ error: "productId required" }, { status: 400 });
  }

  // Admin can see all reviews; public only sees approved
  const session = await getServerSession(authOptions);
  // @ts-expect-error
  const isAdmin = session?.user?.role === "admin";

  if (isAdmin) {
    const rows = await db
      .select()
      .from(reviews)
      .where(eq(reviews.productId, productId))
      .orderBy(desc(reviews.createdAt));
    return NextResponse.json({ reviews: rows });
  }

  const rows = await getApprovedReviews(productId);
  return NextResponse.json({ reviews: rows });
}

// POST /api/reviews — submit review
export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const parsed = ReviewSchema.parse(body);
    const session = await getServerSession(authOptions);
    // @ts-expect-error
    const userId = session?.user?.id ?? null;

    // Require login OR guestName for guest reviews
    if (!userId && !parsed.guestName) {
      return NextResponse.json(
        { error: "Please sign in or provide your name to submit a review." },
        { status: 400 }
      );
    }

    await submitReview({
      ...parsed,
      userId,
      // Reviews are NOT approved by default — user sees "submitted" but doesn't
      // know it's pending. They cannot see other unnapproved reviews. ✓ Psych trick.
      isApproved: false,
    });

    return NextResponse.json({
      message: "Thank you for your review! It has been submitted successfully.",
    });
  } catch (e) {
    if (e instanceof z.ZodError) {
      return NextResponse.json({ error: e.errors }, { status: 400 });
    }
    return NextResponse.json({ error: "Failed to submit review" }, { status: 500 });
  }
}

// PATCH /api/reviews — admin approve/reject
export async function PATCH(req: NextRequest) {
  const session = await getServerSession(authOptions);
  // @ts-expect-error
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
