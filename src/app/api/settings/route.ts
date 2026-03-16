import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { getBrandSettings, updateBrandSettings } from "@/lib/db/queries";

// GET /api/settings — public (needed for header/footer SSR)
export async function GET() {
  try {
    const settings = await getBrandSettings();
    // Strip private fields if needed (currently all fields are safe to expose)
    return NextResponse.json({ settings });
  } catch (e) {
    console.error(e);
    return NextResponse.json({ error: "Failed to fetch settings" }, { status: 500 });
  }
}

// PATCH /api/settings — admin only
export async function PATCH(req: NextRequest) {
  const session = await getServerSession(authOptions);
  // @ts-expect-error
  if (!session || session.user?.role !== "admin") {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const body = await req.json();

    // Only allow whitelisted fields to be updated
    const allowed = [
      "name", "logoUrl", "logoPublicId",
      "primaryColor", "accentColor",
      "socialLinks", "customLinks",
      "heroType", "heroMediaUrl", "heroMediaPublicId",
      "heroTitle", "heroSubtitle", "heroCtaText",
      "freeShippingThreshold",
      "pwaEnabled", "pwaInstallDelaySec",
    ];

    const filtered = Object.fromEntries(
      Object.entries(body).filter(([k]) => allowed.includes(k))
    );

    const result = await updateBrandSettings(filtered);
    return NextResponse.json({ settings: result[0] });
  } catch (e) {
    console.error(e);
    return NextResponse.json({ error: "Failed to update settings" }, { status: 500 });
  }
}
