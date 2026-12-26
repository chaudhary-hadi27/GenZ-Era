/**
 * ShopOS Database Schema — Drizzle ORM + Neon PostgreSQL
 *
 * Storage-efficiency decisions:
 * - UUIDs stored as uuid type (16 bytes) not varchar (36 bytes)
 * - Short text fields use varchar(n) instead of text to prevent oversized values
 * - JSONB for flexible metadata (no extra join tables for sparse data)
 * - smallint for counts/ratings (2 bytes vs 4 bytes for int)
 * - Soft deletes via is_active flag — no separate archive tables
 * - Composite indexes only where query patterns demand them
 * - analytics_events auto-purged after 90 days via scheduled job (keeps table tiny)
 */

import {
  pgTable,
  uuid,
  varchar,
  text,
  integer,
  smallint,
  boolean,
  timestamp,
  decimal,
  jsonb,
  index,
  uniqueIndex,
  pgEnum,
  pgSequence,
} from "drizzle-orm/pg-core";
import { relations, sql } from "drizzle-orm";

// ─── ENUMS ─────────────────────────────────────────────────────────────────────

export const userRoleEnum = pgEnum("user_role", ["customer", "admin"]);

export const orderStatusEnum = pgEnum("order_status", [
  "pending",
  "confirmed",
  "processing",
  "shipped",
  "delivered",
  "cancelled",
  "refunded",
]);

export const paymentMethodEnum = pgEnum("payment_method", [
  "cod",
  "jazzcash",
  "easypaisa",
  "bank_transfer",
  "card",
]);

export const dealTypeEnum = pgEnum("deal_type", [
  "percentage",
  "fixed",
  "buy_x_get_y",
  "bundle",
  "free_shipping",
]);

export const dealScopeEnum = pgEnum("deal_scope", [
  "all",
  "category",
  "products",
  "combo",
]);

export const couponTypeEnum = pgEnum("coupon_type", [
  "percentage",
  "fixed",
  "free_shipping",
  "first_order",
  "pro_only",
]);

export const eventTypeEnum = pgEnum("event_type", [
  "product_view",
  "category_view",
  "search",
  "add_to_cart",
  "remove_from_cart",
  "checkout_start",
  "purchase",
  "wishlist_add",
]);

export const heroTypeEnum = pgEnum("hero_type", ["image", "video"]);

export const orderSourceEnum = pgEnum("order_source", [
  "website",
  "whatsapp",
  "instagram",
  "facebook",
  "phone",
  "walkin",
]);


// ─── USERS ────────────────────────────────────────────────────────────────────

export const users = pgTable(
  "users",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    name: varchar("name", { length: 100 }).notNull(),
    email: varchar("email", { length: 255 }).notNull(),
    emailVerified: timestamp("email_verified"),
    image: varchar("image", { length: 500 }),
    // Password is nullable — OAuth users have no password
    passwordHash: varchar("password_hash", { length: 255 }),
    role: userRoleEnum("role").notNull().default("customer"),
    isPro: boolean("is_pro").notNull().default(false),
    proExpiresAt: timestamp("pro_expires_at"),
    proGrantedAt: timestamp("pro_granted_at"),
    coins: integer("coins").notNull().default(0),
    // Store address as JSONB — flexible, no extra table for a single address
    defaultAddress: jsonb("default_address").$type<{
      name: string;
      phone: string;
      address: string;
      city: string;
      province: string;
    }>(),
    isActive: boolean("is_active").notNull().default(true),
    createdAt: timestamp("created_at").notNull().defaultNow(),
    updatedAt: timestamp("updated_at")
      .notNull()
      .defaultNow()
      .$onUpdate(() => new Date()),
  },
  (t) => ({
    emailIdx: uniqueIndex("users_email_idx").on(t.email),
    roleIdx: index("users_role_idx").on(t.role),
  })
);

// NextAuth accounts (OAuth providers)
export const accounts = pgTable(
  "accounts",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    userId: uuid("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    type: varchar("type", { length: 50 }).notNull(),
    provider: varchar("provider", { length: 50 }).notNull(),
    providerAccountId: varchar("provider_account_id", { length: 255 }).notNull(),
    refresh_token: text("refresh_token"),
    access_token: text("access_token"),
    expires_at: integer("expires_at"),
    token_type: varchar("token_type", { length: 50 }),
    scope: varchar("scope", { length: 500 }),
    id_token: text("id_token"),
    session_state: varchar("session_state", { length: 500 }),
  },
  (t) => ({
    providerIdx: uniqueIndex("accounts_provider_idx").on(
      t.provider,
      t.providerAccountId
    ),
    userIdx: index("accounts_user_idx").on(t.userId),
  })
);

