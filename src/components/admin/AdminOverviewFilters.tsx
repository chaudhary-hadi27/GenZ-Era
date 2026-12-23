"use client";

import { useRouter, useSearchParams } from "next/navigation";
import { Calendar, Filter } from "lucide-react";

const RANGES = [
  { value: "today", label: "Today" },
  { value: "7d", label: "7 Days" },
  { value: "30d", label: "30 Days" },
  { value: "90d", label: "90 Days" },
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
}: {
  currentRange: string;
  currentOrderStatus: string;
}) {
  const router = useRouter();
  const searchParams = useSearchParams();

  function updateParam(key: string, value: string) {
    const params = new URLSearchParams(searchParams.toString());
    params.set(key, value);
    router.push(`/admin?${params.toString()}`);
  }

  return (
    <div className="flex flex-wrap items-center justify-between gap-3 bg-surface border border-border rounded-2xl px-4 py-3">
      <div className="flex items-center gap-2 flex-wrap">
        <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-muted mr-1">
          <Calendar className="w-3.5 h-3.5" />
          Period:
        </span>
        <div className="inline-flex rounded-xl bg-glass border border-border p-0.5">
          {RANGES.map((r) => {
            const active = currentRange === r.value;
            return (
              <button
                key={r.value}
                type="button"
                onClick={() => updateParam("range", r.value)}
                className={`px-3 py-1 rounded-lg text-xs font-semibold transition-colors ${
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

      <div className="flex items-center gap-2">
        <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-muted">
          <Filter className="w-3.5 h-3.5" />
          Recent Orders:
        </span>
        <select
          value={currentOrderStatus}
          onChange={(e) => updateParam("orderStatus", e.target.value)}
          aria-label="Filter recent orders by status"
          className="text-xs font-semibold rounded-xl border border-border bg-card-bg text-text px-3 py-1.5 outline-none focus:border-accent"
        >
          {ORDER_STATUSES.map((s) => (
            <option key={s.value} value={s.value}>
              {s.label}
            </option>
          ))}
        </select>
      </div>
    </div>
  );
}
