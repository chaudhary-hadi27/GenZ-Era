import { beforeEach, describe, expect, it, vi } from "vitest";
import { NextRequest } from "next/server";

const {
  mockGetServerSession,
  mockUploadProductImage,
  mockTxQueue,
  mockDb,
} = vi.hoisted(() => {
  const mockGetServerSession = vi.fn();
  const mockUploadProductImage = vi.fn(async () => ({
    url: "https://res.cloudinary.com/demo/image/upload/test.webp",
    publicId: "shopos/receipts/test",
    width: 800,
    height: 800,
  }));

  // Queue of select().from().where().limit() results for mocked transactions
  const mockTxQueue: unknown[][] = [];

  const nextSelectResult = () => mockTxQueue.shift() ?? [];

  const makeSelectChain = () => ({
    from: vi.fn(() => ({
      where: vi.fn(() => ({
        limit: vi.fn(async () => nextSelectResult()),
      })),
    })),
  });

  const mockTx = {
    select: vi.fn(makeSelectChain),
    insert: vi.fn(() => ({
      values: vi.fn(async () => []),
    })),
    update: vi.fn(() => ({
      set: vi.fn(() => ({
        where: vi.fn(async () => []),
      })),
    })),
  };

  const mockDb = {
    select: vi.fn(makeSelectChain),
    insert: vi.fn(() => ({
      values: vi.fn(async () => []),
    })),
    transaction: vi.fn(async (cb: (tx: typeof mockTx) => Promise<unknown>) => cb(mockTx)),
  };

  return { mockGetServerSession, mockUploadProductImage, mockTxQueue, mockDb };
});

vi.mock("next-auth", () => ({
  default: vi.fn(() => vi.fn()),
  getServerSession: mockGetServerSession,
}));

vi.mock("@/lib/auth", () => ({
  authOptions: {},
}));

vi.mock("@/lib/cloudinary", () => ({
  uploadProductImage: mockUploadProductImage,
}));

vi.mock("@/lib/db", () => ({
  db: mockDb,
}));

vi.mock("@/lib/db/index", () => ({
  db: mockDb,
}));

import { calculateOrderPricing, type PricingCoupon, type PricingDeal, type PricingProduct } from "@/lib/pricing";
import { hasValidImageMagicBytes, POST as customerUploadPost } from "@/app/api/upload/customer/route";
import { POST as proPost } from "@/app/api/users/pro/route";
import { DELETE as trashDelete } from "@/app/api/admin/trash/route";
import { POST as surveyPost } from "@/app/api/survey/route";
import { uploadRateLimiter, formRateLimiter } from "@/lib/rate-limit";

function makeProduct(overrides: Partial<PricingProduct> = {}): PricingProduct {
  return {
    id: "prod-1",
    categoryId: "cat-1",
    name: "GenZ Hoodie",
    slug: "genz-hoodie",
    description: null,
    shortDescription: null,
    priceInPaisa: 200000,
    compareAtPriceInPaisa: null,
    sku: "SKU-1",
    stock: 10,
    trackStock: true,
    lowStockThreshold: 2,
    popupPriority: 5,
    weightGrams: 500,
    images: [{ url: "https://res.cloudinary.com/demo/hoodie.webp", publicId: "p1", alt: "Hoodie", isCover: true }],
    variants: [
      {
        type: "size",
        options: [
          { label: "M", priceModifier: 0, stock: 5 },
          { label: "XL", priceModifier: 25000, stock: 2 },
        ],
      },
    ],
    isFeatured: false,
    isActive: true,
    totalSales: 0,
    totalViews: 0,
    averageRating: "0",
    reviewCount: 0,
    metaTitle: null,
    metaDescription: null,
    createdAt: new Date("2026-01-01T00:00:00Z"),
    updatedAt: new Date("2026-01-01T00:00:00Z"),
    deletedAt: null,
    ...overrides,
  };
}