// NextAuth sessions
export const sessions = pgTable(
  "sessions",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    sessionToken: varchar("session_token", { length: 500 }).notNull().unique(),
    userId: uuid("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    expires: timestamp("expires").notNull(),
  },
  (t) => ({
    tokenIdx: uniqueIndex("sessions_token_idx").on(t.sessionToken),
    userIdx: index("sessions_user_idx").on(t.userId),
  })
);

// NextAuth verification tokens (email magic links)
export const verificationTokens = pgTable(
  "verification_tokens",
  {
    identifier: varchar("identifier", { length: 255 }).notNull(),
    token: varchar("token", { length: 500 }).notNull().unique(),
    expires: timestamp("expires").notNull(),
  },
  (t) => ({
    compoundIdx: uniqueIndex("vt_compound_idx").on(t.identifier, t.token),
  })
);

// ─── BRAND SETTINGS ───────────────────────────────────────────────────────────
// Single row table — admin configures once. Queried on every page (cached).

export const brandSettings = pgTable("brand_settings", {
  id: smallint("id").primaryKey().default(1), // always row 1
  name: varchar("name", { length: 100 }).notNull().default("My Store"),
  logoUrl: varchar("logo_url", { length: 500 }),
  logoPublicId: varchar("logo_public_id", { length: 255 }), // Cloudinary public_id for deletion
  primaryColor: varchar("primary_color", { length: 7 }).notNull().default("#0f0f1a"),
  accentColor: varchar("accent_color", { length: 7 }).notNull().default("#e94560"),
  fontFamily: varchar("font_family", { length: 50 }).notNull().default("jakarta"),
  // JSONB: [{platform:'instagram', url:'...'}, ...] — avoids a whole join table
  socialLinks: jsonb("social_links")
    .notNull()
    .$type<Array<{ platform: string; url: string; label: string }>>()
    .default(sql`'[]'::jsonb`),
  // Custom footer links
  customLinks: jsonb("custom_links")
    .notNull()
    .$type<Array<{ label: string; url: string; iconUrl?: string }>>()
    .default(sql`'[]'::jsonb`),
  heroType: heroTypeEnum("hero_type").notNull().default("image"),
  heroMediaUrl: varchar("hero_media_url", { length: 500 }),
  heroMediaPublicId: varchar("hero_media_public_id", { length: 255 }),
  heroTitle: varchar("hero_title", { length: 200 }),
  heroSubtitle: varchar("hero_subtitle", { length: 500 }),
  heroCtaText: varchar("hero_cta_text", { length: 80 }).default("Shop Now"),
  // Free shipping threshold (0 = disabled). Cost baked into product prices.
  freeShippingThreshold: integer("free_shipping_threshold").notNull().default(2000),
  // Default delivery fee in Rs. (0 = free delivery)
  deliveryFee: integer("delivery_fee").notNull().default(0),
  // PWA settings
  pwaEnabled: boolean("pwa_enabled").notNull().default(true),
  pwaInstallDelaySec: smallint("pwa_install_delay_sec").notNull().default(8),

  // New features
  whatsappNumber: varchar("whatsapp_number", { length: 20 }),
  whatsappGroupLink: varchar("whatsapp_group_link", { length: 500 }), // Community/Group invite URL
  whatsappCommunityLink: varchar("whatsapp_community_link", { length: 500 }), // Secondary group or community link
  trustAvatars: jsonb("trust_avatars")
    .notNull()
    .$type<Array<{ url: string; publicId: string }>>()
    .default(sql`'[]'::jsonb`),
  heroTestimonial: jsonb("hero_testimonial")
    .$type<{ text: string; author: string; rating: number }>()
    .default(sql`'{"text": "Absolutely amazing quality! Delivered within the same day. This is the only place I shop from now.", "author": "Fatima, Karachi", "rating": 5}'::jsonb`),

  heroProductConfig: jsonb("hero_product_config")
    .$type<{ scale: number; x: number; y: number; blur?: number; overlayOpacity?: number }>()
    .default(sql`'{"scale": 1, "x": 0, "y": 0, "blur": 0, "overlayOpacity": 15}'::jsonb`),


  // Manual Payment Credentials (JazzCash, EasyPaisa, SadaPay, etc.)
  paymentCredentials: jsonb("payment_credentials")
    .notNull()
    .$type<Array<{ platform: string; accountNumber: string; accountName: string }>>()
    .default(sql`'[]'::jsonb`),

  // Dynamic marketing blocks (Bro Membership, Seasonal promos, etc.)
  marketingModules: jsonb("marketing_modules")
    .notNull()
    .$type<Array<{
      id: string;
      type: string;
      title: string;
      subtitle: string;
      ctaText: string;
      ctaUrl: string;
      isPremium: boolean;
      isHidden?: boolean;
      bgColor?: string;
      textColor?: string;
      benefits: Array<{ icon: string; title: string; desc: string }>;
    }>>()
    .default(sql`'[
      {
        "id": "whatsapp-community",
        "type": "community",
        "title": "Join Our WhatsApp",
        "subtitle": "Get exclusive discount codes & updates completely free.",
        "ctaText": "Join the Group",
        "ctaUrl": "#",
        "isPremium": true,
        "isHidden": false,
        "benefits": [
          {"icon": "💸", "title": "Discounts", "desc": "Promo codes every week"},
          {"icon": "🔔", "title": "Updates", "desc": "Know before anyone else"}
        ]
      },
      {
        "id": "join-1-percent",
        "type": "membership",
        "title": "Join the 1%",
        "subtitle": "Skip the queue. End delivery fees. Access drops before everyone else. This is not for everyone.",
        "ctaText": "Unlock Access",
        "ctaUrl": "/membership",
        "isPremium": true,
        "isHidden": false,
        "benefits": [
          {"icon": "🚚", "title": "Free Shipping", "desc": "No minimum order."},
          {"icon": "✨", "title": "Special Offers", "desc": "Just for you"}
        ]
      },
      {
        "id": "shopos-blog",
        "type": "blog",
        "title": "{{brandName}} Blog",
        "subtitle": "Tips, updates, and deep dives to level up your shopping game.",
        "ctaText": "Read Latest",
        "ctaUrl": "/blog",
        "isPremium": false,
        "isHidden": false,
        "benefits": [
          {"icon": "💡", "title": "Expert Advice", "desc": "Make smarter choices."},
          {"icon": "📢", "title": "Product Deals", "desc": "Spotlight on offers."}
        ]
      }
    ]'::jsonb`),

  reviewModerationEnabled: boolean("review_moderation_enabled").notNull().default(true),
  theme: varchar("theme", { length: 20 }).notNull().default("light"), // light, dark, midnight, warm, ocean, forest
  headerBgColor: varchar("header_bg_color", { length: 7 }).notNull().default("#ffffff"),
  headerTextColor: varchar("header_text_color", { length: 7 }).notNull().default("#020617"),
  footerBgColor: varchar("footer_bg_color", { length: 7 }).notNull().default("#ffffff"),
  footerTextColor: varchar("footer_text_color", { length: 7 }).notNull().default("#64748b"),
  buttonBgColor: varchar("button_bg_color", { length: 7 }).notNull().default("#e94560"),
  buttonTextColor: varchar("button_text_color", { length: 7 }).notNull().default("#ffffff"),
  bodyBgColor: varchar("body_bg_color", { length: 7 }).notNull().default("#ffffff"),
  bodyTextColor: varchar("body_text_color", { length: 7 }).notNull().default("#020617"),
  cardBgColor: varchar("card_bg_color", { length: 7 }).notNull().default("#ffffff"),
  cardTextColor: varchar("card_text_color", { length: 7 }).notNull().default("#020617"),
  supportEmail: varchar("support_email", { length: 255 }),
  membershipFee: integer("membership_fee").notNull().default(999),
  membershipPricing: jsonb("membership_pricing")
    .notNull()
    .$type<Array<{ months: number; label: string; price: number; badge?: string }>>()
    .default(
      sql`'[
        {"months": 1, "label": "1 Month", "price": 999, "badge": ""},
        {"months": 3, "label": "3 Months", "price": 2499, "badge": "Popular"},
        {"months": 6, "label": "6 Months", "price": 4499, "badge": "Save 25%"},
        {"months": 12, "label": "1 Year", "price": 7999, "badge": "Best Value"}
      ]'::jsonb`
    ),
  updatedAt: timestamp("updated_at")
    .notNull()
    .defaultNow()
    .$onUpdate(() => new Date()),
});

