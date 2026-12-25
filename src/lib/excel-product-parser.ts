export type ExcelFieldKey =
  | "name"
  | "priceRs"
  | "compareAtPriceRs"
  | "costPriceRs"
  | "category"
  | "sku"
  | "stock"
  | "color"
  | "colorPrices"
  | "sizes"
  | "shortDescription"
  | "description";

export interface ParsedVariantOption {
  label: string;
  priceModifier: number; // paisa
  stock: number;
}

export interface ParsedVariantGroup {
  type: string;
  options: ParsedVariantOption[];
}

export interface ParsedImportProduct {
  name: string;
  priceRs: number;
  compareAtPriceRs?: number;
  costPriceRs?: number;
  categoryName?: string;
  sku?: string;
  stock: number;
  trackStock: boolean;
  shortDescription?: string;
  description?: string;
  variants: ParsedVariantGroup[];
}

const HEADER_ALIASES: Record<ExcelFieldKey, string[]> = {
  name: ["name", "product", "productname", "title", "item", "itemname", "producttitle"],
  priceRs: [
    "price",
    "pricers",
    "rate",
    "rates",
    "sellingprice",
    "saleprice",
    "rs",
    "pkr",
    "unitprice",
    "amount",
  ],
  compareAtPriceRs: ["compareprice", "compareatprice", "mrp", "oldprice", "originalprice", "retailprice"],
  costPriceRs: ["cost", "costprice", "purchaseprice", "buyprice", "wholesale"],
  category: ["category", "cat", "department", "collection", "group"],
  sku: ["sku", "code", "itemcode", "productcode", "barcode"],
  stock: ["stock", "qty", "quantity", "inventory", "available"],
  color: ["color", "colour", "colors", "colours", "shade", "shades"],
  colorPrices: [
    "colorprices",
    "colourprices",
    "colorrates",
    "colourrates",
    "variantprices",
    "shadesprices",
  ],
  sizes: ["size", "sizes", "option", "options"],
  shortDescription: ["shortdescription", "summary", "subtitle", "tagline"],
  description: ["description", "desc", "details", "notes"],
};

function normalizeHeader(h: string): string {
  return h.toLowerCase().replace(/[^a-z0-9]/g, "");
}

export function detectColumnMapping(headers: string[]): Partial<Record<ExcelFieldKey, string>> {
  const mapping: Partial<Record<ExcelFieldKey, string>> = {};
  const normalizedPairs = headers.map((h) => ({ raw: h, norm: normalizeHeader(h) }));

  for (const [field, aliases] of Object.entries(HEADER_ALIASES) as Array<[ExcelFieldKey, string[]]>) {
    // Exact alias match first
    let found = normalizedPairs.find((p) => aliases.includes(p.norm));
    // Substring fallback if no exact match
    if (!found) {
      found = normalizedPairs.find((p) => aliases.some((a) => p.norm.includes(a)));
    }
    if (found) {
      mapping[field] = found.raw;
    }
  }
  return mapping;
}

function parseNumber(val: unknown): number | undefined {
  if (typeof val === "number") return Number.isFinite(val) ? val : undefined;
  if (typeof val !== "string") return undefined;
  const cleaned = val.replace(/rs\.?|pkr|,|\s/gi, "").trim();
  if (!cleaned) return undefined;
  const n = Number(cleaned);
  return Number.isFinite(n) ? n : undefined;
}

interface ColorEntry {
  label: string;
  explicitRs?: number;
  deltaRs?: number;
}

/**
 * Parses strings like:
 * - "Black, White, Gold"
 * - "Black:1500, Gold:1800"
 * - "Red=1200; Blue=+200; Green=-100"
 */
function parseColorEntries(raw: string): ColorEntry[] {
  if (!raw.trim()) return [];
  return raw
    .split(/[,;|/\n]+/)
    .map((part) => part.trim())
    .filter(Boolean)
    .map((part) => {
      const m = part.match(/^(.+?)\s*[:=]\s*([+-]?\s*\d+(?:\.\d+)?)\s*$/);
      if (!m) {
        return { label: part };
      }
      const label = m[1].trim();
      const rawVal = m[2].replace(/\s+/g, "");
      const num = Number(rawVal);
      if (rawVal.startsWith("+") || rawVal.startsWith("-")) {
        return { label, deltaRs: num };
      }
      return { label, explicitRs: num };
    });
}

