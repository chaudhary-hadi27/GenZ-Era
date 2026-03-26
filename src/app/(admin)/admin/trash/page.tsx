"use client";

import { useEffect, useState } from "react";
import Image from "next/image";

export default function DangerZonePage() {
  const [data, setData] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [acting, setActing] = useState<string | null>(null);

  function fetchTrash() {
    setLoading(true);
    fetch("/api/admin/trash")
      .then((r) => r.json())
      .then(setData)
      .finally(() => setLoading(false));
  }

  useEffect(() => {
    fetchTrash();
  }, []);

  async function handleRestore(id: string, type: string) {
    if (!confirm("Are you sure you want to restore this item?")) return;
    setActing(id);
    await fetch("/api/admin/trash", {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id, type }),
    });
    fetchTrash();
    setActing(null);
  }

  async function handlePermanentDelete(id: string, type: string) {
    if (!confirm("WARNING: This will permanently delete the item. This action cannot be undone. Proceed?")) return;
    setActing(id);
    await fetch("/api/admin/trash", {
      method: "DELETE",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id, type }),
    });
    fetchTrash();
    setActing(null);
  }

  if (loading) {
    return <div className="p-8 text-muted animate-pulse">Loading Danger Zone...</div>;
  }

  const parseJson = (str: any) => {
    if (typeof str === "string") {
      try { return JSON.parse(str); } catch { return []; }
    }
    return str || [];
  };

  const getDaysLeft = (deletedAt: string) => {
    const d = new Date(deletedAt);
    const deadline = new Date(d.getTime() + 15 * 24 * 60 * 60 * 1000);
    const diff = deadline.getTime() - Date.now();
    return Math.max(0, Math.ceil(diff / (1000 * 60 * 60 * 24)));
  };

  const renderTable = (items: any[], type: string, icon: string, title: string) => {
    if (!items || items.length === 0) return null;
    return (
      <div className="card mb-8">
        <h2 className="font-bold text-base text-brand mb-4 flex items-center gap-2">
          {icon} {title}
        </h2>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-border">
                <th className="text-left py-2.5 px-3 text-xs font-bold text-muted uppercase tracking-wider">Details</th>
                <th className="text-left py-2.5 px-3 text-xs font-bold text-muted uppercase tracking-wider">Deleted On</th>
                <th className="text-left py-2.5 px-3 text-xs font-bold text-muted uppercase tracking-wider">Expires In</th>
                <th className="text-right py-2.5 px-3 text-xs font-bold text-muted uppercase tracking-wider">Actions</th>
              </tr>
            </thead>
            <tbody>
              {items.map((item: any) => {
                const isActing = acting === item.id;
                let details = "Unknown Item";
                if (type === "product" || type === "category") details = item.name;
                else if (type === "order") details = `Order #${item.orderNumber} (${item.shippingAddress?.name})`;
                else if (type === "deal") details = item.title;
                else if (type === "coupon") details = `Code: ${item.code}`;

                return (
                  <tr key={item.id} className={`border-b border-border/50 transition-colors ${isActing ? "opacity-50" : "hover:bg-surface/50"}`}>
                    <td className="py-3 px-3 font-semibold text-text">{details}</td>
                    <td className="py-3 px-3 text-xs text-muted whitespace-nowrap">
                      {new Date(item.deletedAt).toLocaleDateString()}
                    </td>
                    <td className="py-3 px-3">
                      <span className="inline-flex text-[11px] font-bold bg-danger/10 text-danger px-2 py-0.5 rounded-full">
                        {getDaysLeft(item.deletedAt)} days
                      </span>
                    </td>
                    <td className="py-3 px-3 text-right">
                      <div className="flex items-center justify-end gap-2">
                        <button
                          onClick={() => handleRestore(item.id, type)}
                          disabled={isActing}
                          className="px-3 py-1.5 bg-success/10 text-success font-bold text-xs rounded-lg hover:bg-success hover:text-white transition-colors"
                        >
                          Restore
                        </button>
                        <button
                          onClick={() => handlePermanentDelete(item.id, type)}
                          disabled={isActing}
                          className="px-3 py-1.5 bg-danger/10 text-danger font-bold text-xs rounded-lg hover:bg-danger hover:text-white transition-colors"
                        >
                          Hard Delete
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    );
  };

  const totalItems = Object.values(data || {}).reduce((acc: number, arr: any) => acc + (arr?.length || 0), 0);

  return (
    <div className="p-8">
      {/* Header */}
      <div className="mb-8 p-6 bg-danger/5 border border-danger/20 rounded-2xl flex items-start gap-4">
        <div className="w-12 h-12 rounded-xl bg-danger/10 flex items-center justify-center text-3xl shrink-0">
          🗑️
        </div>
        <div>
          <h1 className="font-display font-bold text-2xl text-danger mb-1">Danger Zone & Trash</h1>
          <p className="text-danger/80 text-sm">
            Deleted items are kept here for a <strong className="font-semibold text-danger">15-day backup period</strong> before they are permanently eradicated from the database. 
            You can restore them or choose to permanently delete them immediately.
          </p>
        </div>
      </div>

      {totalItems === 0 ? (
        <div className="text-center py-12 text-muted text-sm font-semibold bg-surface border border-border rounded-2xl">
          Trash is completely empty.
        </div>
      ) : (
        <>
          {renderTable(data?.products, "product", "📦", "Products")}
          {renderTable(data?.categories, "category", "🗂️", "Categories")}
          {renderTable(data?.orders, "order", "💳", "Sales Records (Orders)")}
          {renderTable(data?.deals, "deal", "🏷️", "Deals")}
          {renderTable(data?.coupons, "coupon", "🎫", "Coupons")}
        </>
      )}
    </div>
  );
}
