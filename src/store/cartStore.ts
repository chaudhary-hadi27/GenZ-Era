"use client";

import { create } from "zustand";
import { persist } from "zustand/middleware";

export type CartItem = {
  productId: string;
  name: string;
  slug: string;
  imageUrl: string;
  priceInPaisa: number;
  quantity: number;
  selectedVariants: Record<string, string>; // {size: 'L', color: 'Red'}
};

type CartStore = {
  items: CartItem[];
  couponCode: string;
  couponDiscountPaisa: number;

  // Actions
  addItem: (item: CartItem) => void;
  removeItem: (productId: string, variants?: Record<string, string>) => void;
  updateQuantity: (productId: string, quantity: number, variants?: Record<string, string>) => void;
  clearCart: () => void;
  setCoupon: (code: string, discountPaisa: number) => void;
  removeCoupon: () => void;

  // Computed (functions since zustand doesn't support derived state directly)
  getTotalItems: () => number;
  getSubtotalPaisa: () => number;
  getTotalPaisa: () => number;
};

/** Generate a stable key for a cart item (product + variant combination) */
function itemKey(productId: string, variants?: Record<string, string>): string {
  if (!variants || Object.keys(variants).length === 0) return productId;
  const sorted = Object.entries(variants)
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([k, v]) => `${k}:${v}`)
    .join("|");
  return `${productId}__${sorted}`;
}

export const useCartStore = create<CartStore>()(
  persist(
    (set, get) => ({
      items: [],
      couponCode: "",
      couponDiscountPaisa: 0,

      addItem: (item) => {
        const key = itemKey(item.productId, item.selectedVariants);
        set((state) => {
          const existing = state.items.findIndex(
            (i) => itemKey(i.productId, i.selectedVariants) === key
          );
          if (existing >= 0) {
            const updated = [...state.items];
            updated[existing] = {
              ...updated[existing],
              quantity: updated[existing].quantity + item.quantity,
            };
            return { items: updated };
          }
          return { items: [...state.items, item] };
        });
      },

      removeItem: (productId, variants) => {
        const key = itemKey(productId, variants);
        set((state) => ({
          items: state.items.filter(
            (i) => itemKey(i.productId, i.selectedVariants) !== key
          ),
        }));
      },

      updateQuantity: (productId, quantity, variants) => {
        const key = itemKey(productId, variants);
        if (quantity <= 0) {
          get().removeItem(productId, variants);
          return;
        }
        set((state) => ({
          items: state.items.map((i) =>
            itemKey(i.productId, i.selectedVariants) === key
              ? { ...i, quantity }
              : i
          ),
        }));
      },

      clearCart: () => set({ items: [], couponCode: "", couponDiscountPaisa: 0 }),

      setCoupon: (code, discountPaisa) =>
        set({ couponCode: code, couponDiscountPaisa: discountPaisa }),

      removeCoupon: () => set({ couponCode: "", couponDiscountPaisa: 0 }),

      getTotalItems: () => get().items.reduce((sum, i) => sum + i.quantity, 0),

      getSubtotalPaisa: () =>
        get().items.reduce((sum, i) => sum + i.priceInPaisa * i.quantity, 0),

      getTotalPaisa: () => {
        const subtotal = get().getSubtotalPaisa();
        return Math.max(0, subtotal - get().couponDiscountPaisa);
      },
    }),
    {
      name: "shopos-cart",
      // Only persist items and coupon — not derived values
      partialize: (state) => ({
        items: state.items,
        couponCode: state.couponCode,
        couponDiscountPaisa: state.couponDiscountPaisa,
      }),
    }
  )
);
