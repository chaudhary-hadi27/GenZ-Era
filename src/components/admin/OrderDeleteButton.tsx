"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Trash2 } from "lucide-react";

export function OrderDeleteButton({ orderId }: { orderId: string }) {
  const [deleting, setDeleting] = useState(false);
  const router = useRouter();

  async function handleDelete() {
    if (!confirm("Move this order to the Danger Zone? (15 days to restore)")) return;
    
    setDeleting(true);
    try {
      const res = await fetch(`/api/orders/${orderId}`, {
        method: "DELETE",
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Failed to delete");
      router.refresh();
    } catch (e) {
      alert(e instanceof Error ? e.message : "Error deleting order");
      setDeleting(false);
    }
  }

  return (
    <button
      onClick={handleDelete}
      disabled={deleting}
      className={`p-1.5 rounded-lg text-danger hover:bg-danger/10 transition-colors ${deleting ? "opacity-50" : ""}`}
      title="Delete Order"
      aria-label="Delete Order"
    >
      <Trash2 className="w-4 h-4" />
    </button>
  );
}
