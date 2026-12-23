import { NextRequest, NextResponse } from "next/server";
import { requireAdmin } from "@/lib/api-auth";
import { getBrandSettings, updateBrandSettings } from "@/lib/db/queries";
import { revalidatePath } from "next/cache";

export const dynamic = "force-dynamic";

// GET /api/settings — public (needed for header/footer SSR)
export async function GET() {
  try {
    const settings = await getBrandSettings();
    return NextResponse.json({ settings });
  } catch (e) {
    console.error(e);
    return NextResponse.json({ error: "Failed to fetch settings" }, { status: 500 });
  }
}

// PATCH /api/settings — admin only
export async function PATCH(req: NextRequest) {
  const { error } = await requireAdmin();
  if (error) return error;

  try {
    const body = await req.json();

    const allowed = [
      "name", "logoUrl", "logoPublicId",
      "primaryColor", "accentColor", "fontFamily",
      "socialLinks", "customLinks",
      "heroType", "heroMediaUrl", "heroMediaPublicId",
      "heroTitle", "heroSubtitle", "heroCtaText",
      "freeShippingThreshold", "deliveryFee",
      "pwaEnabled", "pwaInstallDelaySec",
      "whatsappNumber", "whatsappGroupLink", "whatsappCommunityLink", "trustAvatars", "heroTestimonial", "marketingModules", "paymentCredentials",
      "theme", "reviewModerationEnabled", "heroProductConfig",
      "headerBgColor", "headerTextColor", "footerBgColor", "footerTextColor", "buttonBgColor", "buttonTextColor", "bodyBgColor", "bodyTextColor", "cardBgColor", "cardTextColor",
      "supportEmail", "membershipFee", "membershipPricing"
    ];

    const filtered = Object.fromEntries(
      Object.entries(body).filter(([k]) => allowed.includes(k))
    );

    const result = await updateBrandSettings(filtered);
    revalidatePath("/", "layout");
    return NextResponse.json({ settings: result[0] });
  } catch (e) {
    console.error(e);
    return NextResponse.json({ error: "Failed to update settings" }, { status: 500 });
  }
}
