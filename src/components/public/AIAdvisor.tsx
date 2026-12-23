"use client";

import { useState, useRef, useEffect, useCallback, useMemo, useSyncExternalStore } from "react";
import { createPortal } from "react-dom";
import {
  Bot,
  Check,
  Copy,
  Maximize2,
  MessageCircle,
  Minimize2,
  RotateCcw,
  SendHorizontal,
  Sparkles,
  X,
} from "lucide-react";
import type { AIMessage } from "@/lib/ai";

interface Props {
  productSlug: string;
  brandName?: string;
  logoUrl?: string | null;
  whatsappNumber?: string | null;
}

const QUICK_REPLIES = [
  "Size & fit?",
  "Delivery time?",
  "Cash on Delivery?",
  "Any active discount?",
];

/**
 * Lightweight inline markdown formatter for AI chat bubbles (bold, bullets, line breaks).
 */
function renderMessageContent(text: string) {
  const lines = text.split("\n");
  return lines.map((line, lineIdx) => {
    const trimmed = line.trim();
    const isBullet = trimmed.startsWith("- ") || trimmed.startsWith("* ");
    const content = isBullet ? trimmed.slice(2) : line;

    const parts = content.split(/(\*\*[^*]+\*\*)/g).map((part, partIdx) => {
      if (part.startsWith("**") && part.endsWith("**")) {
        return (
          <strong key={partIdx} className="font-semibold">
            {part.slice(2, -2)}
          </strong>
        );
      }
      return <span key={partIdx}>{part}</span>;
    });

    if (isBullet) {
      return (
        <div key={lineIdx} className="flex items-start gap-1.5 pl-1 my-0.5">
          <span className="mt-1.5 w-1 h-1 rounded-full bg-current opacity-60 shrink-0" />
          <span>{parts}</span>
        </div>
      );
    }

    return (
      <p key={lineIdx} className={lineIdx > 0 && line === "" ? "h-2" : "leading-relaxed"}>
        {parts}
      </p>
    );
  });
}

const EMPTY_SUBSCRIBE = () => () => {};

