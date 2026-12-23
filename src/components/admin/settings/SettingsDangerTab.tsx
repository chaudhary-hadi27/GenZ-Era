"use client";

import type { TrashData, TrashItem } from "./types";
import { CreditCard, Folder, Package, Tag, Ticket, Trash2 } from "lucide-react";

interface SettingsDangerTabProps {
  loadingTrash: boolean;
  trashData: TrashData | null;
  trashActing: string | null;
  onRestore: (id: string, type: string) => void;
  onPermanentDelete: (id: string, type: string) => void;
}

function getDaysLeft(deletedAt: string): number {
  const d = new Date(deletedAt);
  const deadline = new Date(d.getTime() + 15 * 24 * 60 * 60 * 1000);
  const diff = deadline.getTime() - Date.now();
  return Math.max(0, Math.ceil(diff / (1000 * 60 * 60 * 24)));
}

export function SettingsDangerTab({
  loadingTrash,
  trashData,
  trashActing,
  onRestore,
  onPermanentDelete,
}: SettingsDangerTabProps) {
  const totalItems = Object.values(trashData || {}).reduce(
    (acc, arr) => acc + (arr?.length || 0),
    0
  );

  const renderTrashTable = (
    items: TrashItem[] | undefined,
    type: string,
    icon: React.ReactNode,
    title: string
  ) => {
    if (!items || items.length === 0) return null;
    return (
      <div className="card mb-6">
        <h2 className="font-bold text-base text-brand mb-4 flex items-center gap-2">
          {icon} {title}
        </h2>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-border">
                <th className="text-left py-2 px-3 text-xs font-bold text-muted uppercase">
                  Details
                </th>
                <th className="text-left py-2 px-3 text-xs font-bold text-muted uppercase">
                  Deleted
                </th>
                <th className="text-left py-2 px-3 text-xs font-bold text-muted uppercase">
                  Expires
                </th>
                <th className="text-right py-2 px-3 text-xs font-bold text-muted uppercase">
                  Actions
                </th>
              </tr>
            </thead>
            <tbody>
              {items.map((item) => {
                const isActing = trashActing === item.id;
                let details = "Unknown";
                if (type === "product" || type === "category") details = item.name || "Unnamed";
                else if (type === "order")
                  details = `Order #${item.orderNumber} (${item.shippingAddress?.name ?? "Customer"})`;
                else if (type === "deal") details = item.title || "Untitled";
                else if (type === "coupon") details = `Code: ${item.code}`;

                return (
                  <tr
                    key={item.id}
                    className={`border-b border-border/50 ${
                      isActing ? "opacity-50" : "hover:bg-surface/50"
                    }`}
                  >
                    <td className="py-2.5 px-3 font-semibold text-text">{details}</td>
                    <td className="py-2.5 px-3 text-xs text-muted">
                      {new Date(item.deletedAt).toLocaleDateString()}
                    </td>
                    <td className="py-2.5 px-3">
                      <span className="inline-flex text-[11px] font-bold bg-danger/10 text-danger px-2 py-0.5 rounded-full">
                        {type === "order" ? "Protected" : `${getDaysLeft(item.deletedAt)} days`}
                      </span>
                    </td>
                    <td className="py-2.5 px-3 text-right space-x-2">
                      <button
                        onClick={() => onRestore(item.id, type)}
                        disabled={isActing}
                        className="px-3 py-1.5 bg-success/10 text-success font-bold text-[10px] uppercase rounded-lg hover:bg-success hover:text-white transition-colors"
                      >
                        Restore
                      </button>
                      {type !== "order" && (
                        <button
                          onClick={() => onPermanentDelete(item.id, type)}
                          disabled={isActing}
                          className="px-3 py-1.5 bg-danger/10 text-danger font-bold text-[10px] uppercase rounded-lg hover:bg-danger hover:text-white transition-colors"
                        >
                          Hard Delete
                        </button>
                      )}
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

  return (
    <div className="space-y-6 animate-in fade-in zoom-in-95 duration-200">
      <div className="p-6 bg-danger/5 border border-danger/20 rounded-2xl flex items-start gap-4">
        <div className="w-12 h-12 rounded-xl bg-danger/10 flex items-center justify-center text-danger shrink-0">
          <Trash2 className="w-6 h-6" />
        </div>
        <div>
          <h1 className="font-display font-bold text-2xl text-danger mb-1">
            Danger Zone &amp; Trash
          </h1>
          <p className="text-danger/80 text-sm">
            Deleted items are kept here for a{" "}
            <strong className="font-semibold text-danger">15-day backup period</strong> before
            non-order items are permanently removed. Orders are preserved for accounting.
          </p>
        </div>
      </div>

      {loadingTrash ? (
        <div className="p-8 text-center text-muted animate-pulse">Loading Trash...</div>
      ) : totalItems === 0 ? (
        <div className="text-center py-12 text-muted text-sm font-semibold bg-surface border border-border rounded-2xl">
          Trash is completely empty.
        </div>
      ) : (
        <>
          {renderTrashTable(trashData?.products, "product", <Package className="w-4 h-4 text-accent" />, "Products")}
          {renderTrashTable(trashData?.categories, "category", <Folder className="w-4 h-4 text-accent" />, "Categories")}
          {renderTrashTable(trashData?.orders, "order", <CreditCard className="w-4 h-4 text-accent" />, "Sales Records (Orders)")}
          {renderTrashTable(trashData?.deals, "deal", <Tag className="w-4 h-4 text-accent" />, "Deals")}
          {renderTrashTable(trashData?.coupons, "coupon", <Ticket className="w-4 h-4 text-accent" />, "Coupons")}
        </>
      )}
    </div>
  );
}