function makeDeal(overrides: Partial<PricingDeal> = {}): PricingDeal {
  return {
    id: "deal-1",
    name: "10% Off",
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
    proOnly: false,
    isActive: true,
    revenueGenerated: 0,
    createdAt: new Date("2026-01-01T00:00:00Z"),
    deletedAt: null,
    ...overrides,
  };
}

function makeCoupon(overrides: Partial<PricingCoupon> = {}): PricingCoupon {
  return {
    id: "coupon-1",
    code: "PRO20",
    type: "percentage",
    value: 20,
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

describe("calculateOrderPricing", () => {
  it("applies variant priceModifier, active deal, coupon, and coin cap", () => {
    const product = makeProduct();
    const deal = makeDeal({ type: "percentage", value: 10, scope: "products", productIds: ["prod-1"] });
    const coupon = makeCoupon({ type: "fixed", value: 50000 });

    const res = calculateOrderPricing({
      items: [{ productId: "prod-1", quantity: 1, selectedVariants: { size: "XL" } }],
      productsById: new Map([[product.id, product]]),
      activeDeals: [deal],
      coupon,
      userId: "user-1",
      userCoins: 100,
      useCoins: true,
    });

    expect(res.ok).toBe(true);
    if (!res.ok) return;
    // (200000 + 25000) * 0.9 = 202500
    // Coin value = 50 paisa, 20% cap = 40500 paisa -> 100 coins = 5000 paisa (< cap)
    expect(res.subtotalInPaisa).toBe(202500);
    expect(res.couponDiscountInPaisa).toBe(50000);
    expect(res.coinDiscountInPaisa).toBe(5000); // 100 coins * 50 paisa
    expect(res.coinsUsed).toBe(100);
    expect(res.totalInPaisa).toBe(147500);
  });

  it("rejects inactive products and insufficient variant stock", () => {
    const inactive = makeProduct({ isActive: false });
    const res1 = calculateOrderPricing({
      items: [{ productId: "prod-1", quantity: 1, selectedVariants: {} }],
      productsById: new Map([[inactive.id, inactive]]),
      activeDeals: [],
    });
    expect(res1.ok).toBe(false);

    const active = makeProduct();
    const res2 = calculateOrderPricing({
      items: [{ productId: "prod-1", quantity: 3, selectedVariants: { size: "XL" } }],
      productsById: new Map([[active.id, active]]),
      activeDeals: [],
    });
    expect(res2.ok).toBe(false);
    if (!res2.ok) expect(res2.error).toContain("Insufficient stock");
  });

  it("enforces pro_only coupon rules", () => {
    const product = makeProduct();
    const coupon = makeCoupon({ type: "pro_only", value: 10 });
    const res = calculateOrderPricing({
      items: [{ productId: "prod-1", quantity: 1, selectedVariants: {} }],
      productsById: new Map([[product.id, product]]),
      activeDeals: [],
      coupon,
      userId: "user-1",
      userIsPro: false,
    });
    expect(res.ok).toBe(false);
  });

  it("allows unlimited quantity when trackStock is false and computes delivery fee", () => {
    const product = makeProduct({ stock: 0, trackStock: false });
    const res1 = calculateOrderPricing({
      items: [{ productId: "prod-1", quantity: 5, selectedVariants: {} }],
      productsById: new Map([[product.id, product]]),
      activeDeals: [],
      deliveryFeeRs: 200,
      freeShippingThresholdRs: 2000,
    });
    expect(res1.ok).toBe(true);
    if (!res1.ok) return;
    // Subtotal 5 * 200000 = 1000000 >= 200000 -> free shipping
    expect(res1.shippingFeeInPaisa).toBe(0);

    const res2 = calculateOrderPricing({
      items: [{ productId: "prod-1", quantity: 1, selectedVariants: {} }],
      productsById: new Map([[product.id, product]]),
      activeDeals: [],
      deliveryFeeRs: 200,
      freeShippingThresholdRs: 5000,
    });
    expect(res2.ok).toBe(true);
    if (!res2.ok) return;
    expect(res2.shippingFeeInPaisa).toBe(20000);
    expect(res2.totalInPaisa).toBe(220000);
  });

  it("supports color variants with positive and negative price modifiers and clamps at zero", () => {
    const product = makeProduct({
      trackStock: false,
      variants: [
        {
          type: "Color",
          options: [
            { label: "Black", priceModifier: 0, stock: 0 },
            { label: "Gold", priceModifier: 50000, stock: 0 },
            { label: "Basic", priceModifier: -250000, stock: 0 },
          ],
        },
      ],
    });

    const res = calculateOrderPricing({
      items: [
        { productId: "prod-1", quantity: 1, selectedVariants: { Color: "Gold" } },
        { productId: "prod-1", quantity: 1, selectedVariants: { Color: "Basic" } },
      ],
      productsById: new Map([[product.id, product]]),
      activeDeals: [],
    });

    expect(res.ok).toBe(true);
    if (!res.ok) return;
    // Gold: 200000 + 50000 = 250000; Basic: max(0, 200000 - 250000) = 0
    expect(res.lineItems[0]?.unitPriceInPaisa).toBe(250000);
    expect(res.lineItems[1]?.unitPriceInPaisa).toBe(0);
    expect(res.subtotalInPaisa).toBe(250000);
  });

  it("applies proOnly deals exclusively to Pro members and caps coins at 20% of subtotal", () => {
    const product = makeProduct();
    const vipDeal = makeDeal({ type: "percentage", value: 50, proOnly: true });

    const nonProRes = calculateOrderPricing({
      items: [{ productId: "prod-1", quantity: 1, selectedVariants: {} }],
      productsById: new Map([[product.id, product]]),
      activeDeals: [vipDeal],
      userId: "user-1",
      userIsPro: false,
      userCoins: 5000,
      useCoins: true,
    });
    expect(nonProRes.ok).toBe(true);
    if (!nonProRes.ok) return;
    // Non-Pro does NOT get 50% VIP deal -> subtotal 200000; max coin discount = 20% (40000 paisa = 800 coins)
    expect(nonProRes.subtotalInPaisa).toBe(200000);
    expect(nonProRes.coinsUsed).toBe(800);
    expect(nonProRes.coinDiscountInPaisa).toBe(40000);

    const proRes = calculateOrderPricing({
      items: [{ productId: "prod-1", quantity: 1, selectedVariants: {} }],
      productsById: new Map([[product.id, product]]),
      activeDeals: [vipDeal],
      userId: "user-2",
      userIsPro: true,
      userCoins: 5000,
      useCoins: true,
    });
    expect(proRes.ok).toBe(true);
    if (!proRes.ok) return;
    // Pro gets 50% VIP deal -> subtotal 100000; max coin discount = 20% (20000 paisa = 400 coins)
    expect(proRes.subtotalInPaisa).toBe(100000);
    expect(proRes.coinsUsed).toBe(400);
    expect(proRes.coinDiscountInPaisa).toBe(20000);
  });

  it("grants free shipping for item-level free_shipping deals and when deliveryFeeRs is 0", () => {
    const product = makeProduct();
    const freeShipDeal = makeDeal({
      type: "free_shipping",
      scope: "products",
      productIds: ["prod-1"],
      value: 0,
    });

    const dealShipRes = calculateOrderPricing({
      items: [{ productId: "prod-1", quantity: 1, selectedVariants: {} }],
      productsById: new Map([[product.id, product]]),
      activeDeals: [freeShipDeal],
      deliveryFeeRs: 250,
      freeShippingThresholdRs: 5000,
    });
    expect(dealShipRes.ok).toBe(true);
    if (!dealShipRes.ok) return;
    expect(dealShipRes.shippingFeeInPaisa).toBe(0);

    const zeroDeliveryRes = calculateOrderPricing({
      items: [{ productId: "prod-1", quantity: 1, selectedVariants: {} }],
      productsById: new Map([[product.id, product]]),
      activeDeals: [],
      deliveryFeeRs: 0,
      freeShippingThresholdRs: 5000,
    });
    expect(zeroDeliveryRes.ok).toBe(true);
    if (!zeroDeliveryRes.ok) return;
    expect(zeroDeliveryRes.shippingFeeInPaisa).toBe(0);
  });
});

describe("customer upload validation", () => {
  beforeEach(() => {
    uploadRateLimiter.reset();
  });

  it("validates JPEG, PNG, and WebP magic bytes and rejects fake payloads", () => {
    expect(hasValidImageMagicBytes(Buffer.from([0xff, 0xd8, 0xff, 0xe0, 0, 0, 0, 0, 0, 0, 0, 0]))).toBe(true);
    expect(hasValidImageMagicBytes(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0, 0, 0, 0]))).toBe(true);
    expect(hasValidImageMagicBytes(Buffer.from("RIFF1234WEBP"))).toBe(true);
    expect(hasValidImageMagicBytes(Buffer.from("<svg><script>alert(1)</script></svg>"))).toBe(false);
  });

  it("rejects disallowed upload types and spoofed image MIME types", async () => {
    const fd1 = new FormData();
    fd1.append("type", "video");
    fd1.append("file", new File([new Uint8Array([0xff, 0xd8, 0xff, 0xe0, 0, 0, 0, 0, 0, 0, 0, 0])], "a.jpg", { type: "image/jpeg" }));
    const res1 = await customerUploadPost(new NextRequest("http://localhost/api/upload/customer", { method: "POST", body: fd1 }));
    expect(res1.status).toBe(400);

    const fd2 = new FormData();
    fd2.append("type", "receipt");
    fd2.append("file", new File([Buffer.from("<script>alert(1)</script>")], "evil.jpg", { type: "image/jpeg" }));
    const res2 = await customerUploadPost(new NextRequest("http://localhost/api/upload/customer", { method: "POST", body: fd2 }));
    expect(res2.status).toBe(400);
  });
});

