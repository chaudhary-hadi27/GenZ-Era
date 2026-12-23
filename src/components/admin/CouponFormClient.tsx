"use client";

import { useState } from "react";
import { Dices, Pencil, Save, Ticket } from "lucide-react";
import { Modal } from "@/components/ui/Modal";
import { Button } from "@/components/ui/Button";
import { Input, Select } from "@/components/ui/Input";
import { shortId } from "@/lib/utils";

interface Coupon {
  id: string;
  code: string;
  type: string;
  value: number;
  minOrderInPaisa: number;
  usageLimit: number | null;
  perCustomerLimit: number;
  expiresAt: string | Date | null;
  isActive: boolean;
}

export function CouponFormClient({ coupon }: { coupon?: Coupon }) {
  const [open, setOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [success, setSuccess] = useState(false);

  const formatDatetimeLocal = (d?: string | Date | null) => {
    if (!d) return "";
    const date = new Date(d);
    const tzoffset = date.getTimezoneOffset() * 60000;
    const localISOTime = new Date(date.getTime() - tzoffset).toISOString().slice(0, 16);
    return localISOTime;
  };

  const [form, setForm] = useState({
    code: coupon?.code || "",
    type: coupon?.type || "percentage",
    value: coupon ? String(coupon.value) : "",
    minOrderRs: coupon ? String(coupon.minOrderInPaisa / 100) : "",
    usageLimit: coupon ? String(coupon.usageLimit ?? "") : "",
    perCustomerLimit: coupon ? String(coupon.perCustomerLimit) : "1",
    expiresAt: coupon ? formatDatetimeLocal(coupon.expiresAt) : "",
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
      const payload = {
        code: form.code.toUpperCase(),
        type: form.type,
        value: Number(form.value || 0),
        minOrderRs: Number(form.minOrderRs || 0),
        usageLimit: form.usageLimit ? Number(form.usageLimit) : null,
        perCustomerLimit: Number(form.perCustomerLimit || 1),
        expiresAt: form.expiresAt || null,
        isActive: coupon ? coupon.isActive : true,
      };

      const res = await fetch("/api/coupons", {
        method: coupon ? "PATCH" : "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(coupon ? { id: coupon.id, ...payload } : payload),
      });
      if (res.ok) {
        setSuccess(true);
        setTimeout(() => {
          setSuccess(false);
          setOpen(false);
          window.location.reload();
        }, 1500);
      }
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete() {
    if (!confirm("Are you sure you want to delete this coupon?")) return;
    setDeleting(true);
    try {
      const res = await fetch(`/api/coupons?id=${coupon!.id}`, {
        method: "DELETE",
      });
      if (res.ok) {
        setOpen(false);
        window.location.reload();
      }
    } finally {
      setDeleting(false);
    }
  }

  return (
    <>
      {coupon ? (
        <button
          onClick={() => setOpen(true)}
          className="text-xs text-brand hover:underline font-bold px-2.5 py-1 rounded bg-surface border border-border inline-flex items-center gap-1"
        >
          <Pencil className="w-3 h-3" /> Edit
        </button>
      ) : (
        <Button onClick={() => setOpen(true)} variant="secondary" size="md" className="inline-flex items-center gap-1.5">
          <Ticket className="w-4 h-4" /> New Coupon
        </Button>
      )}

      <Modal
        isOpen={open}
        onClose={() => setOpen(false)}
        title={coupon ? "Edit Coupon Details" : "Create Coupon Code"}
      >
        {success ? (
          <div className="text-center py-8">
            <Ticket className="w-10 h-10 text-accent mx-auto mb-3" />
            <p className="font-bold text-brand">
              {coupon ? "Coupon updated successfully!" : "Coupon created successfully!"}
            </p>
          </div>
        ) : (
          <div className="space-y-4">
            {/* Code field */}
            <div>
              <label className="label text-xs font-bold text-muted-fg">Coupon Code *</label>
              <div className="flex gap-2 mt-1">
                <input
                  value={form.code}
                  onChange={(e) => set("code", e.target.value.toUpperCase())}
                  placeholder="SUMMER25"
                  className="input flex-1 font-mono tracking-widest bg-surface border border-border px-3 py-2 rounded-xl text-sm w-full"
                />
                {!coupon && (
                  <Button onClick={generateCode} variant="secondary" size="sm" className="inline-flex items-center gap-1">
                    <Dices className="w-3.5 h-3.5" /> Random
                  </Button>
                )}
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

            <div className="flex gap-3 justify-between items-center pt-2">
              {coupon && (
                <Button
                  onClick={handleDelete}
                  loading={deleting}
                  variant="secondary"
                  className="text-danger border-danger/20 hover:bg-danger/10"
                >
                  Delete
                </Button>
              )}
              <div className="flex gap-3 flex-1 justify-end">
                <Button onClick={() => setOpen(false)} variant="secondary">
                  Cancel
                </Button>
                <Button onClick={save} loading={saving} variant="primary" className="inline-flex items-center gap-1.5">
                  {coupon ? "Save Changes" : (<><Save className="w-4 h-4" /> Create Coupon</>)}
                </Button>
              </div>
            </div>
          </div>
        )}
      </Modal>
    </>
  );
}
