import { NextRequest, NextResponse } from "next/server";
import { uploadProductImage } from "@/lib/cloudinary";
import { verifyPaymentReceiptImage } from "@/lib/receipt-verifier";
import { getClientIp, rateLimitResponse, uploadRateLimiter } from "@/lib/rate-limit";

const MAX_CUSTOMER_IMAGE_SIZE = 5 * 1024 * 1024; // 5 MB
const ALLOWED_IMAGE_TYPES = new Set(["image/jpeg", "image/jpg", "image/png", "image/webp"]);
const ALLOWED_PURPOSES = new Set(["receipt", "review"]);

export function hasValidImageMagicBytes(buf: Buffer): boolean {
  if (buf.length < 12) return false;
  // JPEG: FF D8 FF
  if (buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff) return true;
  // PNG: 89 50 4E 47 0D 0A 1A 0A
  if (
    buf[0] === 0x89 &&
    buf[1] === 0x50 &&
    buf[2] === 0x4e &&
    buf[3] === 0x47 &&
    buf[4] === 0x0d &&
    buf[5] === 0x0a &&
    buf[6] === 0x1a &&
    buf[7] === 0x0a
  ) {
    return true;
  }
  // WebP: RIFF....WEBP
  if (
    buf.subarray(0, 4).toString("ascii") === "RIFF" &&
    buf.subarray(8, 12).toString("ascii") === "WEBP"
  ) {
    return true;
  }
  return false;
}

// POST /api/upload/customer — safe image-only upload for receipts and review photos
export async function POST(req: NextRequest) {
  const limit = uploadRateLimiter.check(getClientIp(req.headers));
  if (!limit.allowed) {
    return rateLimitResponse(limit.retryAfterSec);
  }

  try {
    const formData = await req.formData();
    const file = formData.get("file") as File | null;
    const rawType = (formData.get("type") as string | null) ?? "receipt";

    if (!ALLOWED_PURPOSES.has(rawType)) {
      return NextResponse.json(
        { error: "Invalid upload type. Only receipt or review images are allowed." },
        { status: 400 }
      );
    }

    if (!file) {
      return NextResponse.json({ error: "No file provided" }, { status: 400 });
    }

    if (!ALLOWED_IMAGE_TYPES.has(file.type)) {
      return NextResponse.json(
        { error: "Invalid file type. Use JPEG, PNG, or WebP." },
        { status: 400 }
      );
    }

    if (file.size <= 0 || file.size > MAX_CUSTOMER_IMAGE_SIZE) {
      return NextResponse.json(
        { error: "File too large. Maximum 5 MB." },
        { status: 400 }
      );
    }

    const buffer = Buffer.from(await file.arrayBuffer());
    if (!hasValidImageMagicBytes(buffer)) {
      return NextResponse.json(
        { error: "File contents do not match a valid JPEG, PNG, or WebP image." },
        { status: 400 }
      );
    }

    if (rawType === "receipt") {
      const check = await verifyPaymentReceiptImage(buffer, file.type);
      if (!check.valid) {
        return NextResponse.json(
          {
            error:
              check.reason ||
              "Please upload a valid payment receipt or bank transfer screenshot.",
          },
          { status: 400 }
        );
      }
    }

    const folder = rawType === "review" ? "shopos/reviews" : "shopos/receipts";
    const result = await uploadProductImage(buffer, folder);
    return NextResponse.json({ url: result.url, publicId: result.publicId });
  } catch (e) {
    console.error("Customer upload error:", e);
    return NextResponse.json({ error: "Upload failed" }, { status: 500 });
  }
}
