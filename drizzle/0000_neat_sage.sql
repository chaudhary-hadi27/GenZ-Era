CREATE TYPE "public"."coupon_type" AS ENUM('percentage', 'fixed', 'free_shipping', 'first_order', 'pro_only');--> statement-breakpoint
CREATE TYPE "public"."deal_scope" AS ENUM('all', 'category', 'products', 'combo');--> statement-breakpoint
CREATE TYPE "public"."deal_type" AS ENUM('percentage', 'fixed', 'buy_x_get_y', 'bundle', 'free_shipping');--> statement-breakpoint
CREATE TYPE "public"."event_type" AS ENUM('product_view', 'category_view', 'search', 'add_to_cart', 'remove_from_cart', 'checkout_start', 'purchase', 'wishlist_add');--> statement-breakpoint
CREATE TYPE "public"."hero_type" AS ENUM('image', 'video');--> statement-breakpoint
CREATE TYPE "public"."membership_status" AS ENUM('pending', 'approved', 'rejected');--> statement-breakpoint
CREATE TYPE "public"."order_source" AS ENUM('website', 'whatsapp', 'instagram', 'facebook', 'phone', 'walkin');--> statement-breakpoint
CREATE TYPE "public"."order_status" AS ENUM('pending', 'confirmed', 'processing', 'shipped', 'delivered', 'cancelled', 'refunded');--> statement-breakpoint
CREATE TYPE "public"."payment_method" AS ENUM('cod', 'jazzcash', 'easypaisa', 'bank_transfer', 'card');--> statement-breakpoint
CREATE TYPE "public"."user_role" AS ENUM('customer', 'admin');--> statement-breakpoint
CREATE SEQUENCE "public"."order_number_seq" INCREMENT BY 1 MINVALUE 1 MAXVALUE 9223372036854775807 START WITH 1 CACHE 1;--> statement-breakpoint
CREATE TABLE "accounts" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"user_id" uuid NOT NULL,
	"type" varchar(50) NOT NULL,
	"provider" varchar(50) NOT NULL,
	"provider_account_id" varchar(255) NOT NULL,
	"refresh_token" text,
	"access_token" text,
	"expires_at" integer,
	"token_type" varchar(50),
	"scope" varchar(500),
	"id_token" text,
	"session_state" varchar(500)
);
--> statement-breakpoint
CREATE TABLE "analytics_events" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"session_id" varchar(36) NOT NULL,
	"user_id" uuid,
	"event_type" "event_type" NOT NULL,
	"product_id" uuid,
	"category_id" uuid,
	"metadata" jsonb,
	"ip_hash" varchar(16),
	"device_type" varchar(10),
	"created_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "blog_posts" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"title" varchar(200) NOT NULL,
	"slug" varchar(220) NOT NULL,
	"excerpt" varchar(500),
	"content" text,
	"cover_image_url" varchar(500),
	"cover_image_public_id" varchar(255),
	"author_name" varchar(150) DEFAULT 'ShopOS Editorial' NOT NULL,
	"meta_title" varchar(200),
	"meta_description" varchar(320),
	"tags" jsonb DEFAULT '[]'::jsonb,
	"is_published" boolean DEFAULT false NOT NULL,
	"published_at" timestamp,
	"created_at" timestamp DEFAULT now() NOT NULL,
	"updated_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "brand_settings" (
	"id" smallint PRIMARY KEY DEFAULT 1 NOT NULL,
	"name" varchar(100) DEFAULT 'My Store' NOT NULL,
	"logo_url" varchar(500),
	"logo_public_id" varchar(255),
	"primary_color" varchar(7) DEFAULT '#0f0f1a' NOT NULL,
	"accent_color" varchar(7) DEFAULT '#e94560' NOT NULL,
	"font_family" varchar(50) DEFAULT 'jakarta' NOT NULL,
	"social_links" jsonb DEFAULT '[]'::jsonb NOT NULL,
	"custom_links" jsonb DEFAULT '[]'::jsonb NOT NULL,
	"hero_type" "hero_type" DEFAULT 'image' NOT NULL,
	"hero_media_url" varchar(500),
	"hero_media_public_id" varchar(255),
	"hero_title" varchar(200),
	"hero_subtitle" varchar(500),
	"hero_cta_text" varchar(80) DEFAULT 'Shop Now',
	"free_shipping_threshold" integer DEFAULT 2000 NOT NULL,
	"pwa_enabled" boolean DEFAULT true NOT NULL,
	"pwa_install_delay_sec" smallint DEFAULT 8 NOT NULL,
	"whatsapp_number" varchar(20),
	"whatsapp_group_link" varchar(500),
	"whatsapp_community_link" varchar(500),
	"trust_avatars" jsonb DEFAULT '[]'::jsonb NOT NULL,
	"hero_testimonial" jsonb DEFAULT '{"text": "Absolutely amazing quality! Delivered within the same day. This is the only place I shop from now.", "author": "Fatima, Karachi", "rating": 5}'::jsonb,
	"hero_product_config" jsonb DEFAULT '{"scale": 1, "x": 0, "y": 0, "blur": 0}'::jsonb,
	"payment_credentials" jsonb DEFAULT '[]'::jsonb NOT NULL,
	"marketing_modules" jsonb DEFAULT '[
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
    ]'::jsonb NOT NULL,
	"review_moderation_enabled" boolean DEFAULT true NOT NULL,
	"theme" varchar(20) DEFAULT 'light' NOT NULL,
	"header_bg_color" varchar(7) DEFAULT '#ffffff' NOT NULL,
	"header_text_color" varchar(7) DEFAULT '#020617' NOT NULL,
	"footer_bg_color" varchar(7) DEFAULT '#ffffff' NOT NULL,
	"footer_text_color" varchar(7) DEFAULT '#64748b' NOT NULL,
	"button_bg_color" varchar(7) DEFAULT '#e94560' NOT NULL,
	"button_text_color" varchar(7) DEFAULT '#ffffff' NOT NULL,
	"body_bg_color" varchar(7) DEFAULT '#ffffff' NOT NULL,
	"body_text_color" varchar(7) DEFAULT '#020617' NOT NULL,
	"card_bg_color" varchar(7) DEFAULT '#ffffff' NOT NULL,
	"card_text_color" varchar(7) DEFAULT '#020617' NOT NULL,
	"membership_fee" integer DEFAULT 999 NOT NULL,
	"updated_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "categories" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"name" varchar(100) NOT NULL,
	"slug" varchar(120) NOT NULL,
	"description" varchar(500),
	"image_url" varchar(500),
	"image_public_id" varchar(255),
	"sort_order" smallint DEFAULT 0 NOT NULL,
	"is_active" boolean DEFAULT true NOT NULL,
	"created_at" timestamp DEFAULT now() NOT NULL,
	"updated_at" timestamp DEFAULT now() NOT NULL,
	"deleted_at" timestamp
);
--> statement-breakpoint
CREATE TABLE "coin_transactions" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"user_id" uuid NOT NULL,
	"amount" integer NOT NULL,
	"reason" varchar(100) NOT NULL,
	"order_id" uuid,
	"created_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "contact_messages" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"name" varchar(100) NOT NULL,
	"email" varchar(255) NOT NULL,
	"subject" varchar(200),
	"message" text NOT NULL,
	"is_read" boolean DEFAULT false NOT NULL,
	"created_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "coupon_usage" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"coupon_id" uuid NOT NULL,
	"user_id" uuid,
	"guest_email" varchar(255),
	"used_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "coupons" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"code" varchar(30) NOT NULL,
	"type" "coupon_type" NOT NULL,
	"value" integer DEFAULT 0 NOT NULL,
	"min_order_in_paisa" integer DEFAULT 0 NOT NULL,
	"usage_limit" integer,
	"used_count" integer DEFAULT 0 NOT NULL,
	"per_customer_limit" smallint DEFAULT 1 NOT NULL,
	"expires_at" timestamp,
	"is_active" boolean DEFAULT true NOT NULL,
	"created_at" timestamp DEFAULT now() NOT NULL,
	"deleted_at" timestamp
);
--> statement-breakpoint
CREATE TABLE "deals" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"name" varchar(150) NOT NULL,
	"type" "deal_type" NOT NULL,
	"scope" "deal_scope" DEFAULT 'all' NOT NULL,
	"value" integer NOT NULL,
	"buy_quantity" smallint,
	"get_quantity" smallint,
	"min_order_in_paisa" integer DEFAULT 0 NOT NULL,
	"category_id" uuid,
	"product_ids" jsonb DEFAULT '[]'::jsonb,
	"starts_at" timestamp NOT NULL,
	"ends_at" timestamp,
	"is_active" boolean DEFAULT true NOT NULL,
	"revenue_generated" integer DEFAULT 0 NOT NULL,
	"created_at" timestamp DEFAULT now() NOT NULL,
	"deleted_at" timestamp
);
--> statement-breakpoint
CREATE TABLE "membership_requests" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"user_id" uuid NOT NULL,
	"receipt_url" varchar(500) NOT NULL,
	"receipt_public_id" varchar(255) NOT NULL,
	"payment_method" varchar(50) NOT NULL,
	"amount" integer DEFAULT 999 NOT NULL,
	"duration_months" smallint DEFAULT 1 NOT NULL,
	"status" "membership_status" DEFAULT 'pending' NOT NULL,
	"admin_notes" text,
	"created_at" timestamp DEFAULT now() NOT NULL,
	"updated_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "notifications" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"user_id" uuid NOT NULL,
	"type" varchar(50) DEFAULT 'warning' NOT NULL,
	"title" varchar(200) NOT NULL,
	"body" text NOT NULL,
	"is_read" boolean DEFAULT false NOT NULL,
	"created_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "order_items" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"order_id" uuid NOT NULL,
	"product_id" uuid,
	"product_snapshot" jsonb NOT NULL,
	"quantity" smallint NOT NULL,
	"unit_price_in_paisa" integer NOT NULL,
	"total_in_paisa" integer NOT NULL
);
--> statement-breakpoint
CREATE TABLE "orders" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"order_number" varchar(20) NOT NULL,
	"user_id" uuid,
	"shipping_address" jsonb NOT NULL,
	"status" "order_status" DEFAULT 'pending' NOT NULL,
	"source" "order_source" DEFAULT 'website' NOT NULL,
	"payment_method" "payment_method" DEFAULT 'cod' NOT NULL,
	"is_paid" boolean DEFAULT false NOT NULL,
	"payment_receipt_url" varchar(500),
	"payment_receipt_public_id" varchar(255),
	"subtotal_in_paisa" integer NOT NULL,
	"discount_in_paisa" integer DEFAULT 0 NOT NULL,
	"total_in_paisa" integer NOT NULL,
	"coupon_code" varchar(30),
	"coupon_id" uuid,
	"notes" varchar(500),
	"admin_notes" varchar(500),
	"tracking_number" varchar(100),
	"shipped_at" timestamp,
	"delivered_at" timestamp,
	"created_at" timestamp DEFAULT now() NOT NULL,
	"updated_at" timestamp DEFAULT now() NOT NULL,
	"deleted_at" timestamp
);
--> statement-breakpoint
CREATE TABLE "products" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"category_id" uuid,
	"name" varchar(200) NOT NULL,
	"slug" varchar(220) NOT NULL,
	"description" text,
	"short_description" varchar(300),
	"price_in_paisa" integer NOT NULL,
	"compare_at_price_in_paisa" integer,
	"cost_price_in_paisa" integer,
	"stock" integer DEFAULT 0 NOT NULL,
	"low_stock_threshold" smallint DEFAULT 10 NOT NULL,
	"sku" varchar(100),
	"weight_grams" smallint,
	"images" jsonb DEFAULT '[]'::jsonb NOT NULL,
	"variants" jsonb DEFAULT '[]'::jsonb,
	"meta_title" varchar(200),
	"meta_description" varchar(320),
	"is_featured" boolean DEFAULT false NOT NULL,
	"is_active" boolean DEFAULT true NOT NULL,
	"total_sales" integer DEFAULT 0 NOT NULL,
	"total_views" integer DEFAULT 0 NOT NULL,
	"average_rating" numeric(3, 2) DEFAULT '0',
	"review_count" integer DEFAULT 0 NOT NULL,
	"created_at" timestamp DEFAULT now() NOT NULL,
	"updated_at" timestamp DEFAULT now() NOT NULL,
	"deleted_at" timestamp
);
--> statement-breakpoint
CREATE TABLE "related_products" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"product_id" uuid NOT NULL,
	"related_product_id" uuid NOT NULL,
	"relationship_type" varchar(10) DEFAULT 'cross' NOT NULL,
	"sort_order" smallint DEFAULT 0 NOT NULL
);
--> statement-breakpoint
CREATE TABLE "reviews" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"product_id" uuid NOT NULL,
	"user_id" uuid,
	"guest_name" varchar(100),
	"rating" smallint NOT NULL,
	"title" varchar(150),
	"comment" text,
	"image_url" varchar(500),
	"image_public_id" varchar(255),
	"is_approved" boolean DEFAULT false NOT NULL,
	"is_featured" boolean DEFAULT false NOT NULL,
	"created_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "sessions" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"session_token" varchar(500) NOT NULL,
	"user_id" uuid NOT NULL,
	"expires" timestamp NOT NULL,
	CONSTRAINT "sessions_session_token_unique" UNIQUE("session_token")
);
--> statement-breakpoint
CREATE TABLE "survey_responses" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"user_id" uuid,
	"selections" jsonb NOT NULL,
	"created_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "users" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"name" varchar(100) NOT NULL,
	"email" varchar(255) NOT NULL,
	"email_verified" timestamp,
	"image" varchar(500),
	"password_hash" varchar(255),
	"role" "user_role" DEFAULT 'customer' NOT NULL,
	"is_pro" boolean DEFAULT false NOT NULL,
	"pro_expires_at" timestamp,
	"pro_granted_at" timestamp,
	"coins" integer DEFAULT 0 NOT NULL,
	"default_address" jsonb,
	"is_active" boolean DEFAULT true NOT NULL,
	"created_at" timestamp DEFAULT now() NOT NULL,
	"updated_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "verification_tokens" (
	"identifier" varchar(255) NOT NULL,
	"token" varchar(500) NOT NULL,
	"expires" timestamp NOT NULL,
	CONSTRAINT "verification_tokens_token_unique" UNIQUE("token")
);
--> statement-breakpoint
CREATE TABLE "wishlists" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"user_id" uuid NOT NULL,
	"product_id" uuid NOT NULL,
	"created_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "accounts" ADD CONSTRAINT "accounts_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "analytics_events" ADD CONSTRAINT "analytics_events_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "analytics_events" ADD CONSTRAINT "analytics_events_product_id_products_id_fk" FOREIGN KEY ("product_id") REFERENCES "public"."products"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "analytics_events" ADD CONSTRAINT "analytics_events_category_id_categories_id_fk" FOREIGN KEY ("category_id") REFERENCES "public"."categories"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "coin_transactions" ADD CONSTRAINT "coin_transactions_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "coin_transactions" ADD CONSTRAINT "coin_transactions_order_id_orders_id_fk" FOREIGN KEY ("order_id") REFERENCES "public"."orders"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "coupon_usage" ADD CONSTRAINT "coupon_usage_coupon_id_coupons_id_fk" FOREIGN KEY ("coupon_id") REFERENCES "public"."coupons"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "coupon_usage" ADD CONSTRAINT "coupon_usage_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "deals" ADD CONSTRAINT "deals_category_id_categories_id_fk" FOREIGN KEY ("category_id") REFERENCES "public"."categories"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "membership_requests" ADD CONSTRAINT "membership_requests_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "notifications" ADD CONSTRAINT "notifications_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "order_items" ADD CONSTRAINT "order_items_order_id_orders_id_fk" FOREIGN KEY ("order_id") REFERENCES "public"."orders"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "order_items" ADD CONSTRAINT "order_items_product_id_products_id_fk" FOREIGN KEY ("product_id") REFERENCES "public"."products"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "orders" ADD CONSTRAINT "orders_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "orders" ADD CONSTRAINT "orders_coupon_id_coupons_id_fk" FOREIGN KEY ("coupon_id") REFERENCES "public"."coupons"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "products" ADD CONSTRAINT "products_category_id_categories_id_fk" FOREIGN KEY ("category_id") REFERENCES "public"."categories"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "related_products" ADD CONSTRAINT "related_products_product_id_products_id_fk" FOREIGN KEY ("product_id") REFERENCES "public"."products"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "related_products" ADD CONSTRAINT "related_products_related_product_id_products_id_fk" FOREIGN KEY ("related_product_id") REFERENCES "public"."products"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "reviews" ADD CONSTRAINT "reviews_product_id_products_id_fk" FOREIGN KEY ("product_id") REFERENCES "public"."products"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "reviews" ADD CONSTRAINT "reviews_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "sessions" ADD CONSTRAINT "sessions_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "survey_responses" ADD CONSTRAINT "survey_responses_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "wishlists" ADD CONSTRAINT "wishlists_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "wishlists" ADD CONSTRAINT "wishlists_product_id_products_id_fk" FOREIGN KEY ("product_id") REFERENCES "public"."products"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE UNIQUE INDEX "accounts_provider_idx" ON "accounts" USING btree ("provider","provider_account_id");--> statement-breakpoint
