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
  const [submitted, setSubmitted] = useState(false);

  function toggle(opt: string) {
    setSelected((prev) =>
      prev.includes(opt) ? prev.filter((o) => o !== opt) : [...prev, opt]
    );
  }

  return submitted ? (
    <div className="bg-white/10 border border-white/20 rounded-2xl p-8 text-center animate-scale-in">
      <div className="text-4xl mb-3">🎉</div>
      <p className="font-bold text-white text-lg">Thank you for your feedback!</p>
      <p className="text-white/60 text-sm mt-1">
        +10 Coins added to your account 🪙
      </p>
    </div>
  ) : (
    <div className="bg-white/8 border border-white/15 rounded-2xl p-6 text-left">
      <p className="text-white font-semibold mb-4 text-base">
        What type of products do you wish we had more of?
      </p>
      <div className="flex flex-wrap gap-2 mb-5">
        {OPTIONS.map((opt) => (
          <button
            key={opt}
            onClick={() => toggle(opt)}
            className={`px-4 py-2 rounded-full text-sm font-semibold border transition-all duration-150 ${
              selected.includes(opt)
                ? "bg-accent text-white border-accent"
                : "bg-white/8 text-white/70 border-white/20 hover:border-white/40 hover:text-white"
            }`}
          >
            {opt}
          </button>
        ))}
      </div>
      <button
        onClick={() => selected.length > 0 && setSubmitted(true)}
        disabled={selected.length === 0}
        className="w-full py-3 rounded-xl text-white font-bold text-sm transition-all disabled:opacity-40 disabled:cursor-not-allowed hover:-translate-y-0.5"
        style={{ background: "linear-gradient(135deg, #e94560, #ff6b35)" }}
      >
        Submit Feedback →
      </button>
    </div>
  );
}