// ─── CATEGORIES ───────────────────────────────────────────────────────────────

export const categories = pgTable(
  "categories",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    name: varchar("name", { length: 100 }).notNull(),
    slug: varchar("slug", { length: 120 }).notNull(),
    description: varchar("description", { length: 500 }),
    imageUrl: varchar("image_url", { length: 500 }),
    imagePublicId: varchar("image_public_id", { length: 255 }),
    sortOrder: smallint("sort_order").notNull().default(0),
    isActive: boolean("is_active").notNull().default(true),
    createdAt: timestamp("created_at").notNull().defaultNow(),
    updatedAt: timestamp("updated_at")
      .notNull()
      .defaultNow()
      .$onUpdate(() => new Date()),
    deletedAt: timestamp("deleted_at"),
  },
  (t) => ({
    slugIdx: uniqueIndex("categories_slug_idx").on(t.slug),
    activeIdx: index("categories_active_idx").on(t.isActive, t.sortOrder),
  })
);

// ─── PRODUCTS ─────────────────────────────────────────────────────────────────

export const products = pgTable(
  "products",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    categoryId: uuid("category_id").references(() => categories.id, {
      onDelete: "set null",
    }),
    name: varchar("name", { length: 200 }).notNull(),
    slug: varchar("slug", { length: 220 }).notNull(),
    description: text("description"),
    shortDescription: varchar("short_description", { length: 300 }),

    // Prices stored as integers (paisa) to avoid floating-point issues
    // Rs. 7,800 → 780000 paisa. Display: price / 100
    priceInPaisa: integer("price_in_paisa").notNull(),
    compareAtPriceInPaisa: integer("compare_at_price_in_paisa"), // crossed-out price
    costPriceInPaisa: integer("cost_price_in_paisa"), // private, for margin

    stock: integer("stock").notNull().default(0),
    trackStock: boolean("track_stock").notNull().default(false),
    lowStockThreshold: smallint("low_stock_threshold").notNull().default(10),
    popupPriority: smallint("popup_priority").notNull().default(5),
    sku: varchar("sku", { length: 100 }),
    weightGrams: smallint("weight_grams"), // for shipping calc

    // Images stored as JSONB array — avoids a product_images join table
    // [{url, publicId, alt, isCover, color?, colors?, fit?, position?, scale?}]
    images: jsonb("images")
      .notNull()
      .$type<
        Array<{
          url: string;
          publicId: string;
          alt: string;
          isCover: boolean;
          color?: string;
          colors?: string[];
          fit?: "contain" | "cover";
          aspect?: "square" | "portrait" | "landscape";
          position?: "center" | "top" | "bottom";
          scale?: number;
        }>
      >()
      .default(sql`'[]'::jsonb`),

    // Variants stored as JSONB — most products have 0-2 variant types
    // [{type:'size', options:[{label:'L',priceModifier:0,stock:10}]}]
    variants: jsonb("variants")
      .$type<
        Array<{
          type: string;
          options: Array<{
            label: string;
            priceModifier: number;
            stock: number;
          }>;
        }>
      >()
      .default(sql`'[]'::jsonb`),

    // SEO
    metaTitle: varchar("meta_title", { length: 200 }),
    metaDescription: varchar("meta_description", { length: 320 }),

    isFeatured: boolean("is_featured").notNull().default(false),
    isActive: boolean("is_active").notNull().default(true),

    // Denormalized counters — updated via triggers, no expensive COUNT() queries
    totalSales: integer("total_sales").notNull().default(0),
    totalViews: integer("total_views").notNull().default(0),
    averageRating: decimal("average_rating", { precision: 3, scale: 2 }).default("0"),
    reviewCount: integer("review_count").notNull().default(0),

    createdAt: timestamp("created_at").notNull().defaultNow(),
    updatedAt: timestamp("updated_at")
      .notNull()
      .defaultNow()
      .$onUpdate(() => new Date()),
    deletedAt: timestamp("deleted_at"),
  },
  (t) => ({
    slugIdx: uniqueIndex("products_slug_idx").on(t.slug),
    categoryIdx: index("products_category_idx").on(t.categoryId, t.isActive),
    featuredIdx: index("products_featured_idx").on(t.isFeatured, t.isActive),
    salesIdx: index("products_sales_idx").on(t.totalSales),
    skuIdx: index("products_sku_idx").on(t.sku),
  })
);