export function AIAdvisor({
  productSlug,
  brandName = "Store",
  logoUrl,
  whatsappNumber,
}: Props) {
  const initialGreeting = useMemo<AIMessage>(
    () => ({
      role: "model",
      content: `Assalam o Alaikum! Main **${brandName}** ka AI product assistant hoon. Sizing, quality, delivery ya payment ke baare mein kuch bhi poochein.`,
    }),
    [brandName]
  );

  const storageKey = `ai_advisor_${productSlug}`;
  const mounted = useSyncExternalStore(EMPTY_SUBSCRIBE, () => true, () => false);
  const [open, setOpen] = useState(false);
  const [expanded, setExpanded] = useState(false);
  const [messages, setMessages] = useState<AIMessage[]>(() => {
    if (typeof window !== "undefined") {
      try {
        const saved = sessionStorage.getItem(`ai_advisor_${productSlug}`);
        if (saved) {
          const parsed = JSON.parse(saved) as AIMessage[];
          if (Array.isArray(parsed) && parsed.length > 0) return parsed;
        }
      } catch {
        // ignore storage errors
      }
    }
    return [
      {
        role: "model",
        content: `Assalam o Alaikum! Main **${brandName}** ka AI product assistant hoon. Sizing, quality, delivery ya payment ke baare mein kuch bhi poochein.`,
      },
    ];
  });
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const [copiedIdx, setCopiedIdx] = useState<number | null>(null);
  const [viewportStyle, setViewportStyle] = useState<{ height: string; top: string } | null>(null);

  const messagesEndRef = useRef<HTMLDivElement>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  // Persist messages per product
  useEffect(() => {
    if (!mounted) return;
    try {
      sessionStorage.setItem(storageKey, JSON.stringify(messages.slice(-20)));
    } catch {
      // ignore storage errors
    }
  }, [messages, mounted, storageKey]);

  // Lock body scroll on mobile + adapt to software keyboard via visualViewport
  useEffect(() => {
    if (!open) return;

    const isMobile = window.innerWidth < 640;
    const prevOverflow = document.body.style.overflow;
    if (isMobile) {
      document.body.style.overflow = "hidden";
    }

    const updateViewport = () => {
      if (window.innerWidth >= 640) {
        setViewportStyle(null);
        return;
      }
      const vv = window.visualViewport;
      if (vv) {
        setViewportStyle({
          height: `${vv.height}px`,
          top: `${vv.offsetTop}px`,
        });
      }
    };

    updateViewport();
    const vv = window.visualViewport;
    vv?.addEventListener("resize", updateViewport);
    vv?.addEventListener("scroll", updateViewport);
    window.addEventListener("resize", updateViewport);

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setOpen(false);
        setViewportStyle(null);
      }
    };
    window.addEventListener("keydown", onKeyDown);

    return () => {
      document.body.style.overflow = prevOverflow;
      vv?.removeEventListener("resize", updateViewport);
      vv?.removeEventListener("scroll", updateViewport);
      window.removeEventListener("resize", updateViewport);
      window.removeEventListener("keydown", onKeyDown);
    };
  }, [open]);

  // Scroll to bottom when messages change or panel opens
  useEffect(() => {
    if (!open) return;
    const timer = setTimeout(() => {
      messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
    }, 60);
    return () => clearTimeout(timer);
  }, [open, messages]);

  // Focus input on desktop open
  useEffect(() => {
    if (open && window.innerWidth >= 640) {
      setTimeout(() => textareaRef.current?.focus(), 80);
    }
  }, [open]);

  const resetChat = useCallback(() => {
    setMessages([initialGreeting]);
    try {
      sessionStorage.removeItem(storageKey);
    } catch {
      // ignore
    }
  }, [storageKey, initialGreeting]);

  async function sendMessage(overrideText?: string) {
    const text = (overrideText ?? input).trim();
    if (!text || loading) return;

    const userMsg: AIMessage = { role: "user", content: text };
    const nextHistory = [...messages, userMsg];
    setMessages(nextHistory);
    if (!overrideText) setInput("");
    if (textareaRef.current) {
      textareaRef.current.style.height = "auto";
    }
    setLoading(true);

    try {
      const res = await fetch("/api/ai-advisor", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          productSlug,
          messages: nextHistory,
        }),
      });

      const contentType = res.headers.get("content-type") ?? "";

      if (contentType.includes("text/event-stream") && res.body) {
        setMessages((prev) => [...prev, { role: "model", content: "" }]);
        const reader = res.body.getReader();
        const decoder = new TextDecoder();
        let accumulated = "";

        while (true) {
          const { done, value } = await reader.read();
          if (done) break;
          const chunk = decoder.decode(value, { stream: true });
          const lines = chunk.split("\n").filter((l) => l.startsWith("data: "));
          for (const line of lines) {
            const data = line.slice(6);
            if (data === "[DONE]") break;
            try {
              const parsed = JSON.parse(data);
              const delta = String(parsed.text ?? "");
              accumulated += delta;
              const snapshot = accumulated;
              setMessages((prev) => {
                const updated = [...prev];
                updated[updated.length - 1] = { role: "model", content: snapshot };
                return updated;
              });
            } catch {
              // ignore partial SSE chunk
            }
          }
        }
      } else {
        const data = await res.json();
        setMessages((prev) => [
          ...prev,
          {
            role: "model",
            content:
              data.text ??
              "Maaf kijiye, abhi kuch masla aa raha hai. Thori der mein dubara try karein!",
          },
        ]);
      }
    } catch {
      setMessages((prev) => [
        ...prev,
        {
          role: "model",
          content:
            "Connection mein masla aa gaya. Thori der baad dubara try karein ya WhatsApp par pooch lein.",
        },
      ]);
    } finally {
      setLoading(false);
    }
  }

  function handleCopy(idx: number, content: string) {
    navigator.clipboard.writeText(content).then(() => {
      setCopiedIdx(idx);
      setTimeout(() => setCopiedIdx(null), 1500);
    }).catch(() => {});
  }

  const cleanWa = whatsappNumber?.replace(/[^0-9]/g, "");
  const waHref = cleanWa
    ? `https://wa.me/${cleanWa}?text=${encodeURIComponent(`Assalam o Alaikum! Mujhe ${productSlug} ke baare mein maloomat chahiye.`)}`
    : null;

  const chatModal = open && mounted ? createPortal(
    <div className="fixed inset-0 z-[120] pointer-events-none">
      {/* Subtle backdrop on desktop; full overlay on mobile */}
      <div
        className="fixed inset-0 bg-black/40 backdrop-blur-[2px] sm:bg-black/15 sm:backdrop-blur-none pointer-events-auto"
        onClick={() => setOpen(false)}
        aria-hidden="true"
      />

      {/* Chat Panel: Fullscreen sheet on mobile (100dvh + visualViewport), bottom-right popover on desktop */}
      <div
        role="dialog"
        aria-label={`${brandName} AI Assistant`}
        style={
          viewportStyle
            ? { height: viewportStyle.height, top: viewportStyle.top, bottom: "auto" }
            : undefined
        }
        className={`pointer-events-auto fixed inset-x-0 top-0 bottom-0 h-[100dvh] sm:inset-auto sm:bottom-5 sm:right-5 flex flex-col bg-surface sm:rounded-2xl border-0 sm:border sm:border-border shadow-2xl overflow-hidden transition-[width,height] duration-200 ${
          expanded
            ? "sm:w-[520px] sm:h-[min(740px,calc(100dvh-40px))]"
            : "sm:w-[400px] sm:h-[min(620px,calc(100dvh-40px))]"
        }`}
      >
        {/* Header */}
        <div className="shrink-0 flex items-center justify-between gap-2 px-4 py-3 bg-brand text-white border-b border-white/10">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="relative shrink-0">
              <div className="w-9 h-9 bg-accent rounded-full flex items-center justify-center overflow-hidden border border-white/15">
                {logoUrl ? (
                  <img src={logoUrl} alt={brandName} className="w-full h-full object-cover" />
                ) : (
                  <Bot className="w-5 h-5 text-white" />
                )}
              </div>
              <span className="absolute -bottom-0.5 -right-0.5 w-2.5 h-2.5 bg-emerald-400 rounded-full border-2 border-brand" />
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-1.5">
                <span className="text-sm font-bold truncate">{brandName} AI</span>
                <span className="inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded-full bg-white/15 text-[10px] font-semibold">
                  <Sparkles className="w-2.5 h-2.5" />
                  Beta
                </span>
              </div>
              <div className="text-[11px] text-white/70 flex items-center gap-1">
                <span className="w-1.5 h-1.5 bg-emerald-400 rounded-full" />
                Instant product support
              </div>
            </div>
          </div>

          <div className="flex items-center gap-1 shrink-0">
            {waHref && (
              <a
                href={waHref}
                target="_blank"
                rel="noopener noreferrer"
                title="Talk to a human on WhatsApp"
                className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-emerald-500/20 hover:bg-emerald-500/30 text-emerald-200 text-[11px] font-semibold transition-colors"
              >
                <MessageCircle className="w-3.5 h-3.5" />
                <span className="hidden xs:inline">Human</span>
              </a>
            )}
            <button
              type="button"
              onClick={resetChat}
              title="New conversation"
              aria-label="Reset conversation"
              className="w-8 h-8 flex items-center justify-center rounded-lg bg-white/10 hover:bg-white/20 text-white/80 hover:text-white transition-colors"
            >
              <RotateCcw className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              onClick={() => setExpanded((prev) => !prev)}
              title={expanded ? "Compact size" : "Expand chat"}
              aria-label={expanded ? "Compact chat" : "Expand chat"}
              className="hidden sm:flex w-8 h-8 items-center justify-center rounded-lg bg-white/10 hover:bg-white/20 text-white/80 hover:text-white transition-colors"
            >
              {expanded ? <Minimize2 className="w-3.5 h-3.5" /> : <Maximize2 className="w-3.5 h-3.5" />}
            </button>
            <button
              type="button"
              onClick={() => setOpen(false)}
              title="Close chat"
              aria-label="Close chat"
              className="w-8 h-8 flex items-center justify-center rounded-lg bg-white/10 hover:bg-white/20 text-white/80 hover:text-white transition-colors"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Messages Area (min-h-0 ensures proper flex shrinking on mobile keyboards) */}
        <div className="flex-1 min-h-0 overflow-y-auto overscroll-contain px-4 py-4 space-y-3 bg-surface">
          {messages.map((msg, i) => {
            const isUser = msg.role === "user";
            return (
              <div
                key={i}
                className={`flex items-end gap-2 ${isUser ? "justify-end" : "justify-start"}`}
              >
                {!isUser && (
                  <div className="w-6 h-6 rounded-full bg-brand/10 text-brand flex items-center justify-center shrink-0 mb-0.5">
                    <Bot className="w-3.5 h-3.5" />
                  </div>
                )}
                <div
                  className={`group relative max-w-[82%] px-3.5 py-2.5 text-[13px] ${
                    isUser
                      ? "bg-accent text-white rounded-2xl rounded-br-sm shadow-sm"
                      : "bg-card-bg border border-border text-text rounded-2xl rounded-bl-sm shadow-sm"
                  }`}
                >
                  {msg.content ? (
                    <div className="space-y-1 break-words">
                      {renderMessageContent(msg.content)}
                    </div>
                  ) : (
                    <span className="flex items-center gap-1 py-1">
                      <span className="animate-bounce [animation-delay:0ms] w-1.5 h-1.5 bg-current rounded-full opacity-60" />
                      <span className="animate-bounce [animation-delay:150ms] w-1.5 h-1.5 bg-current rounded-full opacity-60" />
                      <span className="animate-bounce [animation-delay:300ms] w-1.5 h-1.5 bg-current rounded-full opacity-60" />
                    </span>
                  )}

                  {!isUser && msg.content && i > 0 && (
                    <button
                      type="button"
                      onClick={() => handleCopy(i, msg.content)}
                      aria-label="Copy response"
                      className="mt-1.5 inline-flex items-center gap-1 text-[10px] text-muted hover:text-text transition-colors"
                    >
                      {copiedIdx === i ? (
                        <>
                          <Check className="w-3 h-3 text-success" />
                          Copied
                        </>
                      ) : (
                        <>
                          <Copy className="w-3 h-3" />
                          Copy
                        </>
                      )}
                    </button>
                  )}
                </div>
              </div>
            );
          })}
          <div ref={messagesEndRef} />
        </div>

        {/* Quick Reply Chips + Composer */}
        <div className="shrink-0 border-t border-border bg-surface px-3 pt-2.5 pb-[max(0.75rem,env(safe-area-inset-bottom))]">
          {messages.length <= 2 && !loading && (
            <div className="flex items-center gap-1.5 overflow-x-auto pb-2.5 no-scrollbar">
              {QUICK_REPLIES.map((chip) => (
                <button
                  key={chip}
                  type="button"
                  onClick={() => sendMessage(chip)}
                  className="shrink-0 text-[11px] font-medium px-2.5 py-1 rounded-full border border-border bg-card-bg hover:border-accent hover:text-accent text-text transition-colors"
                >
                  {chip}
                </button>
              ))}
            </div>
          )}

          <div className="flex items-end gap-2 bg-card-bg border border-border focus-within:border-accent rounded-xl px-3 py-2 transition-colors">
            <textarea
              ref={textareaRef}
              rows={1}
              value={input}
              onChange={(e) => {
                setInput(e.target.value);
                e.target.style.height = "auto";
                e.target.style.height = `${Math.min(e.target.scrollHeight, 96)}px`;
              }}
              onKeyDown={(e) => {
                if (e.key === "Enter" && !e.shiftKey) {
                  e.preventDefault();
                  sendMessage();
                }
              }}
              placeholder="Ask about sizing, delivery, or price…"
              className="flex-1 text-sm bg-transparent text-text placeholder:text-muted outline-none resize-none max-h-24 leading-snug py-0.5"
              disabled={loading}
            />
            <button
              type="button"
              onClick={() => sendMessage()}
              disabled={loading || !input.trim()}
              aria-label="Send message"
              className="w-9 h-9 bg-accent text-white rounded-lg flex items-center justify-center shrink-0 disabled:opacity-30 hover:bg-accent/90 transition-all active:scale-95"
            >
              <SendHorizontal className="w-4 h-4" />
            </button>
          </div>
        </div>
      </div>
    </div>,
    document.body
  ) : null;

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="w-full mt-6 flex items-center gap-3 px-4 py-3.5 bg-gradient-to-r from-brand to-brand/90 rounded-2xl border border-white/10 shadow-md hover:shadow-lg hover:-translate-y-0.5 transition-all duration-200 group"
      >
        <div className="relative shrink-0">
          <div className="w-10 h-10 bg-accent rounded-full flex items-center justify-center overflow-hidden border border-white/15">
            {logoUrl ? (
              <img src={logoUrl} alt={brandName} className="w-full h-full object-cover" />
            ) : (
              <Bot className="w-5 h-5 text-white" />
            )}
          </div>
          <span className="absolute -bottom-0.5 -right-0.5 w-3 h-3 bg-emerald-400 rounded-full border-2 border-brand" />
        </div>
        <div className="flex-1 text-left min-w-0">
          <div className="text-sm font-bold text-white flex items-center gap-1.5">
            <span>{brandName} AI Assistant</span>
            <Sparkles className="w-3.5 h-3.5 text-amber-300 shrink-0" />
          </div>
          <div className="text-[11px] text-white/70 font-medium truncate">
            Ask about sizing, quality, COD &amp; delivery
          </div>
        </div>
        <span className="shrink-0 inline-flex items-center gap-1 text-white text-xs font-bold bg-white/15 px-3 py-1.5 rounded-full group-hover:bg-white/25 transition-colors">
          Ask AI
        </span>
      </button>

      {chatModal}
    </>
  );
}
