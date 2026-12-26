"use client";

import { useCartStore } from "@/store/cartStore";
import { useUIStore } from "@/store/uiStore";

export interface BundleItemInput {
  productId: string;
  name: string;
  slug: string;
  priceInPaisa: number;
  imageUrl: string;
  selectedVariants?: Record<string, string>;
}

export function BundleAddToCartButton({
  items,
  label = "Add Bundle to Cart",
}: {
  items: BundleItemInput[];
  label?: string;
}) {
  const addItem = useCartStore((s) => s.addItem);
  const openCart = useUIStore((s) => s.openCart);

  function handleAddBundle() {
    if (items.length === 0) return;
    for (const item of items) {
      addItem({
        productId: item.productId,
        name: item.name,
        slug: item.slug,
        priceInPaisa: item.priceInPaisa,
        imageUrl: item.imageUrl,
        quantity: 1,
        selectedVariants: item.selectedVariants ?? {},
      });
    }
    openCart();
  }

  return (
    <button
      type="button"
      onClick={handleAddBundle}
      className="mt-3 w-full py-2.5 bg-brand text-white font-bold text-sm rounded-xl hover:bg-accent transition-colors cursor-pointer"
    >
      {label}
    </button>
  );
}