// ─── RELATED PRODUCTS ─────────────────────────────────────────────────────────
// Admin manually links products for combos / upsells / cross-sells

export const relatedProducts = pgTable(
  "related_products",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    productId: uuid("product_id")
      .notNull()
      .references(() => products.id, { onDelete: "cascade" }),
    relatedProductId: uuid("related_product_id")
      .notNull()
      .references(() => products.id, { onDelete: "cascade" }),
    // "combo" = bundle deal, "upsell" = upgrade, "cross" = add-on
    relationshipType: varchar("relationship_type", { length: 10 })
      .notNull()
      .default("cross"),
    sortOrder: smallint("sort_order").notNull().default(0),
  },
  (t) => ({
    pairIdx: uniqueIndex("related_products_pair_idx").on(
      t.productId,
      t.relatedProductId
    ),
    productIdx: index("related_products_product_idx").on(t.productId),
  })
);

// ─── DEALS ────────────────────────────────────────────────────────────────────

export const deals = pgTable(
  "deals",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    name: varchar("name", { length: 150 }).notNull(),
    type: dealTypeEnum("type").notNull(),
    scope: dealScopeEnum("scope").notNull().default("all"),
    // For percentage: 0-100, for fixed: amount in paisa
    value: integer("value").notNull(),
    // For buy_x_get_y
    buyQuantity: smallint("buy_quantity"),
    getQuantity: smallint("get_quantity"),
    // Min order in paisa to qualify
    minOrderInPaisa: integer("min_order_in_paisa").notNull().default(0),
    // Scope: category_id or product UUIDs
    categoryId: uuid("category_id").references(() => categories.id, {
      onDelete: "set null",
    }),
    // Array of product UUIDs for targeted deals
    productIds: jsonb("product_ids")
      .$type<string[]>()
      .default(sql`'[]'::jsonb`),
    startsAt: timestamp("starts_at").notNull(),
    endsAt: timestamp("ends_at"),
    isActive: boolean("is_active").notNull().default(true),
    proOnly: boolean("pro_only").notNull().default(false),
    // Track revenue generated by this deal
    revenueGenerated: integer("revenue_generated").notNull().default(0),
    createdAt: timestamp("created_at").notNull().defaultNow(),
    deletedAt: timestamp("deleted_at"),
  },
  (t) => ({
    activeIdx: index("deals_active_idx").on(t.isActive, t.startsAt, t.endsAt),
  })
);

