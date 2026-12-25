"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

export function AnalyticsTimeframeSelect({
  days,
  isCustom = false,
  from = "",
  to = "",
}: {
  days: number;
  isCustom?: boolean;
  from?: string;
  to?: string;
}) {
  const router = useRouter();
  const [showCustom, setShowCustom] = useState(isCustom);
  const [customFrom, setCustomFrom] = useState(from);
  const [customTo, setCustomTo] = useState(to);

  function handleSelect(val: string) {
    if (val === "custom") {
      setShowCustom(true);
      return;
    }
    setShowCustom(false);
    router.push(`/admin/analytics?days=${val}`);
  }

  function applyCustom(e: React.FormEvent) {
    e.preventDefault();
    if (!customFrom || !customTo) return;
    router.push(`/admin/analytics?from=${customFrom}&to=${customTo}`);
  }

  return (
    <div className="flex flex-wrap items-center gap-2">
      <select
        aria-label="Report timeframe"
        value={showCustom ? "custom" : String(days)}
        onChange={(e) => handleSelect(e.target.value)}
        className="select w-auto text-xs font-semibold py-2 px-3"
      >
        <option value="7">Last 7 days</option>
        <option value="30">Last 30 days</option>
        <option value="90">Last 90 days</option>
        <option value="custom">Custom range…</option>
      </select>

      {showCustom && (
        <form onSubmit={applyCustom} className="flex flex-wrap items-center gap-1.5">
          <input
            type="date"
            required
            value={customFrom}
            onChange={(e) => setCustomFrom(e.target.value)}
            aria-label="From date"
            className="text-xs px-2 py-1.5 rounded-lg border border-border bg-surface text-text"
          />
          <span className="text-xs text-muted">→</span>
          <input
            type="date"
            required
            value={customTo}
            onChange={(e) => setCustomTo(e.target.value)}
            aria-label="To date"
            className="text-xs px-2 py-1.5 rounded-lg border border-border bg-surface text-text"
          />
          <button
            type="submit"
            className="px-3 py-1.5 rounded-lg bg-accent text-white text-xs font-bold"
          >
            Apply
          </button>
        </form>
      )}
    </div>
  );
}
