/**
 * Database Seed Script
 * Run with: npx tsx scripts/seed.ts
 * 
 * Creates:
 * - Brand settings (default)
 * - 6 sample categories
 * - 12 sample products
 * - 1 sample deal
 * - 2 sample coupons
 */

// Load environment variables before any other imports
require("dotenv").config({ path: ".env.local" });

const { db } = require("../src/lib/db");
const {
  brandSettings, categories, products, deals, coupons
} = require("../src/lib/db/schema");

async function seed() {
  console.log("🌱 Seeding database...");

  // Brand settings
  await db.insert(brandSettings).values({
    id: 1,
    name: "MyShopOS",
    primaryColor: "#0f0f1a",
    accentColor: "#e94560",
    heroTitle: "Discover Premium Products Made For You",
    heroSubtitle: "Exclusive deals, fast delivery across Pakistan. Quality guaranteed.",
    heroCtaText: "Shop Now",
    freeShippingThreshold: 2000,
    pwaEnabled: true,
    pwaInstallDelaySec: 8,
    socialLinks: [
      { platform: "instagram", url: "myshop", label: "Instagram" },
      { platform: "facebook", url: "myshop", label: "Facebook" },
      { platform: "whatsapp", url: "923001234567", label: "WhatsApp" },
    ],
    customLinks: [],
  }).onConflictDoUpdate({
    target: brandSettings.id,
    set: { name: "MyShopOS" },
  });
  console.log("  ✓ Brand settings");

  // Categories
  const catData = [
    { name: "Fashion", slug: "fashion", sortOrder: 1 },
    { name: "Electronics", slug: "electronics", sortOrder: 2 },
    { name: "Home & Living", slug: "home-living", sortOrder: 3 },
    { name: "Fitness", slug: "fitness", sortOrder: 4 },
    { name: "Beauty", slug: "beauty", sortOrder: 5 },
    { name: "Kids", slug: "kids", sortOrder: 6 },
  ];

  const insertedCats = await db.insert(categories)
    .values(catData)
    .onConflictDoNothing()
    .returning();
  console.log(`  ✓ ${insertedCats.length} categories`);

  const catMap = Object.fromEntries(insertedCats.map((c: any) => [c.slug, c.id]));

  // Products — prices in paisa (Rs × 100)
  const productData = [
    {
      name: "Nike Air Max Pro 2026",
      slug: "nike-air-max-pro-2026",
      categoryId: catMap["fashion"],
      priceInPaisa: 780000,        // Rs. 7,800
      compareAtPriceInPaisa: 1200000, // Rs. 12,000
      costPriceInPaisa: 400000,
      stock: 25,
      shortDescription: "Premium running shoes with advanced cushioning. Bestseller.",
      description: "<p>The Nike Air Max Pro 2026 features next-generation cushioning technology for superior comfort during long runs. Premium materials, true-to-size fit.</p>",
      isFeatured: true,
      images: [{ url: "https://placehold.co/800x800/f8fafc/94a3b8?text=Air+Max", publicId: "demo-1", alt: "Nike Air Max Pro", isCover: true }],
    },
    {
      name: "Sony WH-1000XM6 Wireless Headphones",
      slug: "sony-wh-1000xm6",
      categoryId: catMap["electronics"],
      priceInPaisa: 4560000,       // Rs. 45,600
      compareAtPriceInPaisa: 5700000, // Rs. 57,000
      costPriceInPaisa: 3200000,
      stock: 15,
      shortDescription: "Industry-leading noise cancellation. 30hr battery life.",
      description: "<p>Experience silence like never before. The WH-1000XM6 offers industry-leading noise cancellation with crystal-clear audio quality.</p>",
      isFeatured: true,
      images: [{ url: "https://placehold.co/800x800/f0f5ff/3b82f6?text=Sony+XM6", publicId: "demo-2", alt: "Sony XM6", isCover: true }],
    },
    {
      name: "Smart Watch Series 10 — Health Monitor",
      slug: "smart-watch-series-10",
      categoryId: catMap["electronics"],
      priceInPaisa: 2250000,       // Rs. 22,500
      compareAtPriceInPaisa: 3000000, // Rs. 30,000
      costPriceInPaisa: 1400000,
      stock: 8,
      lowStockThreshold: 10,
      shortDescription: "Track health metrics. SpO2, ECG, sleep monitoring.",
      isFeatured: true,
      images: [{ url: "https://placehold.co/800x800/fffbeb/f59e0b?text=SmartWatch", publicId: "demo-3", alt: "Smart Watch", isCover: true }],
    },
    {
      name: "Vitamin C Brightening Serum 50ml",
      slug: "vitamin-c-serum-50ml",
      categoryId: catMap["beauty"],
      priceInPaisa: 280000,        // Rs. 2,800
      compareAtPriceInPaisa: 350000,
      costPriceInPaisa: 120000,
      stock: 50,
      shortDescription: "Fade dark spots, boost glow. Dermatologist tested.",
      isFeatured: true,
      images: [{ url: "https://placehold.co/800x800/fdf0ff/a855f7?text=Serum", publicId: "demo-4", alt: "Serum", isCover: true }],
    },
    {
      name: "Waterproof Travel Backpack 35L",
      slug: "waterproof-travel-backpack-35l",
      categoryId: catMap["fashion"],
      priceInPaisa: 540000,        // Rs. 5,400
      costPriceInPaisa: 280000,
      stock: 30,
      shortDescription: "Fits 15\" laptop. USB charging port. Airline carry-on compliant.",
      images: [{ url: "https://placehold.co/800x800/f0f9ff/3b82f6?text=Backpack", publicId: "demo-5", alt: "Backpack", isCover: true }],
    },
    {
      name: "Resistance Band Set — 5 Levels",
      slug: "resistance-band-set-5-levels",
      categoryId: catMap["fitness"],
      priceInPaisa: 320000,        // Rs. 3,200
      compareAtPriceInPaisa: 450000,
      costPriceInPaisa: 120000,
      stock: 60,
      shortDescription: "Perfect for home workouts. Full body training set.",
      isFeatured: true,
      images: [{ url: "https://placehold.co/800x800/f0fdf4/22c55e?text=Bands", publicId: "demo-6", alt: "Bands", isCover: true }],
    },
    {
      name: "Smart Electric Coffee Maker Pro",
      slug: "smart-electric-coffee-maker-pro",
      categoryId: catMap["home-living"],
      priceInPaisa: 890000,        // Rs. 8,900
      compareAtPriceInPaisa: 1100000,
      costPriceInPaisa: 500000,
      stock: 20,
      shortDescription: "App-controlled. Built-in grinder. 12-cup capacity.",
      images: [{ url: "https://placehold.co/800x800/fffbeb/f59e0b?text=Coffee", publicId: "demo-7", alt: "Coffee Maker", isCover: true }],
    },
    {
      name: "Organic Green Tea Premium 100g",
      slug: "organic-green-tea-100g",
      categoryId: catMap["home-living"],
      priceInPaisa: 120000,        // Rs. 1,200
      costPriceInPaisa: 50000,
      stock: 100,
      shortDescription: "Single origin. High antioxidants. Zero additives.",
      images: [{ url: "https://placehold.co/800x800/f0fdf4/16a34a?text=GreenTea", publicId: "demo-8", alt: "Green Tea", isCover: true }],
    },
    {
      name: "Yoga Mat Pro — Non-Slip 6mm",
      slug: "yoga-mat-pro-6mm",
      categoryId: catMap["fitness"],
      priceInPaisa: 480000,
      compareAtPriceInPaisa: 650000,
      costPriceInPaisa: 200000,
      stock: 40,
      shortDescription: "Extra thick for joint protection. Includes carrying strap.",
      images: [{ url: "https://placehold.co/800x800/fdf4ff/d946ef?text=YogaMat", publicId: "demo-9", alt: "Yoga Mat", isCover: true }],
    },
    {
      name: "Premium Moisturizing Face Cream SPF50",
      slug: "face-cream-spf50",
      categoryId: catMap["beauty"],
      priceInPaisa: 350000,
      costPriceInPaisa: 140000,
      stock: 45,
      shortDescription: "Daily protection + hydration. All skin types.",
      images: [{ url: "https://placehold.co/800x800/fff0f6/f43f5e?text=Cream", publicId: "demo-10", alt: "Face Cream", isCover: true }],
    },
    {
      name: "Kids Educational Building Blocks 150pc",
      slug: "kids-building-blocks-150pc",
      categoryId: catMap["kids"],
      priceInPaisa: 280000,
      compareAtPriceInPaisa: 380000,
      costPriceInPaisa: 130000,
      stock: 35,
      shortDescription: "BPA-free. Develops motor skills. Ages 3–8.",
      images: [{ url: "https://placehold.co/800x800/fefce8/eab308?text=Blocks", publicId: "demo-11", alt: "Building Blocks", isCover: true }],
    },
    {
      name: "Stainless Steel Water Bottle 1L",
      slug: "stainless-steel-water-bottle-1l",
      categoryId: catMap["fitness"],
      priceInPaisa: 180000,
      costPriceInPaisa: 80000,
      stock: 80,
      shortDescription: "Double-wall insulated. Keeps cold 24hr, hot 12hr.",
      images: [{ url: "https://placehold.co/800x800/f0f9ff/0ea5e9?text=Bottle", publicId: "demo-12", alt: "Water Bottle", isCover: true }],
    },
  ];

  const insertedProducts = await db.insert(products)
    .values(productData)
    .onConflictDoNothing()
    .returning({ id: products.id, name: products.name });
  console.log(`  ✓ ${insertedProducts.length} products`);

  // Sample deal — 30% off all featured products for 7 days
  const dealEnd = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000);
  await db.insert(deals).values({
    name: "Launch Sale — 30% OFF Featured Products",
    type: "percentage",
    scope: "products",
    value: 30,
    productIds: insertedProducts.slice(0, 4).map((p: any) => p.id),
    startsAt: new Date(),
    endsAt: dealEnd,
    isActive: true,
  }).onConflictDoNothing();
  console.log("  ✓ Sample deal created");

  // Sample coupons
  await db.insert(coupons).values([
    {
      code: "WELCOME10",
      type: "first_order",
      value: 10,
      perCustomerLimit: 1,
      isActive: true,
    },
    {
      code: "SAVE500",
      type: "fixed",
      value: 50000, // Rs. 500 in paisa
      minOrderInPaisa: 200000, // Min Rs. 2,000
      usageLimit: 100,
      isActive: true,
    },
  ]).onConflictDoNothing();
  console.log("  ✓ Sample coupons created");

  console.log("\n✅ Seed complete! Visit http://localhost:3000 to see your store.");
  process.exit(0);
}

seed().catch((e) => {
  console.error("❌ Seed failed:", e);
  process.exit(1);
});
