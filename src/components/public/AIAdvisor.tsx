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
        `Assalam o Alaikum! 👋 Main ${brandName} ka product expert hoon. Sizing, quality, delivery — kuch bhi poochein!`,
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
        const data = await res.json();
        setMessages((prev) => [
          ...prev,
          { role: "model", content: data.text ?? "Maaf kijiye, abhi kuch masla aa raha hai. Thori der mein dubara try karein!" },
        ]);
      }
    } catch {
      setMessages((prev) => [
        ...prev,
        {
          role: "model",
          content: "Maaf kijiye, connection mein masla aa gaya. Thori der baad dubara try karein ya WhatsApp par message karein!",
        },
      ]);
    } finally {
      setLoading(false);
    }
  }

  return (
    <>
      {/* Compact inline trigger */}
      {!open && (
        <button
          onClick={() => setOpen(true)}
          className="w-full mt-6 flex items-center gap-3 px-4 py-3.5 bg-gradient-to-r from-brand to-brand/90 rounded-2xl border border-white/5 shadow-lg hover:shadow-xl hover:-translate-y-0.5 transition-all duration-300 group"
        >
          <div className="relative shrink-0">
            <div className="w-10 h-10 bg-accent rounded-full flex items-center justify-center text-sm overflow-hidden border border-white/10">
              {logoUrl ? (
                <img src={logoUrl} alt={brandName} className="w-full h-full object-cover" />
              ) : (
                <span className="text-white font-bold">{brandName.charAt(0)}</span>
              )}
            </div>
            <div className="absolute -bottom-0.5 -right-0.5 w-3 h-3 bg-emerald-400 rounded-full border-2 border-brand" />
          </div>
          <div className="flex-1 text-left">
            <div className="text-sm font-bold text-white">{brandName} Expert</div>
            <div className="text-[11px] text-white/60 font-medium">Ask about sizing, quality, delivery</div>
          </div>
          <span className="text-white/40 text-xs font-bold bg-white/10 px-3 py-1.5 rounded-full group-hover:bg-white/20 transition-colors">
            Chat →
          </span>
        </button>
      )}

      {/* Chat panel */}
      {open && (
        <>
          <div 
            className="fixed inset-0 bg-black/50 backdrop-blur-sm z-[90] transition-opacity duration-300" 
            onClick={() => setOpen(false)} 
          />
          <div className="fixed inset-x-0 bottom-0 z-[100] flex flex-col h-[80vh] sm:h-auto sm:max-h-[520px] sm:max-w-sm sm:mx-auto sm:bottom-4 sm:inset-x-4 transition-transform duration-300">
            <div className="bg-surface rounded-t-2xl sm:rounded-2xl border border-border shadow-2xl flex flex-col h-full overflow-hidden">
              
              {/* Compact header */}
              <div className="flex items-center gap-3 px-4 py-3 bg-brand shrink-0">
                <div className="relative">
                  <div className="w-9 h-9 bg-accent rounded-full flex items-center justify-center text-sm overflow-hidden border border-white/10">
                    {logoUrl ? (
                      <img src={logoUrl} alt={brandName} className="w-full h-full object-cover" />
                    ) : (
                      <span className="text-white font-bold text-xs">{brandName.charAt(0)}</span>
                    )}
                  </div>
                  <div className="absolute -bottom-0.5 -right-0.5 w-2.5 h-2.5 bg-emerald-400 rounded-full border-2 border-brand" />
                </div>
                <div className="flex-1">
                  <div className="text-sm font-bold text-white">{brandName} Expert</div>
                  <div className="text-[10px] text-white/60 font-medium flex items-center gap-1">
                    <span className="w-1 h-1 bg-emerald-400 rounded-full" />
                    Online now
                  </div>
                </div>
                <button 
                  onClick={() => setOpen(false)} 
                  className="w-7 h-7 flex items-center justify-center rounded-full bg-white/10 text-white/70 hover:bg-white/20 hover:text-white transition-colors text-xs"
                >
                  ✕
                </button>
              </div>

              {/* Messages */}
              <div className="flex-1 overflow-y-auto px-4 py-3 space-y-3 bg-surface">
                {messages.map((msg, i) => (
                  <div
                    key={i}
                    className={`flex ${msg.role === "user" ? "justify-end" : "justify-start"} animate-in fade-in slide-in-from-bottom-1 duration-200`}
                  >
                    <div
                      className={`max-w-[80%] px-3.5 py-2.5 text-[13px] leading-relaxed ${
                        msg.role === "user"
                          ? "bg-accent text-white rounded-2xl rounded-br-md shadow-sm"
                          : "bg-card-bg border border-border/50 text-text rounded-2xl rounded-bl-md shadow-sm"
                      }`}
                    >
                      {msg.content || (
                        <span className="flex gap-1 py-0.5">
                          <span className="animate-bounce [animation-delay:0ms] w-1.5 h-1.5 bg-current rounded-full opacity-60" />
                          <span className="animate-bounce [animation-delay:150ms] w-1.5 h-1.5 bg-current rounded-full opacity-60" />
                          <span className="animate-bounce [animation-delay:300ms] w-1.5 h-1.5 bg-current rounded-full opacity-60" />
                        </span>
                      )}
                    </div>
                  </div>
                ))}
                <div ref={messagesEndRef} />
              </div>

              {/* Input */}
              <div className="shrink-0 px-3 py-2.5 border-t border-border bg-surface pb-safe">
                <div className="flex gap-2">
                  <input
                    ref={inputRef}
                    type="text"
                    value={input}
                    onChange={(e) => setInput(e.target.value)}
                    onKeyDown={(e) => e.key === "Enter" && send()}
                    placeholder="Type your question…"
                    className="flex-1 text-[13px] border border-border bg-card-bg rounded-xl px-3.5 py-2.5 outline-none focus:border-accent transition-colors"
                    disabled={loading}
                  />
                  <button
                    onClick={send}
                    disabled={loading || !input.trim()}
                    className="w-10 h-10 bg-accent text-white rounded-xl flex items-center justify-center text-sm shrink-0 disabled:opacity-30 hover:bg-accent/90 transition-all active:scale-95"
                  >
                    ↑
                  </button>
                </div>
              </div>
            </div>
          </div>
        </>
      )}
    </>
  );
}
