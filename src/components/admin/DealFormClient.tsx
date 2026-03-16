"use client";

import { useState } from "react";
import { Modal } from "@/components/ui/Modal";
import { Button } from "@/components/ui/Button";
import { Input, Select } from "@/components/ui/Input";
import { cn } from "@/lib/utils";

const DEAL_TYPES = [
  { value: "percentage", label: "% Discount", icon: "%", desc: "e.g. 20% OFF" },
  { value: "fixed", label: "Fixed Amount Off", icon: "🏷️", desc: "e.g. Rs. 500 OFF" },
  { value: "buy_x_get_y", label: "Buy X Get Y", icon: "🎁", desc: "e.g. Buy 2 Get 1 Free" },
  { value: "bundle", label: "Bundle / Combo", icon: "📦", desc: "Link products together" },
  { value: "free_shipping", label: "Free Shipping", icon: "🚚", desc: "On qualifying orders" },
];

export function DealFormClient() {
  const [open, setOpen] = useState(false);
  const [dealType, setDealType] = useState("percentage");
  const [saving, setSaving] = useState(false);
  const [success, setSuccess] = useState(false);

  const [form, setForm] = useState({
    name: "",
    value: "",
    scope: "all",
    minOrderRs: "",
    startsAt: "",
    endsAt: "",
  });

  function set(k: string, v: string) {
    setForm((prev) => ({ ...prev, [k]: v }));
  }

  async function save() {
    if (!form.name || !form.startsAt) return;
    setSaving(true);
    try {
      const res = await fetch("/api/deals", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: form.name,
          type: dealType,
          value: Number(form.value) * (dealType === "fixed" ? 100 : 1), // fixed → paisa
          scope: form.scope,
          minOrderInPaisa: Number(form.minOrderRs || 0) * 100,
          startsAt: form.startsAt,
          endsAt: form.endsAt || null,
          isActive: true,
        }),
      });
      if (res.ok) {
        setSuccess(true);
        setTimeout(() => { setSuccess(false); setOpen(false); window.location.reload(); }, 1500);
      }
    } finally {
      setSaving(false);
    }
  }

  return (
    <>
      <Button onClick={() => setOpen(true)} variant="primary" size="md">
        ⚡ New Deal
      </Button>

      <Modal isOpen={open} onClose={() => setOpen(false)} title="Create New Deal" size="lg">
        {success ? (
          <div className="text-center py-8">
            <div className="text-4xl mb-3">🚀</div>
            <p className="font-bold text-brand">Deal created! It will activate automatically on schedule.</p>
          </div>
        ) : (
          <div className="space-y-5">
            {/* Deal type cards */}
            <div>
              <p className="label mb-2">Deal Type</p>
              <div className="grid grid-cols-3 gap-2 sm:grid-cols-5">
                {DEAL_TYPES.map((t) => (
                  <button
                    key={t.value}
                    onClick={() => setDealType(t.value)}
                    className={cn(
                      "flex flex-col items-center p-3 rounded-xl border-2 text-center transition-all",
                      dealType === t.value
                        ? "border-accent bg-accent/5"
                        : "border-border hover:border-accent/40"
                    )}
                  >
                    <span className="text-xl mb-1">{t.icon}</span>
                    <span className="text-xs font-bold text-text">{t.label}</span>
                    <span className="text-[10px] text-muted mt-0.5 hidden sm:block">{t.desc}</span>
                  </button>
                ))}
              </div>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div className="col-span-2">
                <Input
                  label="Deal Name *"
                  value={form.name}
                  onChange={(e) => set("name", e.target.value)}
                  placeholder="e.g. Summer Flash Sale — 35% OFF Footwear"
                />
              </div>

              {dealType !== "free_shipping" && (
                <Input
                  label={dealType === "percentage" || dealType === "buy_x_get_y" ? "Discount %" : "Amount (Rs.)"}
                  type="number"
                  value={form.value}
                  onChange={(e) => set("value", e.target.value)}
                  placeholder={dealType === "percentage" ? "35" : "500"}
                />
              )}

              <Select
                label="Apply To"
                value={form.scope}
                onChange={(e) => set("scope", e.target.value)}
                options={[
                  { value: "all", label: "All Products" },
                  { value: "category", label: "Specific Category" },
                  { value: "products", label: "Specific Products" },
                  { value: "combo", label: "Combo / Bundle" },
                ]}
              />

              <Input
                label="Minimum Order (Rs.)"
                type="number"
                value={form.minOrderRs}
                onChange={(e) => set("minOrderRs", e.target.value)}
                placeholder="0 = no minimum"
              />

              <Input
                label="Start Date & Time *"
                type="datetime-local"
                value={form.startsAt}
                onChange={(e) => set("startsAt", e.target.value)}
              />

              <Input
                label="End Date & Time"
                type="datetime-local"
                value={form.endsAt}
                onChange={(e) => set("endsAt", e.target.value)}
              />
            </div>

            {/* Auto-schedule notice */}
            <div className="flex items-start gap-3 bg-success/5 border border-success/20 rounded-xl p-3">
              <span className="text-lg shrink-0">🤖</span>
              <p className="text-xs text-text">
                <strong>Auto-scheduled:</strong> This deal will activate and deactivate automatically at the times you set. No manual toggling needed.
              </p>
              <span className="text-[10px] font-bold text-success bg-success/10 px-2 py-0.5 rounded-full shrink-0">AUTOMATED</span>
            </div>

            <div className="flex gap-3">
              <Button onClick={save} loading={saving} variant="primary" fullWidth>
                ⚡ Launch Deal
              </Button>
              <Button onClick={() => setOpen(false)} variant="secondary">Cancel</Button>
            </div>
          </div>
        )}
      </Modal>
    </>
  );
}
