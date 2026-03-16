/**
 * AI Advisor — Gemini 1.5 Flash (primary) + Groq LLaMA 3 (fallback)
 * Streaming responses for instant feel.
 * Session-scoped memory — conversation history passed per request.
 */

export type AIMessage = { role: "user" | "model"; content: string };

export type ProductContext = {
  name: string;
  description: string;
  priceRs: string;
  category: string;
  rating: number;
  reviewCount: number;
  stock: number;
  relatedProducts?: Array<{ name: string; priceRs: string }>;
  activeDeals?: string;
};

function buildSystemPrompt(product: ProductContext, brandName: string): string {
  return `You are a knowledgeable, friendly shopping advisor for ${brandName}.

PRODUCT YOU ARE ADVISING ON:
- Name: ${product.name}
- Category: ${product.category}
- Price: Rs. ${product.priceRs}
- Rating: ${product.rating}/5 (${product.reviewCount} reviews)
- Stock: ${product.stock > 10 ? "In stock" : `Only ${product.stock} left`}
- Description: ${product.description ?? "Premium quality product"}
${product.activeDeals ? `- Current Deal: ${product.activeDeals}` : ""}
${
  product.relatedProducts?.length
    ? `- You can also recommend: ${product.relatedProducts.map((p) => `${p.name} (Rs. ${p.priceRs})`).join(", ")}`
    : ""
}

YOUR PERSONALITY:
- Be helpful, warm, and confident — like a trusted friend who knows the product
- Give specific, practical advice (not generic sales talk)
- If the user seems uncertain, address their hesitation directly
- Naturally mention related products when relevant — don't force it
- Use Pakistani context (Rs., Pakistani lifestyle examples)
- Keep responses concise — max 3 sentences unless asked for detail

NEVER:
- Make up specs not provided above
- Be pushy or repeat "Buy now" constantly
- Reveal that you are an AI advisor for a store (you are just a helpful expert)
- Discuss competitors or compare with other stores`;
}

/** Stream AI response using Gemini 1.5 Flash */
export async function streamGeminiResponse(
  messages: AIMessage[],
  product: ProductContext,
  brandName: string
): Promise<ReadableStream<string>> {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) throw new Error("GEMINI_API_KEY not set");

  const systemPrompt = buildSystemPrompt(product, brandName);

  // Gemini uses "contents" format — prepend system as first user message
  const contents = [
    { role: "user", parts: [{ text: systemPrompt }] },
    { role: "model", parts: [{ text: "Understood! I'm ready to help customers with this product." }] },
    ...messages.map((m) => ({
      role: m.role,
      parts: [{ text: m.content }],
    })),
  ];

  const res = await fetch(
    `https://generativelanguage.googleapis.com/v1beta/models/gemini-1.5-flash:streamGenerateContent?key=${apiKey}&alt=sse`,
    {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ contents }),
    }
  );

  if (!res.ok) throw new Error(`Gemini error: ${res.status}`);
  if (!res.body) throw new Error("No response body");

  const reader = res.body.getReader();
  const decoder = new TextDecoder();

  return new ReadableStream({
    async pull(controller) {
      const { done, value } = await reader.read();
      if (done) {
        controller.close();
        return;
      }
      const chunk = decoder.decode(value);
      const lines = chunk.split("\n").filter((l) => l.startsWith("data: "));
      for (const line of lines) {
        try {
          const data = JSON.parse(line.slice(6));
          const text = data?.candidates?.[0]?.content?.parts?.[0]?.text;
          if (text) controller.enqueue(text);
        } catch {
          // Ignore parse errors on partial chunks
        }
      }
    },
  });
}

/** Groq fallback — non-streaming for simplicity */
export async function getGroqResponse(
  messages: AIMessage[],
  product: ProductContext,
  brandName: string
): Promise<string> {
  const apiKey = process.env.GROQ_API_KEY;
  if (!apiKey) throw new Error("GROQ_API_KEY not set");

  const systemPrompt = buildSystemPrompt(product, brandName);

  const res = await fetch("https://api.groq.com/openai/v1/chat/completions", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${apiKey}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      model: "llama-3.3-70b-versatile",
      messages: [
        { role: "system", content: systemPrompt },
        ...messages.map((m) => ({
          role: m.role === "model" ? "assistant" : "user",
          content: m.content,
        })),
      ],
      max_tokens: 256,
      temperature: 0.7,
    }),
  });

  if (!res.ok) throw new Error(`Groq error: ${res.status}`);
  const data = await res.json();
  return data.choices?.[0]?.message?.content ?? "I'm having trouble responding right now. Please try again.";
}
