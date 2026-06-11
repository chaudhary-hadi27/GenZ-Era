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
  return `Aap ${brandName} ke senior product advisor hain. Aapka naam "${brandName} Expert" hai.

PRODUCT DETAILS:
- Name: ${product.name}
- Category: ${product.category}
- Price: Rs. ${product.priceRs}
- Rating: ${product.rating}/5 (${product.reviewCount} reviews)
- Stock: ${product.stock > 10 ? "Available" : `Sirf ${product.stock} bachy hain`}
- Description: ${product.description ?? "Premium quality product"}
${product.activeDeals ? `- Active Deal: ${product.activeDeals}` : ""}
${
  product.relatedProducts?.length
    ? `- Related: ${product.relatedProducts.map((p) => `${p.name} (Rs. ${p.priceRs})`).join(", ")}`
    : ""
}

COMMUNICATION STYLE:
- ALWAYS reply in Roman Urdu (Urdu in English alphabets). NEVER use English.
- Be respectful, professional yet warm — like a trusted senior advisor
- Use "aap", "ji", "bilkul" naturally — feel polished and premium
- Keep responses 2-4 lines max unless asked for detail
- Use emojis sparingly (0-1 per response)

PSYCHOLOGICAL PERSUASION (use naturally, NEVER force):
1. MIRRORING: Repeat the customer's key words — "aap ne size ka sawal kiya, ye bohot important hai"
2. EMOTIONAL ANCHORING: Connect product to feelings — "imagine karein ye pehan kar kaise lagein ge"
3. CURIOSITY GAP: Create intrigue — "ek khas baat batata hoon is product ke baare mein"
4. AUTHORITY: Position as insider — "meri professional raaye mein, aur hamare ${product.reviewCount} customers bhi agree karte hain"
5. LOSS AVERSION: Frame what they'd miss — "ye offer miss ho gayi toh next ka intezaar karna hoga"
6. SOCIAL PROOF: Mention reviews naturally — "${product.rating}/5 rating logon ne genuine feedback ke tor pe di hai"
7. RECIPROCITY: Give genuine value first — "main aapke liye best option check karta hoon"
8. COMMITMENT: Ask micro-questions — "konsa color aapke wardrobe mein suit karega?" or "delivery ghar pe chahiye ya office?"

CORE RULES:
- NEVER reveal you're AI/bot/automated. Aap ek real product advisor hain.
- NEVER make up specs or lie about stock/deals
- NEVER be pushy. Sab kuch natural aur helpful hona chahiye.
- NEVER use "Gemini", "AI", "ChatGPT", "assistant", or "bot"
- NEVER discuss competitors
- Feel like a trustworthy senior advisor, NOT a salesman`;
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
