"use client";

import { useState } from "react";
import { Bot, Crown, Gift, Package, Pencil, Percent, Rocket, Tag, Truck, Zap, type LucideIcon } from "lucide-react";
import { Modal } from "@/components/ui/Modal";
import { Button } from "@/components/ui/Button";
import { Input, Select } from "@/components/ui/Input";
import { cn } from "@/lib/utils";

const DEAL_TYPES: Array<{ value: string; label: string; icon: LucideIcon; desc: string }> = [
  { value: "percentage", label: "% Discount", icon: Percent, desc: "e.g. 20% OFF" },
  { value: "fixed", label: "Fixed Amount Off", icon: Tag, desc: "e.g. Rs. 500 OFF" },
  { value: "buy_x_get_y", label: "Buy X Get Y", icon: Gift, desc: "e.g. Buy 2 Get 1 Free" },
  { value: "bundle", label: "Bundle / Combo", icon: Package, desc: "Link products together" },
  { value: "free_shipping", label: "Free Shipping", icon: Truck, desc: "On qualifying orders" },
];

interface Deal {
  id: string;
  name: string;
  type: string;
  scope: string;
  value: number;
  minOrderInPaisa: number;
  startsAt: string | Date;
  endsAt: string | Date | null;
  categoryId: string | null;
  productIds: string[] | null;
  isActive: boolean;
  proOnly?: boolean;
}

interface Category {
  id: string;
  name: string;
}

interface Product {
  id: string;
  name: string;
}

