import { describe, it, expect } from "vitest";
import { pickWeightedProduct } from "../popup-priority";
import { ProductSchema } from "../validations/product";

describe("pickWeightedProduct", () => {
  it("returns null for an empty product list", () => {
    expect(pickWeightedProduct([])).toBeNull();
  });

  it("returns null when all products have popupPriority 0", () => {
    const items = [
      { id: "a", popupPriority: 0 },
      { id: "b", popupPriority: 0 },
    ];
    expect(pickWeightedProduct(items)).toBeNull();
  });

  it("never selects a product with popupPriority 0", () => {
    const items = [
      { id: "excluded", popupPriority: 0 },
      { id: "active", popupPriority: 5 },
    ];
    for (let i = 0; i < 20; i++) {
      const picked = pickWeightedProduct(items, () => i / 20);
      expect(picked?.id).toBe("active");
    }
  });

  it("selects higher priority products proportionally more often while still showing lower priority ones", () => {
    const items = [
      { id: "high", popupPriority: 9 },
      { id: "low", popupPriority: 1 },
    ];
    const counts = { high: 0, low: 0 };
    const samples = 100;
    for (let i = 0; i < samples; i++) {
      const picked = pickWeightedProduct(items, () => i / samples);
      if (picked) counts[picked.id as keyof typeof counts]++;
    }
    expect(counts.high).toBe(90);
    expect(counts.low).toBe(10);
  });

  it("defaults missing/null popupPriority to 5 and clamps values to 0-10", () => {
    const items = [
      { id: "defaulted" },
      { id: "over", popupPriority: 99 },
      { id: "under", popupPriority: -5 },
    ];
    // Weights: defaulted=5, over=10, under=0 (total 15)
    const counts = { defaulted: 0, over: 0, under: 0 };
    for (let i = 0; i < 15; i++) {
      const picked = pickWeightedProduct(items, () => i / 15);
      if (picked) counts[picked.id as keyof typeof counts]++;
    }
    expect(counts.defaulted).toBe(5);
    expect(counts.over).toBe(10);
    expect(counts.under).toBe(0);
  });
});

describe("ProductSchema popupPriority validation", () => {
  const base = {
    name: "Test Product",
    priceRs: 1500,
  };

  it("defaults popupPriority to 5", () => {
    const parsed = ProductSchema.parse(base);
    expect(parsed.popupPriority).toBe(5);
  });

  it("accepts boundary values 0 and 10", () => {
    expect(ProductSchema.parse({ ...base, popupPriority: 0 }).popupPriority).toBe(0);
    expect(ProductSchema.parse({ ...base, popupPriority: 10 }).popupPriority).toBe(10);
  });

  it("rejects out-of-range values", () => {
    expect(() => ProductSchema.parse({ ...base, popupPriority: -1 })).toThrow();
    expect(() => ProductSchema.parse({ ...base, popupPriority: 11 })).toThrow();
  });
});
