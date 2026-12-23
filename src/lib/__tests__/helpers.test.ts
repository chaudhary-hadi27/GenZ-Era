import { describe, expect, it } from "vitest";
import { darkenColor, getContrastColor, isLightColor } from "@/lib/colors";
import { ProductSchema } from "@/lib/validations/product";
import { formatPrice, paisaToRs, rsToPaisa } from "@/lib/utils";

describe("color helpers", () => {
  it("computes readable contrast colors", () => {
    expect(getContrastColor("#000000")).toBe("#ffffff");
    expect(getContrastColor("#ffffff")).toBe("#000000");
    expect(isLightColor("#ffffff")).toBe(true);
    expect(isLightColor("#0f0f1a")).toBe(false);
    expect(darkenColor("#ffffff", 50)).toBe("#808080");
  });
});

describe("money helpers", () => {
  it("converts between paisa and Rs consistently", () => {
    expect(rsToPaisa(1250)).toBe(125000);
    expect(paisaToRs(125000)).toBe("1,250");
    expect(formatPrice(125000)).toBe("Rs. 1,250");
  });
});

describe("ProductSchema", () => {
  it("validates valid product payloads and rejects negative prices", () => {
    const valid = ProductSchema.safeParse({
      name: "GenZ Hoodie",
      priceRs: 2500,
      stock: 10,
    });
    expect(valid.success).toBe(true);

    const invalid = ProductSchema.safeParse({
      name: "GenZ Hoodie",
      priceRs: -100,
      stock: 10,
    });
    expect(invalid.success).toBe(false);
  });
});
