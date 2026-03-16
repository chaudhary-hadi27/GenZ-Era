"use client";

import { useState, useEffect } from "react";
import { Modal } from "@/components/ui/Modal";
import { Button } from "@/components/ui/Button";
import { Input, Select } from "@/components/ui/Input";

type Product = { id: string; name: string; priceInPaisa: number };

export function ManualOrderClient() {
  const [open, setOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const [success, setSuccess] = useState(false);
  const [products, setProducts] = useState<Product[]>([]);

  const [form, setForm] = useState({
    customerName: "",
    phone: "",
    address: "",
    city: "",
    province: "Punjab",
    productId: "",
    quantity: "1",
    paymentMethod: "cod",
    source: "whatsapp",
    notes: "",
  });

  useEffect(() => {
    if (!open) return;
    fetch("/api/products?limit=100")
      .then((r) => r.json())
      .then((d) => setProducts(d.products ?? []));
  }, [open]);

  function set(k: string, v: string) {
    setForm((p) => ({ ...p, [k]: v }));
  }

  async function save() {
    const product = products.find((p) => p.id === form.productId);
    if (!product || !form.customerName || !form.phone) return;
    setSaving(true);
    try {
      const res = await fetch("/api/orders", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          items: [{
            productId: product.id,
            quantity: Number(form.quantity),
            selectedVariants: {},
          }],
          shippingAddress: {
            name: form.customerName,
            phone: form.phone,
            address: form.address || "—",
            city: form.city || "—",
            province: form.province,
          },
          paymentMethod: form.paymentMethod,
          source: form.source,
          notes: form.notes,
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
        📝 Add Manual Order
      </Button>

      <Modal isOpen={open} onClose={() => setOpen(false)} title="Add Manual Order" size="lg">
        {success ? (
          <div className="text-center py-8">
            <div className="text-4xl mb-3">✅</div>
            <p className="font-bold text-brand">Order added to records!</p>
          </div>
        ) : (
          <div className="space-y-4">
            <div className="bg-amber-50 border border-amber-200 rounded-xl px-4 py-3 text-xs text-amber-700 font-medium">
              💬 For orders received via WhatsApp, Instagram DM, or phone calls — add them here to keep all records in one place.
            </div>

            <div className="grid grid-cols-2 gap-4">
              <Input label="Customer Name *" value={form.customerName} onChange={(e) => set("customerName", e.target.value)} placeholder="Muhammad Ahmed" />
              <Input label="Phone Number *" value={form.phone} onChange={(e) => set("phone", e.target.value)} placeholder="03XX-XXXXXXX" />
              <Input label="Address" value={form.address} onChange={(e) => set("address", e.target.value)} placeholder="Street address" />
              <Input label="City" value={form.city} onChange={(e) => set("city", e.target.value)} placeholder="Lahore" />

              <Select
                label="Product *"
                value={form.productId}
                onChange={(e) => set("productId", e.target.value)}
                options={[
                  { value: "", label: "Select product…" },
                  ...products.map((p) => ({
                    value: p.id,
                    label: `${p.name} — Rs. ${(p.priceInPaisa / 100).toLocaleString("en-PK")}`,
                  })),
                ]}
              />

              <Input label="Quantity" type="number" min="1" value={form.quantity} onChange={(e) => set("quantity", e.target.value)} />

              <Select
                label="Payment Method"
                value={form.paymentMethod}
                onChange={(e) => set("paymentMethod", e.target.value)}
                options={[
                  { value: "cod", label: "Cash on Delivery" },
                  { value: "jazzcash", label: "JazzCash" },
                  { value: "easypaisa", label: "EasyPaisa" },
                  { value: "bank_transfer", label: "Bank Transfer" },
                ]}
              />

              <Select
                label="Order Source"
                value={form.source}
                onChange={(e) => set("source", e.target.value)}
                options={[
                  { value: "whatsapp", label: "WhatsApp" },
                  { value: "instagram", label: "Instagram DM" },
                  { value: "facebook", label: "Facebook" },
                  { value: "phone", label: "Phone Call" },
                  { value: "walkin", label: "Walk-in" },
                ]}
              />

              <div className="col-span-2">
                <Input label="Notes" value={form.notes} onChange={(e) => set("notes", e.target.value)} placeholder="Any special instructions or remarks…" />
              </div>
            </div>

            <div className="flex gap-3">
              <Button onClick={save} loading={saving} variant="primary" fullWidth disabled={!form.productId || !form.customerName}>
                💾 Save Order
              </Button>
              <Button onClick={() => setOpen(false)} variant="secondary">Cancel</Button>
            </div>
          </div>
        )}
      </Modal>
    </>
  );
}
