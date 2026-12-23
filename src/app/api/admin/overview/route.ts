import { NextResponse } from "next/server";
import { requireAdmin } from "@/lib/api-auth";
import { getAdminNeedsActionStats, getRevenueStats } from "@/lib/db/queries";

export const dynamic = "force-dynamic";

// GET /api/admin/overview — live counts for Home & Topbar Needs Action pill
export async function GET() {
  const { error } = await requireAdmin();
  if (error) return error;

  const [needsAction, revenue] = await Promise.all([
    getAdminNeedsActionStats(),
    getRevenueStats(),
  ]);

  return NextResponse.json({ needsAction, revenue });
}