describe("/api/users/pro, /api/admin/trash, and /api/survey guards", () => {
  beforeEach(() => {
    mockTxQueue.length = 0;
    mockGetServerSession.mockReset();
    formRateLimiter.reset();
  });

  it("rejects /api/users/pro with 403 when no admin-approved payment exists", async () => {
    mockGetServerSession.mockResolvedValue({ user: { id: "user-1", role: "customer" } });
    mockTxQueue.push([{ id: "user-1", isPro: false, coins: 0 }]); // users select
    mockTxQueue.push([]); // approved membershipRequests select

    const res = await proPost();
    expect(res.status).toBe(403);
  });

  it("forbids permanent deletion of orders via /api/admin/trash", async () => {
    mockGetServerSession.mockResolvedValue({ user: { id: "admin-1", role: "admin" } });
    const req = new NextRequest("http://localhost/api/admin/trash", {
      method: "DELETE",
      body: JSON.stringify({ id: "order-1", type: "order" }),
      headers: { "content-type": "application/json" },
    });
    const res = await trashDelete(req);
    expect(res.status).toBe(403);
  });

  it("rejects duplicate survey submissions for the same logged-in user with 409", async () => {
    mockGetServerSession.mockResolvedValue({ user: { id: "user-1", role: "customer" } });
    mockTxQueue.push([{ id: "existing-survey-1" }]); // existing surveyResponses select

    const req = new NextRequest("http://localhost/api/survey", {
      method: "POST",
      body: JSON.stringify({ selections: ["Hoodies"] }),
      headers: { "content-type": "application/json" },
    });
    const res = await surveyPost(req);
    expect(res.status).toBe(409);
  });
});
