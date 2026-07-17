"use client";

import { useRouter, useSearchParams } from "next/navigation";
import { useCallback, useState, useEffect } from "react";

interface RecordsControlsProps {
  counts?: {
    pending: number;
    confirmed: number;
    processing: number;
    shipped: number;
    delivered: number;
    cancelled: number;
    all: number;
  };
}

export function RecordsControls({ counts }: RecordsControlsProps) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const currentStatus = searchParams.get("status") || "pending";
  const currentSearch = searchParams.get("search") || "";

  const [searchVal, setSearchVal] = useState(currentSearch);

  const updateUrl = useCallback(
    (status: string, search: string) => {
      const params = new URLSearchParams(searchParams.toString());
      if (status) params.set("status", status);
      else params.delete("status");
      if (search) params.set("search", search);
      else params.delete("search");
      router.push(`?${params.toString()}`, { scroll: false });
    },
    [router, searchParams]
  );

  useEffect(() => {
    const timer = setTimeout(() => {
      if (searchVal !== currentSearch) {
        updateUrl(currentStatus, searchVal);
      }
    }, 400);
    return () => clearTimeout(timer);
  }, [searchVal, currentSearch, currentStatus, updateUrl]);

  const activeCounts = counts || {
    pending: 0,
    confirmed: 0,
    processing: 0,
    shipped: 0,
    delivered: 0,
    cancelled: 0,
    all: 0,
  };

  // Proper order: Pending → Confirmed → Processing → Shipped → Delivered → Cancelled → All
  const tabs = [
    { value: "pending", label: "Pending", icon: "⏳", color: "text-amber-600", bg: "bg-amber-50", countKey: "pending" as const },
    { value: "confirmed", label: "Confirmed", icon: "✅", color: "text-blue-600", bg: "bg-blue-50", countKey: "confirmed" as const },
    { value: "processing", label: "Processing", icon: "📦", color: "text-purple-600", bg: "bg-purple-50", countKey: "processing" as const },
    { value: "shipped", label: "Shipped", icon: "🚚", color: "text-sky-600", bg: "bg-sky-50", countKey: "shipped" as const },
    { value: "delivered", label: "Delivered", icon: "🎉", color: "text-green-600", bg: "bg-green-50", countKey: "delivered" as const },
    { value: "cancelled", label: "Cancelled", icon: "❌", color: "text-red-600", bg: "bg-red-50", countKey: "cancelled" as const },
    { value: "", label: "All", icon: "🌐", color: "text-gray-600", bg: "bg-gray-50", countKey: "all" as const },
  ];

  return (
    <div className="flex flex-col md:flex-row justify-between items-stretch md:items-center gap-3 w-full px-4 md:px-5 py-3 md:py-4 border-b border-border bg-card-bg/30">
      {/* Status tabs - scrollable on mobile */}
      <div className="flex overflow-x-auto gap-1.5 p-1 bg-surface border border-border/60 rounded-2xl scrollbar-none shrink-0">
        {tabs.map((t) => {
          const isActive = currentStatus === t.value;
          const count = activeCounts[t.countKey];
          return (
            <button
              key={t.value}
              onClick={() => updateUrl(t.value, searchVal)}
              className={`flex items-center gap-1.5 px-3 py-2 text-xs font-bold rounded-xl whitespace-nowrap transition-all duration-200 ease-out shrink-0 group hover:scale-[1.03] active:scale-[0.97] ${isActive
                  ? `bg-brand text-white shadow-md shadow-brand/10`
                  : `${t.color} hover:${t.bg} hover:opacity-100 opacity-80 border border-transparent hover:border-current/15`
                }`}
            >
              <span className="text-sm leading-none">{t.icon}</span>
              <span>{t.label}</span>
              <span
                className={`ml-1 px-1.5 py-0.5 text-[9px] md:text-[10px] font-extrabold rounded-full transition-all duration-300 ${isActive
                    ? "bg-white/20 text-white"
                    : "bg-current/10 text-current group-hover:bg-current/20"
                  }`}
              >
                {count}
              </span>
            </button>
          );
        })}
      </div>

      {/* Search */}
      <div className="relative w-full md:w-64 shrink-0">
        <span className="absolute inset-y-0 left-3 flex items-center pointer-events-none text-muted-fg text-sm">
          🔍
        </span>
        <input
          className="input pl-9 pr-4 py-2 text-xs w-full font-semibold bg-surface"
          placeholder="Search by name, email or order #…"
          value={searchVal}
          onChange={(e) => setSearchVal(e.target.value)}
        />
      </div>
    </div>
  );
}

export function ExportPDFButton() {
  const handleExport = () => {
    window.print();
  };

  return (
    <button onClick={handleExport} className="btn-secondary text-sm px-4 py-2">
      📊 Export PDF
    </button>
  );
}