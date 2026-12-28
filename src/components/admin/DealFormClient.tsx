"use client";

import { useState } from "react";
import { Bot, Clock, Crown, Gift, Globe, Package, Pencil, Percent, Rocket, Search, Tag, Truck, Zap, type LucideIcon } from "lucide-react";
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
  buyQuantity?: number | null;
  getQuantity?: number | null;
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
  const [productSearch, setProductSearch] = useState("");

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
    buyQuantity: deal?.buyQuantity ? String(deal.buyQuantity) : "2",
    getQuantity: deal?.getQuantity ? String(deal.getQuantity) : "1",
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
        buyQuantity: dealType === "buy_x_get_y" ? Math.max(1, Number(form.buyQuantity || 2)) : null,
        getQuantity: dealType === "buy_x_get_y" ? Math.max(1, Number(form.getQuantity || 1)) : null,
        scope: form.scope,
        minOrderInPaisa: Number(form.minOrderRs || 0) * 100,
        startsAt: new Date(form.startsAt).toISOString(),
        endsAt: form.endsAt ? new Date(form.endsAt).toISOString() : null,
        categoryId: form.scope === "category" ? form.categoryId || null : null,
        productIds: form.scope === "products" || form.scope === "combo" ? form.productIds : [],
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
              <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-2">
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

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="sm:col-span-2">
                <Input
                  label="Deal Name *"
                  value={form.name}
                  onChange={(e) => set("name", e.target.value)}
                  placeholder="e.g. Summer Flash Sale — 35% OFF Footwear"
                />
              </div>

              {dealType !== "free_shipping" && (
                <Input
                  label={
                    dealType === "bundle"
                      ? "Bundle Discount %"
                      : dealType === "percentage" || dealType === "buy_x_get_y"
                      ? "Discount %"
                      : "Amount (Rs.)"
                  }
                  type="number"
                  value={form.value}
                  onChange={(e) => set("value", e.target.value)}
                  placeholder={dealType === "buy_x_get_y" ? "100" : dealType === "bundle" ? "15" : dealType === "percentage" ? "35" : "500"}
                />
              )}

              {dealType === "buy_x_get_y" && (
                <>
                  <Input
                    label="Buy Quantity (X)"
                    type="number"
                    min={1}
                    value={form.buyQuantity}
                    onChange={(e) => set("buyQuantity", e.target.value)}
                    placeholder="2"
                  />
                  <Input
                    label="Get Quantity (Y)"
                    type="number"
                    min={1}
                    value={form.getQuantity}
                    onChange={(e) => set("getQuantity", e.target.value)}
                    placeholder="1"
                  />
                </>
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

              {(form.scope === "products" || form.scope === "combo") && (
                <div className="col-span-2 space-y-2">
                  <div className="flex items-center justify-between gap-2">
                    <label className="label text-xs font-bold text-muted-fg">
                      {form.scope === "combo" ? "Select Bundle / Combo Products *" : "Select Specific Products *"} ({form.productIds.length} selected)
                    </label>
                    {form.productIds.length > 0 && (
                      <button
                        type="button"
                        onClick={() => setForm((prev) => ({ ...prev, productIds: [] }))}
                        className="text-[11px] font-bold text-danger hover:underline"
                      >
                        Clear all
                      </button>
                    )}
                  </div>
                  <div className="relative">
                    <Search className="w-3.5 h-3.5 text-muted absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                    <input
                      type="text"
                      value={productSearch}
                      onChange={(e) => setProductSearch(e.target.value)}
                      placeholder="Search products to include in this deal…"
                      className="input w-full pl-8 py-1.5 text-xs"
                    />
                  </div>
                  <div className="max-h-44 overflow-y-auto border border-border rounded-xl p-2.5 bg-surface space-y-1">
                    {products
                      .filter((p) =>
                        p.name.toLowerCase().includes(productSearch.trim().toLowerCase())
                      )
                      .map((p) => {
                        const checked = form.productIds.includes(p.id);
                        return (
                          <label
                            key={p.id}
                            className={`flex items-center justify-between gap-2 text-xs font-semibold cursor-pointer p-1.5 rounded-lg transition-colors ${
                              checked ? "bg-accent/10 text-brand" : "text-text hover:bg-glass"
                            }`}
                          >
                            <span className="flex items-center gap-2 min-w-0">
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
                              <span className="truncate">{p.name}</span>
                            </span>
                            {checked && (
                              <span className="text-[10px] font-bold text-accent shrink-0">Included</span>
                            )}
                          </label>
                        );
                      })}
                  </div>
                </div>
              )}

              {/* Quick Schedule Presets */}
              <div className="col-span-2 space-y-2 pt-1">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="label text-xs font-bold text-muted-fg inline-flex items-center gap-1">
                    <Clock className="w-3.5 h-3.5 text-accent" />
                    Quick Schedule
                  </span>
                  <div className="flex flex-wrap gap-1.5">
                    {[
                      { label: "24 Hours", hours: 24 },
                      { label: "3 Days", hours: 72 },
                      { label: "7 Days", hours: 168 },
                      { label: "No End Date", hours: 0 },
                    ].map((preset) => (
                      <button
                        key={preset.label}
                        type="button"
                        onClick={() => {
                          const start = new Date();
                          const end = preset.hours > 0 ? new Date(start.getTime() + preset.hours * 3600000) : null;
                          setForm((prev) => ({
                            ...prev,
                            startsAt: formatDatetimeLocal(start),
                            endsAt: end ? formatDatetimeLocal(end) : "",
                          }));
                        }}
                        className="px-2.5 py-1 rounded-lg border border-border bg-surface hover:border-accent text-[11px] font-semibold text-text transition-colors"
                      >
                        {preset.label}
                      </button>
                    ))}
                  </div>
                </div>
              </div>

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

              {/* Audience Selector */}
              <div className="col-span-2 grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => set("proOnly", false)}
                  className={`p-3 rounded-xl border text-left transition-all flex items-start gap-2.5 ${
                    !form.proOnly
                      ? "border-accent bg-accent/5"
                      : "border-border bg-surface opacity-75 hover:opacity-100"
                  }`}
                >
                  <Globe className="w-4 h-4 text-accent shrink-0 mt-0.5" />
                  <div>
                    <div className="text-xs font-bold text-brand">Everyone (Deals Page)</div>
                    <div className="text-[10px] text-muted">Shown publicly on the Deals page</div>
                  </div>
                </button>
                <button
                  type="button"
                  onClick={() => set("proOnly", true)}
                  className={`p-3 rounded-xl border text-left transition-all flex items-start gap-2.5 ${
                    form.proOnly
                      ? "border-amber-500 bg-amber-50/70"
                      : "border-border bg-surface opacity-75 hover:opacity-100"
                  }`}
                >
                  <Crown className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
                  <div>
                    <div className="text-xs font-bold text-brand">Inner Circle Pro Only</div>
                    <div className="text-[10px] text-muted">Hidden from non-Pro users</div>
                  </div>
                </button>
              </div>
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
