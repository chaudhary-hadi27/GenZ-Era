"use client";

import { useState } from "react";
import { Modal } from "@/components/ui/Modal";
import { Button } from "@/components/ui/Button";
import { Input, Select } from "@/components/ui/Input";
import { shortId } from "@/lib/utils";

export function CouponFormClient() {
  const [open, setOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const [success, setSuccess] = useState(false);
  const [form, setForm] = useState({
    code: "",
    type: "percentage",
    value: "",
    minOrderRs: "",
    usageLimit: "",
    perCustomerLimit: "1",
    expiresAt: "",
  });

  function set(k: string, v: string) {
    setForm((p) => ({ ...p, [k]: v }));
  }

  function generateCode() {
    set("code", shortId(6).toUpperCase());
  }

  async function save() {
    if (!form.code) return;
    setSaving(true);
    try {
      const res = await fetch("/api/coupons", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          code: form.code.toUpperCase(),
          type: form.type,
          value: Number(form.value || 0),
          minOrderRs: Number(form.minOrderRs || 0),
          usageLimit: form.usageLimit ? Number(form.usageLimit) : null,
          perCustomerLimit: Number(form.perCustomerLimit || 1),
          expiresAt: form.expiresAt || null,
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
      <Button onClick={() => setOpen(true)} variant="secondary" size="md">
        🎟️ New Coupon
      </Button>

      <Modal isOpen={open} onClose={() => setOpen(false)} title="Create Coupon Code">
        {success ? (
          <div className="text-center py-8">
            <div className="text-4xl mb-3">🎟️</div>
            <p className="font-bold text-brand">Coupon created successfully!</p>
          </div>
        ) : (
          <div className="space-y-4">
            {/* Code field */}
            <div>
              <label className="label">Coupon Code *</label>
              <div className="flex gap-2">
                <input
                  value={form.code}
                  onChange={(e) => set("code", e.target.value.toUpperCase())}
                  placeholder="SUMMER25"
                  className="input flex-1 font-mono tracking-widest"
                />
                <Button onClick={generateCode} variant="secondary" size="sm">
                  🎲 Random
                </Button>
              </div>
            </div>

            <Select
              label="Coupon Type"
              value={form.type}
              onChange={(e) => set("type", e.target.value)}
              options={[
                { value: "percentage", label: "Percentage Off" },
                { value: "fixed", label: "Fixed Amount Off" },
                { value: "free_shipping", label: "Free Shipping" },
                { value: "first_order", label: "First Order Only" },
                { value: "pro_only", label: "Pro Member Exclusive" },
              ]}
            />

            {form.type !== "free_shipping" && (
              <Input
                label={form.type === "percentage" || form.type === "first_order" ? "Discount %" : "Amount (Rs.)"}
                type="number"
                value={form.value}
                onChange={(e) => set("value", e.target.value)}
                placeholder={form.type === "percentage" ? "25" : "500"}
              />
            )}

            <div className="grid grid-cols-2 gap-4">
              <Input
                label="Min Order (Rs.)"
                type="number"
                value={form.minOrderRs}
                onChange={(e) => set("minOrderRs", e.target.value)}
                placeholder="0"
              />
              <Input
                label="Total Usage Limit"
                type="number"
                value={form.usageLimit}
                onChange={(e) => set("usageLimit", e.target.value)}
                placeholder="∞ (blank = unlimited)"
              />
              <Input
                label="Per Customer Limit"
                type="number"
                value={form.perCustomerLimit}
                onChange={(e) => set("perCustomerLimit", e.target.value)}
                placeholder="1"
              />
              <Input
                label="Expires At"
                type="datetime-local"
                value={form.expiresAt}
                onChange={(e) => set("expiresAt", e.target.value)}
              />
            </div>

            <div className="flex gap-3 pt-1">
              <Button onClick={save} loading={saving} variant="primary" fullWidth>
                💾 Create Coupon
              </Button>
              <Button onClick={() => setOpen(false)} variant="secondary">Cancel</Button>
            </div>
          </div>
        )}
      </Modal>
    </>
  );
}
