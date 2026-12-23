"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Check, X } from "lucide-react";
import { cn } from "@/lib/utils";

interface Props {
  orderId: string;
  currentStatus: string;
  currentTracking: string | null;
}

const statusOptions = [
  { value: "pending", label: "Pending" },
  { value: "confirmed", label: "Confirmed" },
  { value: "processing", label: "Processing" },
  { value: "shipped", label: "Shipped" },
  { value: "delivered", label: "Delivered" },
  { value: "cancelled", label: "Cancelled" },
];

export function AdminOrderStatusUpdate({ orderId, currentStatus, currentTracking }: Props) {
  const router = useRouter();
  const [status, setStatus] = useState(currentStatus);
  const [trackingNumber, setTrackingNumber] = useState(currentTracking || "");
  const [loading, setLoading] = useState(false);
  const [showTrackingInput, setShowTrackingInput] = useState(false);

  async function handleStatusChange(newStatus: string) {
    setStatus(newStatus);
    setLoading(true);
    try {
      const res = await fetch(`/api/orders/${orderId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status: newStatus, trackingNumber }),
      });
      if (res.ok) {
        router.refresh();
      } else {
        alert("Failed to update status");
      }
    } catch {
      alert("Failed to update status");
    } finally {
      setLoading(false);
    }
  }

  async function handleTrackingSave() {
    setLoading(true);
    try {
      const res = await fetch(`/api/orders/${orderId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status, trackingNumber }),
      });
      if (res.ok) {
        setShowTrackingInput(false);
        router.refresh();
      } else {
        alert("Failed to update tracking");
      }
    } catch {
      alert("Failed to update tracking");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="flex flex-col gap-1.5 min-w-[130px]">
      <div className="relative flex items-center">
        <select
          value={status}
          onChange={(e) => handleStatusChange(e.target.value)}
          disabled={loading}
          className={cn(
            "w-full px-2 py-1 rounded-lg text-xs font-bold uppercase tracking-wider border cursor-pointer transition-all focus:outline-none focus:ring-1 focus:ring-accent/50",
            status === "delivered" ? "bg-green-50 text-green-700 border-green-200" :
            status === "cancelled" ? "bg-red-50 text-red-700 border-red-200" :
            status === "shipped" ? "bg-blue-50 text-blue-700 border-blue-200" :
            status === "processing" ? "bg-purple-50 text-purple-700 border-purple-200" :
            "bg-amber-50 text-amber-700 border-amber-200"
          )}
        >
          {statusOptions.map((opt) => (
            <option key={opt.value} value={opt.value} className="bg-surface text-text font-semibold uppercase">
              {opt.label}
            </option>
          ))}
        </select>
        {loading && (
          <div className="absolute right-7 top-1/2 -translate-y-1/2 w-3 h-3 border-2 border-accent border-t-transparent rounded-full animate-spin" />
        )}
      </div>

      {/* Tracking Number Section */}
      {showTrackingInput ? (
        <div className="flex items-center gap-1 mt-1">
          <input
            type="text"
            value={trackingNumber}
            onChange={(e) => setTrackingNumber(e.target.value)}
            placeholder="Tracking #"
            className="input py-0.5 px-2 text-[10px] h-6 flex-1 font-mono"
            onKeyDown={(e) => {
              if (e.key === "Enter") handleTrackingSave();
            }}
          />
          <button
            onClick={handleTrackingSave}
            disabled={loading}
            aria-label="Save tracking number"
            className="p-1 text-[10px] bg-success/10 text-success rounded hover:bg-success/20 transition-colors"
          >
            <Check className="w-3 h-3" />
          </button>
          <button
            onClick={() => {
              setTrackingNumber(currentTracking || "");
              setShowTrackingInput(false);
            }}
            aria-label="Cancel tracking edit"
            className="p-1 text-[10px] bg-muted/10 text-muted rounded hover:bg-muted/20 transition-colors"
          >
            <X className="w-3 h-3" />
          </button>
        </div>
      ) : (
        <div className="flex items-center justify-between gap-1 text-[10px] text-muted">
          <span className="truncate max-w-[100px] font-mono">
            {trackingNumber ? `Track: ${trackingNumber}` : "No tracking"}
          </span>
          <button
            onClick={() => setShowTrackingInput(true)}
            className="text-brand hover:underline font-bold"
          >
            {trackingNumber ? "Edit" : "+ Add"}
          </button>
        </div>
      )}
    </div>
  );
}
