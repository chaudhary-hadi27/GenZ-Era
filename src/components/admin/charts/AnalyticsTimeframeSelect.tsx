"use client";

import { useRouter } from "next/navigation";

export function AnalyticsTimeframeSelect({ days }: { days: number }) {
  const router = useRouter();
  return (
    <select
      aria-label="Report timeframe"
      value={String(days)}
      onChange={(e) => router.push(`/admin/analytics?days=${e.target.value}`)}
      className="select w-auto text-xs font-semibold py-2 px-3"
    >
      <option value="7">Last 7 days</option>
      <option value="30">Last 30 days</option>
      <option value="90">Last 90 days</option>
    </select>
  );
}
