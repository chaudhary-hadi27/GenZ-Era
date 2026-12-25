"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Package, Tag } from "lucide-react";

export function CatalogSectionTabs() {
  const pathname = usePathname();
  const isProducts = pathname.startsWith("/admin/products");
  const isDeals = pathname.startsWith("/admin/deals");

  return (
    <div className="inline-flex items-center gap-1 p-1 rounded-xl bg-glass border border-border mb-4">
      <Link
        href="/admin/products"
        className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg text-xs font-bold transition-all duration-200 ubuntu-smooth ${
          isProducts
            ? "bg-brand text-white shadow-sm"
            : "text-muted hover:text-brand hover:bg-surface"
        }`}
      >
        <Package className="w-3.5 h-3.5" />
        <span>Products</span>
      </Link>
      <Link
        href="/admin/deals"
        className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg text-xs font-bold transition-all duration-200 ubuntu-smooth ${
          isDeals
            ? "bg-brand text-white shadow-sm"
            : "text-muted hover:text-brand hover:bg-surface"
        }`}
      >
        <Tag className="w-3.5 h-3.5" />
        <span>Deals &amp; Coupons</span>
      </Link>
    </div>
  );
}
