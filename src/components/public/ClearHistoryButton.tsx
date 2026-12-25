"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

export function ClearHistoryButton() {
  const router = useRouter();
  const [clearing, setClearing] = useState(false);

  async function handleClear() {
    if (!confirm("Delete all delivered and cancelled orders from your history? This cannot be undone.")) return;
    
    setClearing(true);
    try {
      const res = await fetch("/api/orders", {
        method: "DELETE",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ clearAll: true }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error);
      router.refresh();
    } catch (e) {
      alert(e instanceof Error ? e.message : "Failed to clear history");
    } finally {
      setClearing(false);
    }
  }

  return (
    <button
      onClick={handleClear}
      disabled={clearing}
      className="text-xs text-red-400 hover:text-red-600 font-bold transition-colors border border-red-200 px-3 py-2 rounded-xl hover:bg-red-50"
    >
      {clearing ? "Clearing..." : "🗑️ Clear History"}
    </button>
  );
}
