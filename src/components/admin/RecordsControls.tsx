"use client";

import { useRouter, useSearchParams } from "next/navigation";
import { useCallback, useState, useEffect } from "react";
import {
  CheckCircle2,
  Clock,
  FileDown,
  Globe,
  Package,
  Receipt,
  Search,
  Truck,
  XCircle,
  type LucideIcon,
} from "lucide-react";
import { FullscreenToggleButton } from "@/components/admin/ui/FullscreenSection";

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
      params.delete("page");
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

  const tabs: Array<{
    value: string;
    label: string;
    icon: LucideIcon;
    color: string;
    bg: string;
    countKey?: keyof typeof activeCounts;
  }> = [
    { value: "pending", label: "Pending", icon: Clock, color: "text-amber-600", bg: "bg-amber-50", countKey: "pending" },
    { value: "unverified", label: "Verify Receipts", icon: Receipt, color: "text-orange-600", bg: "bg-orange-50" },
    { value: "confirmed", label: "Confirmed", icon: CheckCircle2, color: "text-blue-600", bg: "bg-blue-50", countKey: "confirmed" },
    { value: "processing", label: "Processing", icon: Package, color: "text-purple-600", bg: "bg-purple-50", countKey: "processing" },
    { value: "shipped", label: "Shipped", icon: Truck, color: "text-sky-600", bg: "bg-sky-50", countKey: "shipped" },
    { value: "delivered", label: "Delivered", icon: CheckCircle2, color: "text-green-600", bg: "bg-green-50", countKey: "delivered" },
    { value: "cancelled", label: "Cancelled", icon: XCircle, color: "text-red-600", bg: "bg-red-50", countKey: "cancelled" },
    { value: "all", label: "All", icon: Globe, color: "text-gray-600", bg: "bg-gray-50", countKey: "all" },
  ];

  return (
    <div className="flex flex-col md:flex-row justify-between items-stretch md:items-center gap-3 w-full px-4 md:px-5 py-3 md:py-4 border-b border-border bg-card-bg/30">
      <div className="flex overflow-x-auto gap-1.5 p-1 bg-surface border border-border/60 rounded-2xl scrollbar-none shrink-0">
        {tabs.map((t) => {
          const isActive = currentStatus === t.value;
          const count = t.countKey ? activeCounts[t.countKey] : null;
          const Icon = t.icon;
          return (
            <button
              key={t.value}
              type="button"
              onClick={() => updateUrl(t.value, searchVal)}
              className={`flex items-center gap-1.5 px-3 py-2 text-xs font-bold rounded-xl whitespace-nowrap transition-all duration-200 ease-out shrink-0 group ${
                isActive
                  ? "bg-brand text-white shadow-md shadow-brand/10"
                  : `${t.color} hover:${t.bg} opacity-85 border border-transparent hover:border-current/15`
              }`}
            >
              <Icon className="w-3.5 h-3.5 shrink-0" />
              <span>{t.label}</span>
              {count !== null && (
                <span
                  className={`ml-0.5 px-1.5 py-0.5 text-[10px] font-extrabold rounded-full ${
                    isActive ? "bg-white/20 text-white" : "bg-current/10 text-current"
                  }`}
                >
                  {count}
                </span>
              )}
            </button>
          );
        })}
      </div>

      <div className="flex items-center gap-2 w-full md:w-auto shrink-0">
        <div className="relative flex-1 md:w-64">
          <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none text-muted-fg" />
          <input
            className="input pl-9 pr-4 py-2 text-xs w-full font-semibold bg-surface"
            placeholder="Search by name, email or order #…"
            value={searchVal}
            onChange={(e) => setSearchVal(e.target.value)}
          />
        </div>
        <FullscreenToggleButton />
      </div>
    </div>
  );
}

export function ExportPDFButton() {
  const handleExport = () => {
    window.print();
  };

  return (
    <button
      type="button"
      onClick={handleExport}
      className="btn-secondary text-sm px-4 py-2 inline-flex items-center gap-1.5"
    >
      <FileDown className="w-4 h-4" />
      Export PDF
    </button>
  );
}