// ─── COUPONS ──────────────────────────────────────────────────────────────────

export const coupons = pgTable(
  "coupons",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    code: varchar("code", { length: 30 }).notNull(),
    type: couponTypeEnum("type").notNull(),
    // percentage: 0-100, fixed: paisa, free_shipping: ignored
    value: integer("value").notNull().default(0),
    minOrderInPaisa: integer("min_order_in_paisa").notNull().default(0),
    usageLimit: integer("usage_limit"), // null = unlimited
    usedCount: integer("used_count").notNull().default(0),
    perCustomerLimit: smallint("per_customer_limit").notNull().default(1),
    expiresAt: timestamp("expires_at"),
    isActive: boolean("is_active").notNull().default(true),
    createdAt: timestamp("created_at").notNull().defaultNow(),
    deletedAt: timestamp("deleted_at"),
  },
  (t) => ({
    codeIdx: uniqueIndex("coupons_code_idx").on(t.code),
    activeIdx: index("coupons_active_idx").on(t.isActive),
  })
);

// Track per-customer coupon usage
export const couponUsage = pgTable(
  "coupon_usage",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    couponId: uuid("coupon_id")
      .notNull()
      .references(() => coupons.id, { onDelete: "cascade" }),
    userId: uuid("user_id").references(() => users.id, { onDelete: "set null" }),
    // For guest users
    guestEmail: varchar("guest_email", { length: 255 }),
    usedAt: timestamp("used_at").notNull().defaultNow(),
  },
  (t) => ({
    couponUserIdx: index("coupon_usage_coupon_user_idx").on(
      t.couponId,
      t.userId
    ),
  })
);

// ─── ORDERS ───────────────────────────────────────────────────────────────────

export const orders = pgTable(
  "orders",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    // Friendly order number displayed to customers: ORD-2847
    orderNumber: varchar("order_number", { length: 20 }).notNull(),
    userId: uuid("user_id").references(() => users.id, { onDelete: "set null" }),

    // Snapshot of shipping address at time of order
    shippingAddress: jsonb("shipping_address")
      .notNull()
      .$type<{
        name: string;
        phone: string;
        address: string;
        city: string;
        province: string;
      }>(),

    status: orderStatusEnum("status").notNull().default("pending"),
    source: orderSourceEnum("source").notNull().default("website"),
    paymentMethod: paymentMethodEnum("payment_method").notNull().default("cod"),
    isPaid: boolean("is_paid").notNull().default(false),
    paymentReceiptUrl: varchar("payment_receipt_url", { length: 500 }),
    paymentReceiptPublicId: varchar("payment_receipt_public_id", { length: 255 }),

    // All amounts in paisa
    subtotalInPaisa: integer("subtotal_in_paisa").notNull(),
    shippingFeeInPaisa: integer("shipping_fee_in_paisa").notNull().default(0),
    discountInPaisa: integer("discount_in_paisa").notNull().default(0),
    totalInPaisa: integer("total_in_paisa").notNull(),

    // Applied coupon code (snapshot)
    couponCode: varchar("coupon_code", { length: 30 }),
    couponId: uuid("coupon_id").references(() => coupons.id, {
      onDelete: "set null",
    }),

    notes: varchar("notes", { length: 500 }),
    adminNotes: varchar("admin_notes", { length: 500 }),

    // Tracking
    trackingNumber: varchar("tracking_number", { length: 100 }),
    shippedAt: timestamp("shipped_at"),
    deliveredAt: timestamp("delivered_at"),

    createdAt: timestamp("created_at").notNull().defaultNow(),
    updatedAt: timestamp("updated_at")
      .notNull()
      .defaultNow()
      .$onUpdate(() => new Date()),
    deletedAt: timestamp("deleted_at"),
  },
  (t) => ({
    orderNumberIdx: uniqueIndex("orders_order_number_idx").on(t.orderNumber),
    userIdx: index("orders_user_idx").on(t.userId, t.createdAt),
    statusIdx: index("orders_status_idx").on(t.status, t.createdAt),
    createdAtIdx: index("orders_created_at_idx").on(t.createdAt),
  })
);

