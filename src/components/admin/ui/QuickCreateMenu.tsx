"use client";

import { useState, useRef, useEffect } from "react";
import { useRouter } from "next/navigation";
import { Package, Plus, ShoppingBag, Tag } from "lucide-react";
import { Button } from "@/components/ui/Button";

export function QuickCreateMenu() {
  const [open, setOpen] = useState(false);
  const router = useRouter();
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const onDocClick = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    document.addEventListener("mousedown", onDocClick);
    return () => document.removeEventListener("mousedown", onDocClick);
  }, []);

  function navigate(href: string) {
    setOpen(false);
    router.push(href);
  }

  return (
    <div ref={ref} className="relative">
      <Button type="button" variant="primary" size="sm" onClick={() => setOpen((p) => !p)}>
        <Plus className="w-4 h-4" strokeWidth={2} />
        <span>New</span>
      </Button>

      {open && (
        <div className="absolute right-0 mt-2 w-48 bg-surface border border-border rounded-xl shadow-xl py-1.5 z-50">
          <button
            type="button"
            onClick={() => navigate("/admin/records?new=order")}
            className="w-full text-left px-3.5 py-2 text-xs font-semibold hover:bg-glass flex items-center gap-2.5"
          >
            <ShoppingBag className="w-3.5 h-3.5 text-accent" />
            <span>New Order</span>
          </button>
          <button
            type="button"
            onClick={() => navigate("/admin/products?new=product")}
            className="w-full text-left px-3.5 py-2 text-xs font-semibold hover:bg-glass flex items-center gap-2.5"
          >
            <Package className="w-3.5 h-3.5 text-accent" />
            <span>New Product</span>
          </button>
          <button
            type="button"
            onClick={() => navigate("/admin/deals?new=coupon")}
            className="w-full text-left px-3.5 py-2 text-xs font-semibold hover:bg-glass flex items-center gap-2.5"
          >
            <Tag className="w-3.5 h-3.5 text-accent" />
            <span>New Coupon</span>
          </button>
        </div>
      )}
    </div>
  );
}
