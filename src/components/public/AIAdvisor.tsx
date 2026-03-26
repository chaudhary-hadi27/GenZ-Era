"use client";

import { useState, useRef, useEffect } from "react";
import type { AIMessage } from "@/lib/ai";

interface Props {
  productSlug: string;
  brandName?: string;
  logoUrl?: string | null;
}

export function AIAdvisor({ productSlug, brandName = "Expert", logoUrl }: Props) {
  const [open, setOpen] = useState(false);
  const [messages, setMessages] = useState<AIMessage[]>([
    {
      role: "model",
      content:
        `Hi! 👋 I'm your ${brandName} product expert. Ask me anything — sizing, quality, comparisons, or whether it's right for your needs.`,
    },
  ]);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (open) {
      setTimeout(() => {
        messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
        inputRef.current?.focus();
      }, 100);
    }
  }, [open, messages]);

  async function send() {
    const text = input.trim();
    if (!text || loading) return;

    const userMsg: AIMessage = { role: "user", content: text };
    setMessages((prev) => [...prev, userMsg]);
    setInput("");
    setLoading(true);

    try {
      const res = await fetch("/api/ai-advisor", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          productSlug,
          messages: [...messages, userMsg],
        }),
      });

      const contentType = res.headers.get("content-type") ?? "";

      if (contentType.includes("text/event-stream")) {
        // Streaming response from Gemini
        const botMsg: AIMessage = { role: "model", content: "" };
        setMessages((prev) => [...prev, botMsg]);

        const reader = res.body!.getReader();
        const decoder = new TextDecoder();
        let accumulated = "";

        while (true) {
          const { done, value } = await reader.read();
          if (done) break;
          const chunk = decoder.decode(value);
          const lines = chunk.split("\n").filter((l) => l.startsWith("data: "));
          for (const line of lines) {
            const data = line.slice(6);
            if (data === "[DONE]") break;
            try {
              const parsed = JSON.parse(data);
              accumulated += parsed.text ?? "";
              setMessages((prev) => {
                const updated = [...prev];
                updated[updated.length - 1] = {
                  role: "model",
                  content: accumulated,
                };
                return updated;
              });
            } catch {
              // partial chunk
            }
          }
        }
      } else {
        // Groq fallback — full JSON response
        const data = await res.json();
        setMessages((prev) => [
          ...prev,
          { role: "model", content: data.text ?? "Sorry, I couldn't respond right now." },
        ]);
      }
    } catch {
      setMessages((prev) => [
        ...prev,
        {
          role: "model",
          content: "I'm having trouble right now. Please try again in a moment.",
        },
      ]);
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="border border-border rounded-2xl overflow-hidden">
      {/* Toggle header */}
      <button
        onClick={() => setOpen((o) => !o)}
        className="w-full flex items-center gap-3 px-4 py-3.5 bg-brand hover:bg-brand/90 transition-colors text-left"
      >
        <div className="w-9 h-9 bg-accent rounded-full flex items-center justify-center text-lg shrink-0 overflow-hidden">
          {logoUrl ? (
            <img src={logoUrl} alt={brandName} className="w-full h-full object-cover" />
          ) : (
            <span className="text-white font-bold text-sm">{brandName.charAt(0)}</span>
          )}
        </div>
        <div className="flex-1">
          <div className="text-sm font-bold text-white">Ask {brandName} Expert</div>
          <div className="text-xs text-white/50">
            Is this the right product for you?
          </div>
        </div>
        <span className="text-white/50 text-sm">{open ? "▲" : "▼"}</span>
      </button>

      {/* Chat window */}
      {open && (
        <div className="animate-slide-up">
          {/* Messages */}
          <div className="h-52 overflow-y-auto p-4 space-y-3 bg-surface">
            {messages.map((msg, i) => (
              <div
                key={i}
                className={`flex ${msg.role === "user" ? "justify-end" : "justify-start"}`}
              >
                <div
                  className={`max-w-[85%] px-4 py-2.5 text-sm leading-relaxed ${
                    msg.role === "user"
                      ? "bg-accent text-white rounded-2xl rounded-br-sm"
                      : "bg-white border border-border text-text rounded-2xl rounded-bl-sm"
                  }`}
                >
                  {msg.content || (
                    <span className="flex gap-1">
                      <span className="animate-bounce [animation-delay:0ms]">•</span>
                      <span className="animate-bounce [animation-delay:150ms]">•</span>
                      <span className="animate-bounce [animation-delay:300ms]">•</span>
                    </span>
                  )}
                </div>
              </div>
            ))}
            <div ref={messagesEndRef} />
          </div>

          {/* Input */}
          <div className="flex gap-2 p-3 border-t border-border bg-white">
            <input
              ref={inputRef}
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={(e) => e.key === "Enter" && send()}
              placeholder="Ask me anything about this product…"
              className="flex-1 text-sm border border-border rounded-xl px-3 py-2 outline-none focus:border-accent"
              disabled={loading}
            />
            <button
              onClick={send}
              disabled={loading || !input.trim()}
              className="w-10 h-9 bg-accent text-white rounded-xl flex items-center justify-center text-sm font-bold disabled:opacity-40 transition-opacity hover:bg-accent/90"
            >
              →
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