export const orderItems = pgTable(
  "order_items",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    orderId: uuid("order_id")
      .notNull()
      .references(() => orders.id, { onDelete: "cascade" }),
    productId: uuid("product_id").references(() => products.id, {
      onDelete: "set null",
    }),
    // Snapshot of product at time of order — survives product deletion/edits
    productSnapshot: jsonb("product_snapshot")
      .notNull()
      .$type<{
        name: string;
        sku: string | null;
        imageUrl: string;
        selectedVariants: Record<string, string>;
      }>(),
    quantity: smallint("quantity").notNull(),
    // Price locked at time of order (in paisa)
    unitPriceInPaisa: integer("unit_price_in_paisa").notNull(),
    totalInPaisa: integer("total_in_paisa").notNull(),
  },
  (t) => ({
    orderIdx: index("order_items_order_idx").on(t.orderId),
    productIdx: index("order_items_product_idx").on(t.productId),
  })
);

// ─── REVIEWS ──────────────────────────────────────────────────────────────────

export const reviews = pgTable(
  "reviews",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    productId: uuid("product_id")
      .notNull()
      .references(() => products.id, { onDelete: "cascade" }),
    userId: uuid("user_id").references(() => users.id, { onDelete: "set null" }),
    // Allow guest reviews
    guestName: varchar("guest_name", { length: 100 }),
    rating: smallint("rating").notNull(), // 1-5
    title: varchar("title", { length: 150 }),
    comment: text("comment"),
    imageUrl: varchar("image_url", { length: 500 }),
    imagePublicId: varchar("image_public_id", { length: 255 }),
    // Admin approves before making public
    // User sees "submitted" but doesn't know if approved or not
    isApproved: boolean("is_approved").notNull().default(false),
    // Admin can mark as featured (shown first)
    isFeatured: boolean("is_featured").notNull().default(false),
    createdAt: timestamp("created_at").notNull().defaultNow(),
  },
  (t) => ({
    productIdx: index("reviews_product_idx").on(
      t.productId,
      t.isApproved,
      t.createdAt
    ),
    userProductIdx: uniqueIndex("reviews_user_product_idx").on(
      t.userId,
      t.productId
    ),
  })
);

// ─── ANALYTICS EVENTS ─────────────────────────────────────────────────────────
// Lightweight — auto-purged after 90 days. No PII stored, only hashed IPs.

export const analyticsEvents = pgTable(
  "analytics_events",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    // Anonymous session (localStorage uuid, 30-day lifetime)
    sessionId: varchar("session_id", { length: 36 }).notNull(),
    userId: uuid("user_id").references(() => users.id, { onDelete: "set null" }),
    eventType: eventTypeEnum("event_type").notNull(),
    productId: uuid("product_id").references(() => products.id, {
      onDelete: "set null",
    }),
    categoryId: uuid("category_id").references(() => categories.id, {
      onDelete: "set null",
    }),
    // Flexible metadata: search query, scroll depth, etc.
    metadata: jsonb("metadata").$type<Record<string, unknown>>(),
    // Privacy: only store hashed IP (SHA256 first 16 chars)
    ipHash: varchar("ip_hash", { length: 16 }),
    // mobile | tablet | desktop
    deviceType: varchar("device_type", { length: 10 }),
    createdAt: timestamp("created_at").notNull().defaultNow(),
  },
  (t) => ({
    productEventIdx: index("ae_product_event_idx").on(
      t.productId,
      t.eventType,
      t.createdAt
    ),
    sessionIdx: index("ae_session_idx").on(t.sessionId, t.createdAt),
    createdAtIdx: index("ae_created_at_idx").on(t.createdAt),
  })
);

// ─── WISHLIST ─────────────────────────────────────────────────────────────────

export const wishlists = pgTable(
  "wishlists",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    userId: uuid("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    productId: uuid("product_id")
      .notNull()
      .references(() => products.id, { onDelete: "cascade" }),
    createdAt: timestamp("created_at").notNull().defaultNow(),
  },
  (t) => ({
    userProductIdx: uniqueIndex("wishlists_user_product_idx").on(
      t.userId,
      t.productId
    ),
    userIdx: index("wishlists_user_idx").on(t.userId),
  })
);

// ─── COIN TRANSACTIONS ────────────────────────────────────────────────────────
// Track earn/spend history for the coin reward system

export const coinTransactions = pgTable(
  "coin_transactions",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    userId: uuid("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    amount: integer("amount").notNull(), // positive = earned, negative = spent
    reason: varchar("reason", { length: 100 }).notNull(),
    orderId: uuid("order_id").references(() => orders.id, {
      onDelete: "set null",
    }),
    createdAt: timestamp("created_at").notNull().defaultNow(),
  },
  (t) => ({
    userIdx: index("coin_tx_user_idx").on(t.userId, t.createdAt),
  })
);

