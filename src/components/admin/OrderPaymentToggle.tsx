"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { CheckCircle2, Clock, Loader2 } from "lucide-react";

interface OrderPaymentToggleProps {
  orderId: string;
  initialPaid: boolean;
  size?: "sm" | "md";
}

export function OrderPaymentToggle({
  orderId,
  initialPaid,
  size = "sm",
}: OrderPaymentToggleProps) {
  const router = useRouter();
  const [paid, setPaid] = useState(initialPaid);
  const [saving, setSaving] = useState(false);

  async function toggle() {
    if (saving) return;
    const next = !paid;
    setPaid(next);
    setSaving(true);
    try {
      const res = await fetch(`/api/orders/${orderId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ isPaid: next }),
      });
      if (!res.ok) {
        setPaid(!next);
        return;
      }
      router.refresh();
    } catch {
      setPaid(!next);
    } finally {
      setSaving(false);
    }
  }

  return (
    <button
      type="button"
      onClick={toggle}
      disabled={saving}
      title={paid ? "Click to mark Unpaid" : "Click to mark Paid"}
      className={`inline-flex items-center gap-1 rounded-full font-bold uppercase tracking-wider border transition-all cursor-pointer hover:opacity-85 disabled:opacity-60 ${
        size === "md" ? "px-3 py-1 text-xs" : "px-2 py-0.5 text-[10px]"
      } ${
        paid
          ? "bg-success/10 text-success border-success/30"
          : "bg-amber-50 text-amber-700 border-amber-200"
      }`}
    >
      {saving ? (
        <Loader2 className="w-3 h-3 animate-spin" />
      ) : paid ? (
        <CheckCircle2 className="w-3 h-3" />
      ) : (
        <Clock className="w-3 h-3" />
      )}
      <span>{paid ? "Paid" : "Unpaid"}</span>
    </button>
  );
}
