"use client";

import { useRouter, useSearchParams } from "next/navigation";
import { useCallback, useState, useEffect } from "react";

export function RecordsControls() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const currentStatus = searchParams.get("status") || "";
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
    // Debounce search input
    const timer = setTimeout(() => {
      if (searchVal !== currentSearch) {
        updateUrl(currentStatus, searchVal);
      }
    }, 400);
    return () => clearTimeout(timer);
  }, [searchVal, currentSearch, currentStatus, updateUrl]);

  return (
    <div className="flex gap-2 flex-wrap">
      <select 
        className="select w-auto py-2 text-sm px-3"
        value={currentStatus}
        onChange={(e) => updateUrl(e.target.value, searchVal)}
      >
        <option value="">All Status</option>
        <option value="pending">Pending</option>
        <option value="confirmed">Confirmed</option>
        <option value="processing">Processing</option>
        <option value="shipped">Shipped</option>
        <option value="delivered">Delivered</option>
        <option value="cancelled">Cancelled</option>
        <option value="refunded">Refunded</option>
      </select>
      <input 
        className="input py-2 text-sm w-56" 
        placeholder="🔍 Search by name or order #…" 
        value={searchVal}
        onChange={(e) => setSearchVal(e.target.value)}
      />
    </div>
  );
}

export function ExportPDFButton() {
  const handleExport = () => {
    window.print(); // Simple print dialog instead of complex PDF generation for now
  };
  
  return (
    <button onClick={handleExport} className="btn-secondary text-sm px-4 py-2">
      📊 Export PDF
    </button>
  );
}