CREATE INDEX "accounts_user_idx" ON "accounts" USING btree ("user_id");--> statement-breakpoint
CREATE INDEX "ae_product_event_idx" ON "analytics_events" USING btree ("product_id","event_type","created_at");--> statement-breakpoint
CREATE INDEX "ae_session_idx" ON "analytics_events" USING btree ("session_id","created_at");--> statement-breakpoint
CREATE INDEX "ae_created_at_idx" ON "analytics_events" USING btree ("created_at");--> statement-breakpoint
CREATE UNIQUE INDEX "blog_posts_slug_idx" ON "blog_posts" USING btree ("slug");--> statement-breakpoint
CREATE INDEX "blog_posts_published_idx" ON "blog_posts" USING btree ("is_published","published_at");--> statement-breakpoint
CREATE UNIQUE INDEX "categories_slug_idx" ON "categories" USING btree ("slug");--> statement-breakpoint
CREATE INDEX "categories_active_idx" ON "categories" USING btree ("is_active","sort_order");--> statement-breakpoint
CREATE INDEX "coin_tx_user_idx" ON "coin_transactions" USING btree ("user_id","created_at");--> statement-breakpoint
CREATE INDEX "contact_messages_read_idx" ON "contact_messages" USING btree ("is_read","created_at");--> statement-breakpoint
CREATE INDEX "coupon_usage_coupon_user_idx" ON "coupon_usage" USING btree ("coupon_id","user_id");--> statement-breakpoint
CREATE UNIQUE INDEX "coupons_code_idx" ON "coupons" USING btree ("code");--> statement-breakpoint
CREATE INDEX "coupons_active_idx" ON "coupons" USING btree ("is_active");--> statement-breakpoint
CREATE INDEX "deals_active_idx" ON "deals" USING btree ("is_active","starts_at","ends_at");--> statement-breakpoint
CREATE INDEX "membership_req_user_idx" ON "membership_requests" USING btree ("user_id");--> statement-breakpoint
CREATE INDEX "membership_req_status_idx" ON "membership_requests" USING btree ("status");--> statement-breakpoint
CREATE INDEX "notifications_user_idx" ON "notifications" USING btree ("user_id","created_at");--> statement-breakpoint
CREATE INDEX "notifications_read_idx" ON "notifications" USING btree ("user_id","is_read");--> statement-breakpoint
CREATE INDEX "order_items_order_idx" ON "order_items" USING btree ("order_id");--> statement-breakpoint
CREATE INDEX "order_items_product_idx" ON "order_items" USING btree ("product_id");--> statement-breakpoint
CREATE UNIQUE INDEX "orders_order_number_idx" ON "orders" USING btree ("order_number");--> statement-breakpoint
CREATE INDEX "orders_user_idx" ON "orders" USING btree ("user_id","created_at");--> statement-breakpoint
CREATE INDEX "orders_status_idx" ON "orders" USING btree ("status","created_at");--> statement-breakpoint
CREATE INDEX "orders_created_at_idx" ON "orders" USING btree ("created_at");--> statement-breakpoint
CREATE UNIQUE INDEX "products_slug_idx" ON "products" USING btree ("slug");--> statement-breakpoint
CREATE INDEX "products_category_idx" ON "products" USING btree ("category_id","is_active");--> statement-breakpoint
CREATE INDEX "products_featured_idx" ON "products" USING btree ("is_featured","is_active");--> statement-breakpoint
CREATE INDEX "products_sales_idx" ON "products" USING btree ("total_sales");--> statement-breakpoint
CREATE INDEX "products_sku_idx" ON "products" USING btree ("sku");--> statement-breakpoint
CREATE UNIQUE INDEX "related_products_pair_idx" ON "related_products" USING btree ("product_id","related_product_id");--> statement-breakpoint
CREATE INDEX "related_products_product_idx" ON "related_products" USING btree ("product_id");--> statement-breakpoint
CREATE INDEX "reviews_product_idx" ON "reviews" USING btree ("product_id","is_approved","created_at");--> statement-breakpoint
CREATE UNIQUE INDEX "reviews_user_product_idx" ON "reviews" USING btree ("user_id","product_id");--> statement-breakpoint
CREATE UNIQUE INDEX "sessions_token_idx" ON "sessions" USING btree ("session_token");--> statement-breakpoint
CREATE INDEX "sessions_user_idx" ON "sessions" USING btree ("user_id");--> statement-breakpoint
CREATE INDEX "survey_responses_user_idx" ON "survey_responses" USING btree ("user_id");--> statement-breakpoint
CREATE UNIQUE INDEX "survey_responses_user_unique_idx" ON "survey_responses" USING btree ("user_id") WHERE "survey_responses"."user_id" IS NOT NULL;--> statement-breakpoint
CREATE UNIQUE INDEX "users_email_idx" ON "users" USING btree ("email");--> statement-breakpoint
CREATE INDEX "users_role_idx" ON "users" USING btree ("role");--> statement-breakpoint
CREATE UNIQUE INDEX "vt_compound_idx" ON "verification_tokens" USING btree ("identifier","token");--> statement-breakpoint
CREATE UNIQUE INDEX "wishlists_user_product_idx" ON "wishlists" USING btree ("user_id","product_id");--> statement-breakpoint
CREATE INDEX "wishlists_user_idx" ON "wishlists" USING btree ("user_id");