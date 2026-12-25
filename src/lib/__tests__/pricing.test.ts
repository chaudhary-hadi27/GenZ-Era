import { describe, expect, it, vi } from "vitest";

// Mock the DB module so importing query helpers never touches DATABASE_URL.
vi.mock("@/lib/db/index", () => ({
  db: {},
}));

import { applyCoupon, applyDeal, paisaToRs, rsToPaisa } from "@/lib/db/queries";
import type { coupons, deals } from "@/lib/db/schema";
import { discountPercent, formatPrice } from "@/lib/utils";

type Deal = typeof deals.$inferSelect;
type Coupon = typeof coupons.$inferSelect;

function makeDeal(overrides: Partial<Deal> = {}): Deal {
  return {
    id: "deal-1",
    name: "Test Deal",
    type: "percentage",
    scope: "all",
    value: 10,
    buyQuantity: null,
    getQuantity: null,
    minOrderInPaisa: 0,
    categoryId: null,
    productIds: [],
    startsAt: new Date("2026-01-01T00:00:00Z"),
    endsAt: null,
    isActive: true,
    proOnly: false,
    revenueGenerated: 0,
    createdAt: new Date("2026-01-01T00:00:00Z"),
    deletedAt: null,
    ...overrides,
  };
}

function makeCoupon(overrides: Partial<Coupon> = {}): Coupon {
  return {
    id: "coupon-1",
    code: "SAVE10",
    type: "percentage",
    value: 10,
    minOrderInPaisa: 0,
    usageLimit: null,
    usedCount: 0,
    perCustomerLimit: 1,
    expiresAt: null,
    isActive: true,
    createdAt: new Date("2026-01-01T00:00:00Z"),
    deletedAt: null,
    ...overrides,
  };
}

describe("price helpers", () => {
  it("converts between rupees and paisa", () => {
    expect(rsToPaisa(7800)).toBe(780000);
    expect(rsToPaisa(19.99)).toBe(1999);
    expect(paisaToRs(780000)).toBe("7,800");
    expect(paisaToRs(0)).toBe("0");
  });

  it("formats paisa as Rs. price string", () => {
    expect(formatPrice(780000)).toBe("Rs. 7,800");
    expect(formatPrice(500)).toBe("Rs. 5");
  });

  it("calculates discount percentage", () => {
    expect(discountPercent(10000, 7500)).toBe(25);
    expect(discountPercent(10000, 10000)).toBe(0);
    expect(discountPercent(10000, 12000)).toBe(0);
    expect(discountPercent(0, 500)).toBe(0);
  });
});

describe("applyDeal", () => {
  it("applies a percentage deal and rounds to nearest paisa", () => {
    const deal = makeDeal({ type: "percentage", value: 15 });
    expect(applyDeal(10000, deal)).toBe(8500);
    expect(applyDeal(999, deal)).toBe(849);
  });

  it("applies a fixed deal and clamps at 0", () => {
    const deal = makeDeal({ type: "fixed", value: 5000 });
    expect(applyDeal(12000, deal)).toBe(7000);
    expect(applyDeal(3000, deal)).toBe(0);
  });

  it("returns original price for non-price deal types", () => {
    const deal = makeDeal({ type: "buy_x_get_y", value: 0 });
    expect(applyDeal(10000, deal)).toBe(10000);
  });
});

describe("applyCoupon", () => {
  it("calculates discount for percentage and first_order coupons", () => {
    expect(applyCoupon(50000, makeCoupon({ type: "percentage", value: 20 }))).toBe(10000);
    expect(applyCoupon(50000, makeCoupon({ type: "first_order", value: 15 }))).toBe(7500);
  });

  it("caps fixed coupon discount at the subtotal", () => {
    const coupon = makeCoupon({ type: "fixed", value: 15000 });
    expect(applyCoupon(50000, coupon)).toBe(15000);
    expect(applyCoupon(10000, coupon)).toBe(10000);
  });

  it("returns 0 for free_shipping and other non-subtotal coupon types", () => {
    expect(applyCoupon(50000, makeCoupon({ type: "free_shipping", value: 5000 }))).toBe(0);
    expect(applyCoupon(50000, makeCoupon({ type: "pro_only", value: 20 }))).toBe(0);
  });
});
