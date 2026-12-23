ALTER TABLE "brand_settings" ALTER COLUMN "hero_product_config" SET DEFAULT '{"scale": 1, "x": 0, "y": 0, "blur": 0, "overlayOpacity": 15}'::jsonb;--> statement-breakpoint
ALTER TABLE "brand_settings" ADD COLUMN "delivery_fee" integer DEFAULT 0 NOT NULL;--> statement-breakpoint
ALTER TABLE "orders" ADD COLUMN "shipping_fee_in_paisa" integer DEFAULT 0 NOT NULL;--> statement-breakpoint
ALTER TABLE "products" ADD COLUMN "track_stock" boolean DEFAULT true NOT NULL;