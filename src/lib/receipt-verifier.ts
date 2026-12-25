import { createHash } from "node:crypto";

export interface ReceiptVerificationResult {
  valid: boolean;
  reason?: string;
  checkedByAi: boolean;
  cached?: boolean;
}

const MIN_RECEIPT_BYTES = 4096; // 4 KB — reject tiny icons/avatars locally at zero cost
const CACHE_TTL_MS = 24 * 60 * 60 * 1000;
const MAX_CACHE_ENTRIES = 500;

const receiptCache = new Map<string, { valid: boolean; reason?: string; expiresAt: number }>();

function getCached(hash: string) {
  const hit = receiptCache.get(hash);
  if (!hit) return null;
  if (Date.now() > hit.expiresAt) {
    receiptCache.delete(hash);
    return null;
  }
  return hit;
}

function setCached(hash: string, valid: boolean, reason?: string) {
  if (receiptCache.size >= MAX_CACHE_ENTRIES) {
    const firstKey = receiptCache.keys().next().value;
    if (firstKey) receiptCache.delete(firstKey);
  }
  receiptCache.set(hash, { valid, reason, expiresAt: Date.now() + CACHE_TTL_MS });
}

/**
 * Ultra-low-cost payment receipt verification before Cloudinary upload:
 * 1. Local size sanity check (< 4 KB rejected free)
 * 2. SHA-256 deduplication cache (repeat uploads cost 0 AI tokens)
 * 3. Gemini 2.5 Flash-Lite with MEDIA_RESOLUTION_LOW (~66 image tokens) & 45 max output tokens
 */
export async function verifyPaymentReceiptImage(
  buffer: Buffer,
  mimeType: string
): Promise<ReceiptVerificationResult> {
  if (buffer.length < MIN_RECEIPT_BYTES) {
    return {
      valid: false,
      reason: "Image is too small to be a readable payment receipt.",
      checkedByAi: false,
    };
  }

  const hash = createHash("sha256").update(buffer).digest("hex");
  const cached = getCached(hash);
  if (cached) {
    return { valid: cached.valid, reason: cached.reason, checkedByAi: true, cached: true };
  }

  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    return { valid: true, checkedByAi: false };
  }

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 5000);

  try {
    const base64 = buffer.toString("base64");
    const res = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash-lite:generateContent?key=${apiKey}`,
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        signal: controller.signal,
        body: JSON.stringify({
          contents: [
            {
              parts: [
                {
                  text: 'Payment receipt, bank slip, or mobile wallet transfer screenshot? JSON only: {"ok":true/false,"msg":"short reason"}',
                },
                {
                  inline_data: {
                    mime_type: mimeType === "image/jpg" ? "image/jpeg" : mimeType,
                    data: base64,
                  },
                },
              ],
            },
          ],
          generationConfig: {
            temperature: 0,
            maxOutputTokens: 45,
            mediaResolution: "MEDIA_RESOLUTION_LOW",
          },
        }),
      }
    );

    if (!res.ok) {
      return { valid: true, checkedByAi: false };
    }

    const json = (await res.json()) as {
      candidates?: Array<{
        content?: { parts?: Array<{ text?: string }> };
      }>;
    };

    const rawText = json.candidates?.[0]?.content?.parts?.[0]?.text ?? "";
    const match = rawText.match(/\{[\s\S]*\}/);
    if (!match) {
      return { valid: true, checkedByAi: false };
    }

    const parsed = JSON.parse(match[0]) as {
      ok?: boolean;
      isReceipt?: boolean;
      msg?: string;
      reason?: string;
    };

    const isValid = parsed.ok ?? parsed.isReceipt ?? true;
    const reason = isValid
      ? undefined
      : parsed.msg ||
        parsed.reason ||
        "This image does not look like a payment receipt or transfer screenshot.";

    setCached(hash, isValid, reason);
    return { valid: isValid, reason, checkedByAi: true };
  } catch {
    return { valid: true, checkedByAi: false };
  } finally {
    clearTimeout(timeout);
  }
}
