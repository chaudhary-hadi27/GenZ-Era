"use client";

import { useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { Calendar, Filter } from "lucide-react";

const RANGES = [
  { value: "today", label: "Today" },
  { value: "7d", label: "7 Days" },
  { value: "30d", label: "30 Days" },
  { value: "90d", label: "90 Days" },
  { value: "custom", label: "Custom" },
] as const;

const ORDER_STATUSES = [
  { value: "all", label: "All Orders" },
  { value: "pending", label: "Pending" },
  { value: "unverified", label: "Unverified Receipts" },
  { value: "confirmed", label: "Confirmed" },
  { value: "processing", label: "Processing" },
  { value: "shipped", label: "Shipped" },
  { value: "delivered", label: "Delivered" },
] as const;

export function AdminOverviewFilters({
  currentRange,
  currentOrderStatus,
  from = "",
  to = "",
}: {
  currentRange: string;
  currentOrderStatus: string;
  from?: string;
  to?: string;
}) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [showCustom, setShowCustom] = useState(currentRange === "custom");
  const [customFrom, setCustomFrom] = useState(from);
  const [customTo, setCustomTo] = useState(to);

  function updateParam(key: string, value: string) {
    const params = new URLSearchParams(searchParams.toString());
    params.set(key, value);
    if (key === "range" && value !== "custom") {
      params.delete("from");
      params.delete("to");
      setShowCustom(false);
    }
    router.push(`/admin?${params.toString()}`);
  }

  function applyCustom(e: React.FormEvent) {
    e.preventDefault();
    if (!customFrom || !customTo) return;
    const params = new URLSearchParams(searchParams.toString());
    params.set("range", "custom");
    params.set("from", customFrom);
    params.set("to", customTo);
    router.push(`/admin?${params.toString()}`);
  }

  return (
    <div className="space-y-2.5 bg-surface border border-border rounded-2xl px-3.5 sm:px-4 py-3">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2 flex-wrap">
          <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-muted mr-1">
            <Calendar className="w-3.5 h-3.5" />
            Period:
          </span>
          <div className="inline-flex flex-wrap rounded-xl bg-glass border border-border p-0.5">
            {RANGES.map((r) => {
              const active =
                r.value === "custom"
                  ? showCustom || currentRange === "custom"
                  : !showCustom && currentRange === r.value;
              return (
                <button
                  key={r.value}
                  type="button"
                  onClick={() => {
                    if (r.value === "custom") {
                      setShowCustom(true);
                    } else {
                      updateParam("range", r.value);
                    }
                  }}
                  className={`px-2.5 sm:px-3 py-1 rounded-lg text-xs font-semibold transition-all duration-200 ubuntu-smooth ${
                    active
                      ? "bg-accent text-white shadow-sm"
                      : "text-muted hover:text-text"
                  }`}
                >
                  {r.label}
                </button>
              );
            })}
          </div>
        </div>

        <div className="flex items-center gap-2 w-full sm:w-auto">
          <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-muted shrink-0">
            <Filter className="w-3.5 h-3.5" />
            Orders:
          </span>
          <select
            value={currentOrderStatus}
            onChange={(e) => updateParam("orderStatus", e.target.value)}
            aria-label="Filter recent orders by status"
            className="flex-1 sm:flex-initial text-xs font-semibold rounded-xl border border-border bg-card-bg text-text px-3 py-1.5 outline-none focus:border-accent"
          >
            {ORDER_STATUSES.map((s) => (
              <option key={s.value} value={s.value}>
                {s.label}
              </option>
            ))}
          </select>
        </div>
      </div>

      {showCustom && (
        <form
          onSubmit={applyCustom}
          className="flex flex-wrap items-center gap-2 pt-2 border-t border-border/60 ubuntu-window-in"
        >
          <label className="text-xs font-semibold text-muted flex items-center gap-1.5">
            From
            <input
              type="date"
              required
              value={customFrom}
              onChange={(e) => setCustomFrom(e.target.value)}
              className="text-xs px-2.5 py-1 rounded-lg border border-border bg-card-bg text-text"
            />
          </label>
          <label className="text-xs font-semibold text-muted flex items-center gap-1.5">
            To
            <input
              type="date"
              required
              value={customTo}
              onChange={(e) => setCustomTo(e.target.value)}
              className="text-xs px-2.5 py-1 rounded-lg border border-border bg-card-bg text-text"
            />
          </label>
          <button
            type="submit"
            className="px-3 py-1 rounded-lg bg-accent text-white text-xs font-bold hover:opacity-90 transition-opacity"
          >
            Apply Range
          </button>
        </form>
      )}
    </div>
  );
}