// ─── CONTACT MESSAGES ─────────────────────────────────────────────────────────
// Stores submissions from the public contact form

export const contactMessages = pgTable(
  "contact_messages",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    name: varchar("name", { length: 100 }).notNull(),
    email: varchar("email", { length: 255 }).notNull(),
    subject: varchar("subject", { length: 200 }),
    message: text("message").notNull(),
    isRead: boolean("is_read").notNull().default(false),
    createdAt: timestamp("created_at").notNull().defaultNow(),
  },
  (t) => ({
    readIdx: index("contact_messages_read_idx").on(t.isRead, t.createdAt),
  })
);

// ─── SURVEY RESPONSES ─────────────────────────────────────────────────────────
// Stores feedback from the homepage survey widget

export const orderNumberSeq = pgSequence("order_number_seq", {
  startWith: 1,
  increment: 1,
});

export const surveyResponses = pgTable(
  "survey_responses",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    userId: uuid("user_id").references(() => users.id, { onDelete: "set null" }),
    selections: jsonb("selections").notNull().$type<string[]>(),
    createdAt: timestamp("created_at").notNull().defaultNow(),
  },
  (t) => ({
    userIdx: index("survey_responses_user_idx").on(t.userId),
    userUniqueIdx: uniqueIndex("survey_responses_user_unique_idx")
      .on(t.userId)
      .where(sql`${t.userId} IS NOT NULL`),
  })
);

// ─── MEMBERSHIP REQUESTS ──────────────────────────────────────────────────
// Users upload proof of payment to become 'Pro' members
export const membershipStatusEnum = pgEnum("membership_status", ["pending", "approved", "rejected"]);

export const membershipRequests = pgTable(
  "membership_requests",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    userId: uuid("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    receiptUrl: varchar("receipt_url", { length: 500 }).notNull(),
    receiptPublicId: varchar("receipt_public_id", { length: 255 }).notNull(),
    paymentMethod: varchar("payment_method", { length: 50 }).notNull(), // e.g., "jazzcash", "bank"
    amount: integer("amount").notNull().default(999),
    durationMonths: smallint("duration_months").notNull().default(1),
    status: membershipStatusEnum("status").notNull().default("pending"),
    adminNotes: text("admin_notes"),
    createdAt: timestamp("created_at").notNull().defaultNow(),
    updatedAt: timestamp("updated_at")
      .notNull()
      .defaultNow()
      .$onUpdate(() => new Date()),
  },
  (t) => ({
    userIdx: index("membership_req_user_idx").on(t.userId),
    statusIdx: index("membership_req_status_idx").on(t.status),
  })
);

// ─── RELATIONS ────────────────────────────────────────────────────────────────

export const usersRelations = relations(users, ({ many }) => ({
  accounts: many(accounts),
  sessions: many(sessions),
  orders: many(orders),
  reviews: many(reviews),
  wishlists: many(wishlists),
  coinTransactions: many(coinTransactions),
  notifications: many(notifications),

}));

export const accountsRelations = relations(accounts, ({ one }) => ({
  user: one(users, { fields: [accounts.userId], references: [users.id] }),
}));

export const sessionsRelations = relations(sessions, ({ one }) => ({
  user: one(users, { fields: [sessions.userId], references: [users.id] }),
}));

export const categoriesRelations = relations(categories, ({ many }) => ({
  products: many(products),
}));

export const productsRelations = relations(products, ({ one, many }) => ({
  category: one(categories, {
    fields: [products.categoryId],
    references: [categories.id],
  }),
  orderItems: many(orderItems),
  reviews: many(reviews),
  wishlists: many(wishlists),
  relatedProducts: many(relatedProducts, { relationName: "productRelations" }),
  relatedTo: many(relatedProducts, { relationName: "relatedToRelations" }),
}));

export const relatedProductsRelations = relations(relatedProducts, ({ one }) => ({
  product: one(products, {
    fields: [relatedProducts.productId],
    references: [products.id],
    relationName: "productRelations",
  }),
  relatedProduct: one(products, {
    fields: [relatedProducts.relatedProductId],
    references: [products.id],
    relationName: "relatedToRelations",
  }),
}));

export const ordersRelations = relations(orders, ({ one, many }) => ({
  user: one(users, { fields: [orders.userId], references: [users.id] }),
  items: many(orderItems),
  coupon: one(coupons, {
    fields: [orders.couponId],
    references: [coupons.id],
  }),
}));

export const orderItemsRelations = relations(orderItems, ({ one }) => ({
  order: one(orders, { fields: [orderItems.orderId], references: [orders.id] }),
  product: one(products, {
    fields: [orderItems.productId],
    references: [products.id],
  }),
}));

export const reviewsRelations = relations(reviews, ({ one }) => ({
  product: one(products, {
    fields: [reviews.productId],
    references: [products.id],
  }),
  user: one(users, { fields: [reviews.userId], references: [users.id] }),
}));

