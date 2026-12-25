"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Loader2 } from "lucide-react";

export function ProductStatusToggle({
  productId,
  initialActive,
}: {
  productId: string;
  initialActive: boolean;
}) {
  const router = useRouter();
  const [active, setActive] = useState(initialActive);
  const [saving, setSaving] = useState(false);

  async function toggle() {
    if (saving) return;
    const next = !active;
    setActive(next);
    setSaving(true);
    try {
      const res = await fetch(`/api/products/${productId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ isActive: next }),
      });
      if (!res.ok) {
        setActive(!next);
        return;
      }
      router.refresh();
    } catch {
      setActive(!next);
    } finally {
      setSaving(false);
    }
  }

  return (
    <button
      type="button"
      onClick={toggle}
      disabled={saving}
      title={active ? "Click to move to Draft" : "Click to publish Live"}
      className={`inline-flex items-center gap-1.5 cursor-pointer transition-all hover:opacity-85 disabled:opacity-60 ${
        active ? "pill-delivered" : "pill-pending"
      }`}
    >
      {saving && <Loader2 className="w-3 h-3 animate-spin" />}
      <span>{active ? "Live" : "Draft"}</span>
    </button>
  );
}
