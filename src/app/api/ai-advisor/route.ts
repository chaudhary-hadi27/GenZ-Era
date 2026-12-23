import { NextRequest, NextResponse } from "next/server";
import { streamGeminiResponse, getGroqResponse } from "@/lib/ai";
import { getProductBySlug, getRelatedProducts, getActiveDeals, getDealForProduct, getBrandSettings } from "@/lib/db/queries";
import { formatPrice } from "@/lib/utils";
import { z } from "zod";
import { aiRateLimiter, getClientIp, rateLimitResponse } from "@/lib/rate-limit";

const MessageSchema = z.object({
  role: z.enum(["user", "model"]),
  content: z.string().max(1000),
});

const RequestSchema = z.object({
  productSlug: z.string(),
  messages: z.array(MessageSchema).max(20), // cap history to save tokens
});

export async function POST(req: NextRequest) {
  const limit = aiRateLimiter.check(getClientIp(req.headers));
  if (!limit.allowed) {
    return rateLimitResponse(limit.retryAfterSec);
  }

  try {
    const body = await req.json();
    const { productSlug, messages } = RequestSchema.parse(body);

    // Fetch product context
    const product = await getProductBySlug(productSlug);
    if (!product) {
      return NextResponse.json({ error: "Product not found" }, { status: 404 });
    }

    const [related, deals, brand] = await Promise.all([
      getRelatedProducts(product.id),
      getActiveDeals(),
      getBrandSettings(),
    ]);

    const deal = await getDealForProduct(
      product.id,
      product.categoryId
    );

    const productContext = {
      name: product.name,
      description: product.description ?? "",
      priceRs: formatPrice(product.priceInPaisa).replace("Rs. ", ""),
      category: "Product",
      rating: Number(product.averageRating ?? 0),
      reviewCount: product.reviewCount,
      stock: product.stock,
      relatedProducts: related.slice(0, 3).map((r) => ({
        name: r.name,
        priceRs: formatPrice(r.priceInPaisa).replace("Rs. ", ""),
      })),
      activeDeals: deal
        ? deal.type === "percentage"
          ? `${deal.value}% OFF`
          : deal.type === "fixed"
          ? `Rs. ${deal.value / 100} OFF`
          : "Special Deal Active"
        : undefined,
    };

    // Try Gemini streaming first, fall back to Groq
    try {
      const stream = await streamGeminiResponse(messages, productContext, brand.name);

      // Return as Server-Sent Events stream
      const encoder = new TextEncoder();
      const readable = new ReadableStream({
        async start(controller) {
          const reader = stream.getReader();
          try {
            while (true) {
              const { done, value } = await reader.read();
              if (done) break;
              controller.enqueue(encoder.encode(`data: ${JSON.stringify({ text: value })}\n\n`));
            }
          } finally {
            controller.enqueue(encoder.encode("data: [DONE]\n\n"));
            controller.close();
          }
        },
      });

      return new Response(readable, {
        headers: {
          "Content-Type": "text/event-stream",
          "Cache-Control": "no-cache",
          Connection: "keep-alive",
        },
      });
    } catch (geminiError) {
      // Gemini failed, using Groq fallback

      // Groq fallback — non-streaming
      const text = await getGroqResponse(messages, productContext, brand.name);
      return NextResponse.json({ text });
    }
  } catch (e) {
    if (e instanceof z.ZodError) {
      return NextResponse.json({ error: (e as z.ZodError<any>).issues }, { status: 400 });
    }
    // API not configured or failed gracefully
    return NextResponse.json(
      { text: "Salam! Main abhi desk par nahi hoon. Agar apko urgent help chahiye toh WhatsApp par message karein, ya thori der baad try karein! ☕" }
    );
  }
}
