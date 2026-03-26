"use client";

import { useState } from "react";
import { useCartStore } from "@/store/cartStore";
import { useUIStore } from "@/store/uiStore";
import { useAnalytics } from "@/hooks/useAnalytics";
import { cn } from "@/lib/utils";

interface Props {
  product: {
    id: string;
    name: string;
    slug: string;
    priceInPaisa: number;
    imageUrl: string;
  };
  selectedVariants?: Record<string, string>;
  quantity?: number;
  disabled?: boolean;
  size?: "sm" | "md" | "lg";
  fullWidth?: boolean;
  className?: string;
}

export function AddToCartButton({
  product,
  selectedVariants = {},
  quantity = 1,
  disabled = false,
  size = "md",
  fullWidth = true,
  className,
}: Props) {
  const [added, setAdded] = useState(false);
  const addItem = useCartStore((s) => s.addItem);
  const openCart = useUIStore((s) => s.openCart);
  const { track } = useAnalytics();

  const sizeClasses = {
    sm: "px-3 py-2 text-xs rounded-lg",
    md: "px-4 py-2.5 text-sm rounded-xl",
    lg: "px-6 py-3.5 text-base rounded-xl",
  };

  function handleAdd() {
    if (disabled || added) return;

    addItem({
      productId: product.id,
      name: product.name,
      slug: product.slug,
      imageUrl: product.imageUrl,
      priceInPaisa: product.priceInPaisa,
      quantity,
      selectedVariants,
    });

    track({ eventType: "add_to_cart", productId: product.id });

    setAdded(true);
    setTimeout(() => {
      setAdded(false);
      openCart();
    }, 1200);
  }

  return (
    <button
      onClick={handleAdd}
      disabled={disabled}
      className={cn(
        "inline-flex items-center justify-center gap-2 font-bold transition-all duration-300",
        "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent/50",
        sizeClasses[size],
        fullWidth && "w-full",
        added
          ? "bg-success text-white scale-105 shadow-md shadow-success/30"
          : disabled
          ? "bg-surface text-muted cursor-not-allowed"
          : "bg-brand text-white hover:bg-accent hover:-translate-y-0.5 hover:shadow-lg active:scale-95 active:shadow-sm",
        className
      )}
    >
      {added ? "✓ Added to Cart!" : disabled ? "Out of Stock" : "🛒 Add to Cart"}
    </button>
  );
}
