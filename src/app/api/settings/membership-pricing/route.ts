import { NextRequest, NextResponse } from "next/server";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { requireAdmin } from "@/lib/api-auth";
import { getBrandSettings, updateBrandSettings } from "@/lib/db/queries";
import { resolveMembershipPricing } from "@/lib/membership";

const PricingTierSchema = z.object({
  months: z.number().int().min(1).max(60),
  label: z.string().trim().min(1).max(40),
  price: z.number().int().positive(),
  badge: z.string().trim().max(30).optional().default(""),
});

const PricingPayloadSchema = z.object({
  pricing: z.array(PricingTierSchema).min(1).max(10),
});

// GET /api/settings/membership-pricing — admin only
export async function GET() {
  const { error } = await requireAdmin();
  if (error) return error;

  const settings = await getBrandSettings();
  return NextResponse.json({
    pricing: resolveMembershipPricing(settings.membershipPricing, settings.membershipFee),
  });
}

// PUT /api/settings/membership-pricing — admin only
export async function PUT(req: NextRequest) {
  const { error } = await requireAdmin();
  if (error) return error;

  try {
    const body = await req.json();
    const { pricing } = PricingPayloadSchema.parse(body);

    const oneMonth = pricing.find((t) => t.months === 1) ?? pricing[0];
    await updateBrandSettings({
      membershipPricing: pricing,
      membershipFee: oneMonth.price,
    });

    revalidatePath("/", "layout");
    revalidatePath("/membership");
    revalidatePath("/account/pro");
    revalidatePath("/admin/users");

    return NextResponse.json({ pricing });
  } catch (e) {
    if (e instanceof z.ZodError) {
      return NextResponse.json({ error: e.issues[0]?.message || "Invalid pricing" }, { status: 400 });
    }
    console.error("Update membership pricing error:", e);
    return NextResponse.json({ error: "Failed to save membership pricing" }, { status: 500 });
  }
}

export const POST = PUT;
