"use client";

import { useState } from "react";

const OPTIONS = [
  "Sports & Fitness",
  "Electronics",
  "Fashion",
  "Home & Living",
  "Beauty & Skincare",
  "Kids & Baby",
];

export function SurveyForm() {
  const [selected, setSelected] = useState<string[]>([]);
  const [status, setStatus] = useState<"idle" | "sending" | "submitted" | "error">("idle");
  const [coinsAwarded, setCoinsAwarded] = useState(false);

  function toggle(opt: string) {
    setSelected((prev) =>
      prev.includes(opt) ? prev.filter((o) => o !== opt) : [...prev, opt]
    );
  }

  async function handleSubmit() {
    if (selected.length === 0) return;
    setStatus("sending");

    try {
      const res = await fetch("/api/survey", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ selections: selected }),
      });

      const data = await res.json();

      if (!res.ok) {
        setStatus("error");
        return;
      }

      setCoinsAwarded(data.coinsAwarded);
      setStatus("submitted");
    } catch {
      setStatus("error");
    }
  }

  return status === "submitted" ? (
    <div className="bg-surface border border-brand/10 rounded-2xl p-8 text-center animate-scale-in shadow-xl shadow-brand/5">
      <div className="text-4xl mb-3">🎉</div>
      <p className="font-black text-brand text-xl">Thank you for your feedback!</p>
      <p className="text-brand/60 text-base mt-2 font-medium">
        {coinsAwarded
          ? "+10 Coins added to your account 🪙"
          : "Sign in to earn coins with your feedback!"}
      </p>
    </div>
  ) : (
    <div className="bg-surface border border-brand/10 rounded-3xl p-4 sm:p-6 md:p-8 text-left shadow-lg">
      <p className="text-brand font-black mb-4 sm:mb-6 text-base sm:text-xl leading-tight">
        What type of products do you wish we had more of?
      </p>
      <div className="flex flex-wrap gap-2.5 mb-8">
        {OPTIONS.map((opt) => (
          <button
            key={opt}
            onClick={() => toggle(opt)}
            className={`px-3 sm:px-4 py-1.5 sm:py-2 text-xs sm:text-sm rounded-full font-bold border-2 transition-all duration-200 ${
              selected.includes(opt)
                ? "bg-brand text-white border-brand shadow-md"
                : "bg-surface text-brand/70 border-brand/5 hover:border-brand/20 hover:text-brand"
            }`}
          >
            {opt}
          </button>
        ))}
        {/* Custom Input */}
        <input
          type="text"
          placeholder="Other (specify)..."
          className="px-3 sm:px-4 py-1.5 sm:py-2 text-xs sm:text-sm rounded-full font-bold border-2 bg-surface border-brand/5 text-brand placeholder-brand/30 outline-none focus:border-accent/40 focus:bg-surface transition-all duration-200 w-full sm:w-auto min-w-[140px] sm:min-w-[180px]"
          onBlur={(e) => {
            if (e.target.value.trim() && !selected.includes(e.target.value.trim())) {
              toggle(e.target.value.trim());
              e.target.value = ""; // clear after adding
            }
          }}
          onKeyDown={(e) => {
            if (e.key === "Enter" && e.currentTarget.value.trim()) {
              if (!selected.includes(e.currentTarget.value.trim())) {
                toggle(e.currentTarget.value.trim());
              }
              e.currentTarget.value = "";
            }
          }}
        />
      </div>

      {status === "error" && (
        <p className="text-red-500 text-sm mb-4 font-bold">Something went wrong. Please try again.</p>
      )}

      <button
        onClick={handleSubmit}
        disabled={selected.length === 0 || status === "sending"}
        className="w-full py-3 sm:py-4 rounded-xl sm:rounded-2xl text-white font-black text-sm sm:text-base transition-all disabled:opacity-40 disabled:cursor-not-allowed hover:-translate-y-1 hover:shadow-xl shadow-accent/20 active:translate-y-0"
        style={{ background: "linear-gradient(135deg, #e94560, #ff6b35)" }}
      >
        {status === "sending" ? "Submitting…" : "Submit Feedback →"}
      </button>
    </div>
  );
}