export function buildProductsFromRows(
  rows: Array<Record<string, unknown>>,
  mapping: Partial<Record<ExcelFieldKey, string>>
): { products: ParsedImportProduct[]; skipped: number } {
  type GroupBucket = {
    name: string;
    prices: number[];
    compareAtPriceRs?: number;
    costPriceRs?: number;
    categoryName?: string;
    sku?: string;
    shortDescription?: string;
    description?: string;
    totalStock: number;
    hasExplicitStock: boolean;
    colorRows: Array<{ label: string; priceRs?: number; deltaRs?: number; stock?: number }>;
    sizes: Set<string>;
  };

  const buckets = new Map<string, GroupBucket>();
  let skipped = 0;

  for (const row of rows) {
    const rawName = mapping.name ? String(row[mapping.name] ?? "").trim() : "";
    if (!rawName) {
      skipped++;
      continue;
    }

    const sku = mapping.sku ? String(row[mapping.sku] ?? "").trim() || undefined : undefined;
    const priceRs = mapping.priceRs ? parseNumber(row[mapping.priceRs]) : undefined;
    const compareAtPriceRs = mapping.compareAtPriceRs
      ? parseNumber(row[mapping.compareAtPriceRs])
      : undefined;
    const costPriceRs = mapping.costPriceRs ? parseNumber(row[mapping.costPriceRs]) : undefined;
    const categoryName = mapping.category
      ? String(row[mapping.category] ?? "").trim() || undefined
      : undefined;
    const stockNum = mapping.stock ? parseNumber(row[mapping.stock]) : undefined;
    const shortDescription = mapping.shortDescription
      ? String(row[mapping.shortDescription] ?? "").trim() || undefined
      : undefined;
    const description = mapping.description
      ? String(row[mapping.description] ?? "").trim() || undefined
      : undefined;

    const rawColor = mapping.color ? String(row[mapping.color] ?? "").trim() : "";
    const rawColorPrices = mapping.colorPrices
      ? String(row[mapping.colorPrices] ?? "").trim()
      : "";
    const rawSizes = mapping.sizes ? String(row[mapping.sizes] ?? "").trim() : "";

    const key = sku ? `sku:${sku.toLowerCase()}` : `name:${rawName.toLowerCase()}`;
    let bucket = buckets.get(key);
    if (!bucket) {
      bucket = {
        name: rawName,
        prices: [],
        compareAtPriceRs,
        costPriceRs,
        categoryName,
        sku,
        shortDescription,
        description,
        totalStock: 0,
        hasExplicitStock: false,
        colorRows: [],
        sizes: new Set<string>(),
      };
      buckets.set(key, bucket);
    }

    if (priceRs !== undefined && priceRs > 0) bucket.prices.push(priceRs);
    if (compareAtPriceRs && !bucket.compareAtPriceRs) bucket.compareAtPriceRs = compareAtPriceRs;
    if (costPriceRs && !bucket.costPriceRs) bucket.costPriceRs = costPriceRs;
    if (categoryName && !bucket.categoryName) bucket.categoryName = categoryName;
    if (shortDescription && !bucket.shortDescription) bucket.shortDescription = shortDescription;
    if (description && !bucket.description) bucket.description = description;

    if (stockNum !== undefined && stockNum >= 0) {
      bucket.hasExplicitStock = true;
      bucket.totalStock += Math.round(stockNum);
    }

    // Parse inline color prices first, then color column
    const colorPriceMap = new Map<string, ColorEntry>();
    for (const entry of parseColorEntries(rawColorPrices)) {
      colorPriceMap.set(entry.label.toLowerCase(), entry);
    }

    for (const entry of parseColorEntries(rawColor)) {
      const override = colorPriceMap.get(entry.label.toLowerCase());
      bucket.colorRows.push({
        label: entry.label,
        priceRs: override?.explicitRs ?? entry.explicitRs ?? priceRs,
        deltaRs: override?.deltaRs ?? entry.deltaRs,
        stock: stockNum !== undefined ? Math.max(0, Math.round(stockNum)) : undefined,
      });
    }

    // Also add any colors that only appeared in colorPrices column
    for (const entry of colorPriceMap.values()) {
      const exists = bucket.colorRows.some(
        (c) => c.label.toLowerCase() === entry.label.toLowerCase()
      );
      if (!exists) {
        bucket.colorRows.push({
          label: entry.label,
          priceRs: entry.explicitRs ?? priceRs,
          deltaRs: entry.deltaRs,
          stock: stockNum !== undefined ? Math.max(0, Math.round(stockNum)) : undefined,
        });
      }
    }

    if (rawSizes) {
      for (const s of rawSizes.split(/[,;|/\n]+/).map((x) => x.trim()).filter(Boolean)) {
        bucket.sizes.add(s);
      }
    }
  }

  const products: ParsedImportProduct[] = [];

  for (const b of buckets.values()) {
    const colorExplicitPrices = b.colorRows
      .map((c) => c.priceRs)
      .filter((p): p is number => typeof p === "number" && p > 0);
    const allPrices = [...b.prices, ...colorExplicitPrices];
    if (allPrices.length === 0) {
      skipped++;
      continue;
    }

    const basePriceRs = Math.min(...allPrices);
    const variants: ParsedVariantGroup[] = [];

    if (b.colorRows.length > 0) {
      const dedupedColors = new Map<string, ParsedVariantOption>();
      for (const c of b.colorRows) {
        let modifierRs = 0;
        if (typeof c.deltaRs === "number") {
          modifierRs = c.deltaRs;
        } else if (typeof c.priceRs === "number" && c.priceRs > 0) {
          modifierRs = c.priceRs - basePriceRs;
        }
        dedupedColors.set(c.label.toLowerCase(), {
          label: c.label,
          priceModifier: Math.round(modifierRs * 100),
          stock: c.stock ?? (b.hasExplicitStock ? Math.max(1, b.totalStock) : 999),
        });
      }
      variants.push({
        type: "Color",
        options: Array.from(dedupedColors.values()),
      });
    }

    if (b.sizes.size > 0) {
      variants.push({
        type: "Size",
        options: Array.from(b.sizes).map((label) => ({
          label,
          priceModifier: 0,
          stock: b.hasExplicitStock ? Math.max(1, b.totalStock) : 999,
        })),
      });
    }

    products.push({
      name: b.name,
      priceRs: basePriceRs,
      compareAtPriceRs: b.compareAtPriceRs,
      costPriceRs: b.costPriceRs,
      categoryName: b.categoryName,
      sku: b.sku,
      stock: b.hasExplicitStock ? b.totalStock : 0,
      trackStock: b.hasExplicitStock,
      shortDescription: b.shortDescription,
      description: b.description,
      variants,
    });
  }

  return { products, skipped };
}
