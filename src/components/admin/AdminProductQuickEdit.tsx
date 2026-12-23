"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Check, Pencil, X } from "lucide-react";
import { formatPrice } from "@/lib/utils";
import { ConfirmDialog } from "@/components/admin/ui/ConfirmDialog";

interface AdminProductQuickEditProps {
  productId: string;
  productName?: string;
  initialPricePaisa: number;
  initialStock: number;
  trackStock?: boolean;
}

export function AdminProductQuickEdit({
  productId,
  productName = "this product",
  initialPricePaisa,
  initialStock,
  trackStock = true,
}: AdminProductQuickEditProps) {
  const router = useRouter();
  const [editing, setEditing] = useState(false);
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [priceRs, setPriceRs] = useState(String(initialPricePaisa / 100));
  const [stock, setStock] = useState(String(initialStock));
  const [saving, setSaving] = useState(false);
  const [status, setStatus] = useState<"idle" | "saved" | "error">("idle");

  const parsedPrice = Number(priceRs);
  const parsedStock = Number(stock);
  const dirty =
    parsedPrice !== initialPricePaisa / 100 ||
    (trackStock && parsedStock !== initialStock);

  function handleCancel() {
    setPriceRs(String(initialPricePaisa / 100));
    setStock(String(initialStock));
    setEditing(false);
    setStatus("idle");
  }

  function requestSave() {
    if (
      !Number.isFinite(parsedPrice) ||
      parsedPrice <= 0 ||
      (trackStock && (!Number.isInteger(parsedStock) || parsedStock < 0))
    ) {
      setStatus("error");
      return;
    }
    if (!dirty) {
      setEditing(false);
      return;
    }
    setConfirmOpen(true);
  }

  async function confirmSave() {
    setSaving(true);
    setStatus("idle");
    try {
      const payload: { priceRs: number; stock?: number } = { priceRs: parsedPrice };
      if (trackStock) payload.stock = parsedStock;

      const res = await fetch(`/api/products/${productId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      if (!res.ok) {
        setStatus("error");
        return;
      }
      setConfirmOpen(false);
      setEditing(false);
      setStatus("saved");
      router.refresh();
      setTimeout(() => setStatus("idle"), 2000);
    } catch {
      setStatus("error");
    } finally {
      setSaving(false);
    }
  }

  if (!editing) {
    return (
      <div className="flex items-center gap-2">
        <div className="text-xs">
          <span className="font-bold text-text">{formatPrice(initialPricePaisa)}</span>
          <span className="text-muted mx-1.5">·</span>
          {trackStock ? (
            <span
              className={`font-semibold ${
                initialStock <= 0
                  ? "text-danger"
                  : initialStock <= 5
                  ? "text-amber-600"
                  : "text-muted"
              }`}
            >
              Qty: {initialStock}
            </span>
          ) : (
            <span className="text-[11px] font-semibold text-muted">Unlimited</span>
          )}
        </div>
        <button
          type="button"
          onClick={() => {
            setPriceRs(String(initialPricePaisa / 100));
            setStock(String(initialStock));
            setEditing(true);
            setStatus("idle");
          }}
          title="Edit price & stock"
          aria-label="Edit price and stock"
          className="w-7 h-7 rounded-lg border border-border bg-surface text-muted hover:text-accent hover:border-accent/40 flex items-center justify-center transition-colors"
        >
          <Pencil className="w-3.5 h-3.5" />
        </button>
        {status === "saved" && (
          <span className="inline-flex items-center gap-0.5 text-[11px] text-success font-bold">
            <Check className="w-3.5 h-3.5" />
          </span>
        )}
      </div>
    );
  }

  return (
    <>
      <div className="flex items-center gap-1.5 flex-wrap">
        <div className="flex items-center gap-1">
          <span className="text-[10px] text-muted">Rs.</span>
          <input
            type="number"
            min={1}
            step="1"
            value={priceRs}
            onChange={(e) => setPriceRs(e.target.value)}
            aria-label="Quick edit price"
            className="w-20 px-2 py-1 text-xs font-bold rounded-lg border border-accent/50 bg-surface text-text outline-none"
          />
        </div>
        {trackStock && (
          <div className="flex items-center gap-1">
            <span className="text-[10px] text-muted">Qty</span>
            <input
              type="number"
              min={0}
              step="1"
              value={stock}
              onChange={(e) => setStock(e.target.value)}
              aria-label="Quick edit stock"
              className="w-16 px-2 py-1 text-xs font-bold rounded-lg border border-accent/50 bg-surface text-text outline-none"
            />
          </div>
        )}
        <button
          type="button"
          onClick={requestSave}
          disabled={saving}
          title="Save changes"
          aria-label="Save changes"
          className="w-7 h-7 rounded-lg bg-accent text-white flex items-center justify-center disabled:opacity-50"
        >
          <Check className="w-3.5 h-3.5" />
        </button>
        <button
          type="button"
          onClick={handleCancel}
          disabled={saving}
          title="Cancel edit"
          aria-label="Cancel edit"
          className="w-7 h-7 rounded-lg border border-border bg-surface text-muted hover:text-text flex items-center justify-center"
        >
          <X className="w-3.5 h-3.5" />
        </button>
        {status === "error" && (
          <span className="text-[11px] text-danger font-semibold">Invalid value</span>
        )}
      </div>

      <ConfirmDialog
        open={confirmOpen}
        title="Confirm Price & Stock Update"
        description={`Update ${productName}: Price ${formatPrice(initialPricePaisa)} → Rs. ${parsedPrice.toLocaleString()}${
          trackStock ? ` · Stock ${initialStock} → ${parsedStock}` : ""
        }?`}
        confirmLabel={saving ? "Saving…" : "Confirm Update"}
        onConfirm={confirmSave}
        onCancel={() => setConfirmOpen(false)}
      />
    </>
  );
}
