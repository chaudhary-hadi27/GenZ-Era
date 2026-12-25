import { describe, expect, it } from "vitest";
import {
  buildProductsFromRows,
  detectColumnMapping,
} from "../excel-product-parser";

describe("smart Excel product parser", () => {
  it("auto-detects flexible column header names", () => {
    const mapping = detectColumnMapping([
      "Item Name",
      "Rate (PKR)",
      "Cost Price",
      "Colour",
      "Color Prices",
      "Qty",
      "Category",
      "SKU",
    ]);

    expect(mapping.name).toBe("Item Name");
    expect(mapping.priceRs).toBe("Rate (PKR)");
    expect(mapping.costPriceRs).toBe("Cost Price");
    expect(mapping.color).toBe("Colour");
    expect(mapping.colorPrices).toBe("Color Prices");
    expect(mapping.stock).toBe("Qty");
    expect(mapping.category).toBe("Category");
    expect(mapping.sku).toBe("SKU");
  });

  it("parses inline color prices and defaults blank stock to Unlimited", () => {
    const rows = [
      {
        "Product Name": "Smart Watch Ultra",
        Rate: "Rs. 4,500",
        Colors: "Black, Silver, Gold",
        "Color Prices": "Black:4500, Silver:4700, Gold:5200",
        Category: "Wearables",
        Stock: "",
      },
    ];
    const mapping = detectColumnMapping(Object.keys(rows[0]));
    const { products, skipped } = buildProductsFromRows(rows, mapping);

    expect(skipped).toBe(0);
    expect(products).toHaveLength(1);
    const p = products[0];
    expect(p.priceRs).toBe(4500);
    expect(p.trackStock).toBe(false);
    expect(p.variants[0]?.type).toBe("Color");
    expect(p.variants[0]?.options).toEqual([
      { label: "Black", priceModifier: 0, stock: 999 },
      { label: "Silver", priceModifier: 20000, stock: 999 },
      { label: "Gold", priceModifier: 70000, stock: 999 },
    ]);
  });

  it("groups multi-row color variants sharing the same product/SKU", () => {
    const rows = [
      { Name: "Sneakers", SKU: "SNK-1", Color: "White", Price: 3000, Stock: 5 },
      { Name: "Sneakers", SKU: "SNK-1", Color: "Red", Price: 3500, Stock: 3 },
    ];
    const mapping = detectColumnMapping(Object.keys(rows[0]));
    const { products } = buildProductsFromRows(rows, mapping);

    expect(products).toHaveLength(1);
    expect(products[0].priceRs).toBe(3000);
    expect(products[0].trackStock).toBe(true);
    expect(products[0].stock).toBe(8);
    expect(products[0].variants[0]?.options).toEqual([
      { label: "White", priceModifier: 0, stock: 5 },
      { label: "Red", priceModifier: 50000, stock: 3 },
    ]);
  });
});