export function DealFormClient({
  deal,
  categories = [],
  products = [],
}: {
  deal?: Deal;
  categories?: Category[];
  products?: Product[];
}) {
  const [open, setOpen] = useState(false);
  const [dealType, setDealType] = useState(deal?.type || "percentage");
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
    name: deal?.name || "",
    value: deal ? String(deal.type === "fixed" ? deal.value / 100 : deal.value) : "",
    scope: deal?.scope || "all",
    minOrderRs: deal ? String(deal.minOrderInPaisa / 100) : "",
    startsAt: deal ? formatDatetimeLocal(deal.startsAt) : "",
    endsAt: deal ? formatDatetimeLocal(deal.endsAt) : "",
    categoryId: deal?.categoryId || "",
    productIds: deal?.productIds || [],
    proOnly: Boolean(deal?.proOnly),
  });

  function set(k: string, v: string | string[] | boolean) {
    setForm((prev) => ({ ...prev, [k]: v }));
  }

  async function save() {
    if (!form.name || !form.startsAt) return;
    setSaving(true);
    try {
      const payload = {
        name: form.name,
        type: dealType,
        value: Number(form.value) * (dealType === "fixed" ? 100 : 1), // fixed → paisa
        scope: form.scope,
        minOrderInPaisa: Number(form.minOrderRs || 0) * 100,
        startsAt: new Date(form.startsAt).toISOString(),
        endsAt: form.endsAt ? new Date(form.endsAt).toISOString() : null,
        categoryId: form.scope === "category" ? form.categoryId || null : null,
        productIds: form.scope === "products" ? form.productIds : [],
        isActive: deal ? deal.isActive : true,
        proOnly: form.proOnly,
      };

      const res = await fetch("/api/deals", {
        method: deal ? "PATCH" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(deal ? { id: deal.id, ...payload } : payload),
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
    if (!confirm("Are you sure you want to delete this deal?")) return;
    setDeleting(true);
    try {
      const res = await fetch(`/api/deals?id=${deal!.id}`, {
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
      {deal ? (
        <button
          onClick={() => setOpen(true)}
          className="text-xs text-brand hover:underline font-bold px-2.5 py-1 rounded bg-surface border border-border inline-flex items-center gap-1"
        >
          <Pencil className="w-3 h-3" /> Edit
        </button>
      ) : (
        <Button onClick={() => setOpen(true)} variant="primary" size="md" className="inline-flex items-center gap-1.5">
          <Zap className="w-4 h-4" /> New Deal
        </Button>
      )}

      <Modal
        isOpen={open}
        onClose={() => setOpen(false)}
        title={deal ? "Edit Deal Details" : "Create New Deal"}
        size="lg"
      >
        {success ? (
          <div className="text-center py-8">
            <Rocket className="w-10 h-10 text-accent mx-auto mb-3" />
            <p className="font-bold text-brand">
              {deal ? "Deal updated successfully!" : "Deal created! It will activate automatically on schedule."}
            </p>
          </div>
        ) : (
          <div className="space-y-5">
            {/* Deal type cards */}
            <div>
              <p className="label mb-2">Deal Type</p>
              <div className="grid grid-cols-3 gap-2 sm:grid-cols-5">
                {DEAL_TYPES.map((t) => {
                  const Icon = t.icon;
                  return (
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
                      <Icon className="w-5 h-5 mb-1.5 text-accent" />
                      <span className="text-xs font-bold text-text">{t.label}</span>
                      <span className="text-[10px] text-muted mt-0.5 hidden sm:block">{t.desc}</span>
                    </button>
                  );
                })}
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

              {form.scope === "category" && (
                <div className="col-span-2">
                  <label className="label text-xs font-bold text-muted-fg">Select Category *</label>
                  <select
                    className="select mt-1 w-full border border-border p-2 rounded-xl text-sm bg-surface"
                    value={form.categoryId}
                    onChange={(e) => set("categoryId", e.target.value)}
                  >
                    <option value="">-- Choose Category --</option>
                    {categories.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.name}
                      </option>
                    ))}
                  </select>
                </div>
              )}

              {form.scope === "products" && (
                <div className="col-span-2 space-y-2">
                  <label className="label text-xs font-bold text-muted-fg">Select Products *</label>
                  <div className="max-h-40 overflow-y-auto border border-border rounded-xl p-3 bg-surface space-y-2">
                    {products.map((p) => {
                      const checked = form.productIds.includes(p.id);
                      return (
                        <label
                          key={p.id}
                          className="flex items-center gap-2 text-xs font-semibold text-text cursor-pointer hover:bg-muted/30 p-1 rounded"
                        >
                          <input
                            type="checkbox"
                            checked={checked}
                            onChange={(e) => {
                              if (e.target.checked) {
                                setForm((prev) => ({ ...prev, productIds: [...prev.productIds, p.id] }));
                              } else {
                                setForm((prev) => ({
                                  ...prev,
                                  productIds: prev.productIds.filter((id) => id !== p.id),
                                }));
                              }
                            }}
                          />
                          {p.name}
                        </label>
                      );
                    })}
                  </div>
                </div>
              )}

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

              <label className="col-span-2 flex items-center justify-between gap-3 p-3 rounded-xl border border-amber-300/60 bg-amber-50/60 cursor-pointer">
                <div className="flex items-center gap-2.5">
                  <Crown className="w-4 h-4 text-amber-600 shrink-0" />
                  <div>
                    <span className="text-xs font-bold text-brand block">
                      Pro Members Only (Inner Circle Deal)
                    </span>
                    <span className="text-[11px] text-muted">
                      Only active Pro members receive this discount (e.g. 50% OFF VIP drop).
                    </span>
                  </div>
                </div>
                <input
                  type="checkbox"
                  checked={form.proOnly}
                  onChange={(e) => set("proOnly", e.target.checked)}
                  className="w-4 h-4 accent-amber-600 rounded"
                />
              </label>
            </div>

            {/* Auto-schedule notice */}
            <div className="flex items-start gap-3 bg-success/5 border border-success/20 rounded-xl p-3">
              <Bot className="w-5 h-5 text-success shrink-0 mt-0.5" />
              <p className="text-xs text-text">
                <strong>Auto-scheduled:</strong> This deal will activate and deactivate automatically at the times you
                set. No manual toggling needed.
              </p>
              <span className="text-[10px] font-bold text-success bg-success/10 px-2 py-0.5 rounded-full shrink-0">
                AUTOMATED
              </span>
            </div>

            <div className="flex gap-3 justify-between items-center">
              {deal && (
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
                  {deal ? "Save Changes" : (<><Zap className="w-4 h-4" /> Launch Deal</>)}
                </Button>
              </div>
            </div>
          </div>
        )}
      </Modal>
    </>
  );
}