export const dealsRelations = relations(deals, ({ one }) => ({
  category: one(categories, {
    fields: [deals.categoryId],
    references: [categories.id],
  }),
}));

export const couponsRelations = relations(coupons, ({ many }) => ({
  usage: many(couponUsage),
  orders: many(orders),
}));

export const couponUsageRelations = relations(couponUsage, ({ one }) => ({
  coupon: one(coupons, {
    fields: [couponUsage.couponId],
    references: [coupons.id],
  }),
  user: one(users, { fields: [couponUsage.userId], references: [users.id] }),
}));

export const analyticsEventsRelations = relations(analyticsEvents, ({ one }) => ({
  user: one(users, {
    fields: [analyticsEvents.userId],
    references: [users.id],
  }),
  product: one(products, {
    fields: [analyticsEvents.productId],
    references: [products.id],
  }),
  category: one(categories, {
    fields: [analyticsEvents.categoryId],
    references: [categories.id],
  }),
}));

export const wishlistsRelations = relations(wishlists, ({ one }) => ({
  user: one(users, { fields: [wishlists.userId], references: [users.id] }),
  product: one(products, {
    fields: [wishlists.productId],
    references: [products.id],
  }),
}));

export const coinTransactionsRelations = relations(coinTransactions, ({ one }) => ({
  user: one(users, {
    fields: [coinTransactions.userId],
    references: [users.id],
  }),
  order: one(orders, {
    fields: [coinTransactions.orderId],
    references: [orders.id],
  }),
}));

// ─── BLOG POSTS ───────────────────────────────────────────────────────────────
// Content + SEO marketing pages

export const blogPosts = pgTable(
  "blog_posts",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    title: varchar("title", { length: 200 }).notNull(),
    slug: varchar("slug", { length: 220 }).notNull(),
    excerpt: varchar("excerpt", { length: 500 }),
    content: text("content"), // rich HTML content

    // Media
    coverImageUrl: varchar("cover_image_url", { length: 500 }),
    coverImagePublicId: varchar("cover_image_public_id", { length: 255 }),

    // Author
    authorName: varchar("author_name", { length: 150 }).notNull().default("ShopOS Editorial"),

    // SEO
    metaTitle: varchar("meta_title", { length: 200 }),
    metaDescription: varchar("meta_description", { length: 320 }),
    tags: jsonb("tags")
      .$type<string[]>()
      .default(sql`'[]'::jsonb`),

    // State
    isPublished: boolean("is_published").notNull().default(false),
    publishedAt: timestamp("published_at"),

    createdAt: timestamp("created_at").notNull().defaultNow(),
    updatedAt: timestamp("updated_at")
      .notNull()
      .defaultNow()
      .$onUpdate(() => new Date()),
  },
  (t) => ({
    slugIdx: uniqueIndex("blog_posts_slug_idx").on(t.slug),
    publishedIdx: index("blog_posts_published_idx").on(t.isPublished, t.publishedAt),
  })
);

// ─── NOTIFICATIONS ────────────────────────────────────────────────────────────
export const notifications = pgTable(
  "notifications",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    userId: uuid("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    type: varchar("type", { length: 50 }).notNull().default("warning"),
    title: varchar("title", { length: 200 }).notNull(),
    body: text("body").notNull(),
    isRead: boolean("is_read").notNull().default(false),
    createdAt: timestamp("created_at").notNull().defaultNow(),
  },
  (t) => ({
    userIdx: index("notifications_user_idx").on(t.userId, t.createdAt),
    readIdx: index("notifications_read_idx").on(t.userId, t.isRead),
  })
);

export type Notification = typeof notifications.$inferSelect;


// ─── TYPE EXPORTS ─────────────────────────────────────────────────────────────

export type User = typeof users.$inferSelect;
export type NewUser = typeof users.$inferInsert;
export type Product = typeof products.$inferSelect;
export type NewProduct = typeof products.$inferInsert;
export type Category = typeof categories.$inferSelect;
export type NewCategory = typeof categories.$inferInsert;
export type Order = typeof orders.$inferSelect;
export type NewOrder = typeof orders.$inferInsert;
export type OrderItem = typeof orderItems.$inferSelect;
export type Deal = typeof deals.$inferSelect;
export type Coupon = typeof coupons.$inferSelect;
export type Review = typeof reviews.$inferSelect;
export type AnalyticsEvent = typeof analyticsEvents.$inferSelect;
export type BrandSettings = typeof brandSettings.$inferSelect;
export type WishlistItem = typeof wishlists.$inferSelect;
export type ContactMessage = typeof contactMessages.$inferSelect;
export type SurveyResponse = typeof surveyResponses.$inferSelect;
export type BlogPost = typeof blogPosts.$inferSelect;
export type NewBlogPost = typeof blogPosts.$inferInsert;
