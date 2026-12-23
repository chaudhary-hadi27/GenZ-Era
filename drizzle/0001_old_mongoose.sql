ALTER TABLE "brand_settings" ADD COLUMN "support_email" varchar(255);--> statement-breakpoint
ALTER TABLE "brand_settings" ADD COLUMN "membership_pricing" jsonb DEFAULT '[
        {"months": 1, "label": "1 Month", "price": 999, "badge": ""},
        {"months": 3, "label": "3 Months", "price": 2499, "badge": "Popular"},
        {"months": 6, "label": "6 Months", "price": 4499, "badge": "Save 25%"},
        {"months": 12, "label": "1 Year", "price": 7999, "badge": "Best Value"}
      ]'::jsonb NOT NULL;