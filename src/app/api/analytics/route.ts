import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { trackEvent, getTopProducts, getConversionFunnel, getRevenueStats } from "@/lib/db/queries";
import { hashString } from "@/lib/utils";
import { z } from "zod";

const EventSchema = z.object({
  eventType: z.enum([
    "product_view", "category_view", "search",
    "add_to_cart", "remove_from_cart",
    "checkout_start", "purchase", "wishlist_add",
  ]),
  sessionId: z.string().max(36),
  productId: z.string().uuid().optional(),
  categoryId: z.string().uuid().optional(),
  metadata: z.record(z.string(), z.unknown()).optional(),
  deviceType: z.enum(["mobile", "tablet", "desktop"]).optional(),
});

// POST /api/analytics — fire-and-forget from client
export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const parsed = EventSchema.parse(body);
    const session = await getServerSession(authOptions);
    // @ts-expect-error
    const userId = session?.user?.id ?? null;

    // Hash the IP for privacy (never store raw IP)
    const ip = req.headers.get("x-forwarded-for")?.split(",")[0]?.trim()
      ?? req.headers.get("x-real-ip")
      ?? "unknown";
    const ipHash = await hashString(ip);

    trackEvent({ ...parsed, userId, ipHash }); // non-blocking

    return NextResponse.json({ ok: true });
  } catch {
    // Silent fail — analytics must never break the app
    return NextResponse.json({ ok: false });
  }
}

// GET /api/analytics — admin dashboard data
export async function GET(req: NextRequest) {
  const session = await getServerSession(authOptions);
  // @ts-expect-error
  if (!session || session.user?.role !== "admin") {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { searchParams } = new URL(req.url);
  const type = searchParams.get("type") ?? "overview";
  const days = Number(searchParams.get("days") ?? 7);

  try {
    if (type === "top_products") {
      const data = await getTopProducts(days, 10);
      return NextResponse.json({ data });
    }
    if (type === "funnel") {
      const data = await getConversionFunnel(days);
      return NextResponse.json({ data });
    }
    if (type === "revenue") {
      const data = await getRevenueStats();
      return NextResponse.json({ data });
    }

    // Default overview — return all
    const [topProducts, funnel, revenue] = await Promise.all([
      getTopProducts(days, 5),
      getConversionFunnel(days),
      getRevenueStats(),
    ]);
    return NextResponse.json({ topProducts, funnel, revenue });
  } catch (e) {
    console.error(e);
    return NextResponse.json({ error: "Failed to fetch analytics" }, { status: 500 });
  }
}
