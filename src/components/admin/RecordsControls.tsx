"use client";

import { useRouter, useSearchParams } from "next/navigation";
import { useCallback, useState, useEffect } from "react";

export function RecordsControls() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const currentStatus = searchParams.get("status") || "pending";
  const currentSearch = searchParams.get("search") || "";
  
  const [searchVal, setSearchVal] = useState(currentSearch);

  const updateUrl = useCallback((status: string, search: string) => {
    const params = new URLSearchParams(searchParams.toString());
    if (status) params.set("status", status);
    else params.delete("status");
    
    if (search) params.set("search", search);
    else params.delete("search");
    
    router.push(`?${params.toString()}`, { scroll: false });
  }, [router, searchParams]);

  useEffect(() => {
    const timer = setTimeout(() => {
      if (searchVal !== currentSearch) {
        updateUrl(currentStatus, searchVal);
      }
    }, 400);
    return () => clearTimeout(timer);
  }, [searchVal, currentSearch, currentStatus, updateUrl]);

  const tabs = [
    { value: "pending", label: "⏳ Pending" },
    { value: "confirmed", label: "✅ Confirmed" },
    { value: "processing", label: "📦 Processing" },
    { value: "shipped", label: "🚚 Shipped" },
    { value: "delivered", label: "🎉 Delivered" },
    { value: "cancelled", label: "❌ Cancelled" },
    { value: "", label: "🌐 All Orders" },
  ];

  return (
    <div className="flex flex-col md:flex-row justify-between items-stretch md:items-center gap-4 w-full px-5 py-4 border-b border-border bg-card-bg/30">
      {/* Tabs */}
      <div className="flex overflow-x-auto gap-1.5 p-1 bg-surface border border-border/60 rounded-2xl scrollbar-none">
        {tabs.map((t) => {
          const isActive = currentStatus === t.value;
          return (
            <button
              key={t.value}
              onClick={() => updateUrl(t.value, searchVal)}
              className={`px-4 py-2 text-xs font-bold rounded-xl whitespace-nowrap transition-all duration-300 ${
                isActive 
                  ? "bg-brand text-white shadow-lg shadow-brand/10 scale-105" 
                  : "text-muted hover:text-text hover:bg-muted/10"
              }`}
            >
              {t.label}
            </button>
          );
        })}
      </div>

      {/* Search */}
      <div className="relative">
        <span className="absolute inset-y-0 left-3 flex items-center pointer-events-none text-muted-fg text-sm">
          🔍
        </span>
        <input 
          className="input pl-9 pr-4 py-2 text-xs w-full md:w-64 font-semibold bg-surface" 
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
