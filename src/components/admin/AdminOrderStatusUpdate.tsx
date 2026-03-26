"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Select, Input } from "@/components/ui/Input";
import { Button } from "@/components/ui/Button";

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
  const [editing, setEditing] = useState(false);

  async function handleSave() {
    setLoading(true);
    try {
      await fetch(`/api/orders/${orderId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status, trackingNumber }),
      });
      setEditing(false);
      router.refresh();
    } catch {
      alert("Failed to update order");
    } finally {
      setLoading(false);
    }
  }

  if (!editing) {
    return (
      <div className="flex flex-col gap-1">
        <div className="flex items-center gap-2">
          <span className={`px-2 py-0.5 rounded-md text-[10px] font-bold uppercase ${
            status === "delivered" ? "bg-green-100 text-green-700" :
            status === "cancelled" ? "bg-red-100 text-red-700" :
            "bg-blue-100 text-blue-700"
          }`}>
            {status}
          </span>
          <button onClick={() => setEditing(true)} className="text-xs text-brand hover:underline">
            ✎ Edit
          </button>
        </div>
        {trackingNumber && (
          <div className="text-[10px] text-muted truncate max-w-[120px]" title={trackingNumber}>
            Track: {trackingNumber}
          </div>
        )}
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-2 min-w-[200px] p-2 bg-surface rounded-xl border border-border">
      <Select
        value={status}
        onChange={(e) => setStatus(e.target.value)}
        options={statusOptions}
        className="py-1 text-xs"
      />
      <Input
        value={trackingNumber}
        onChange={(e) => setTrackingNumber(e.target.value)}
        placeholder="Tracking # (optional)"
        className="py-1 text-xs"
      />
      <div className="flex items-center gap-2 mt-2">
        <Button onClick={handleSave} loading={loading} size="sm" className="h-7 text-xs flex-1">
          Save
        </Button>
        <Button onClick={() => setEditing(false)} variant="secondary" size="sm" className="h-7 text-xs px-2">
          Cancel
        </Button>
      </div>
    </div>
  );
}
