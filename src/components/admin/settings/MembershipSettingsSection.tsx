"use client";

import { Input } from "@/components/ui/Input";
import type { MembershipPricingTier } from "@/lib/membership";
import { SettingsSectionCard } from "./SettingsSectionCard";

interface MembershipSettingsSectionProps {
  pricing: MembershipPricingTier[];
  onChange: (pricing: MembershipPricingTier[]) => void;
}

export function MembershipSettingsSection({
  pricing,
  onChange,
}: MembershipSettingsSectionProps) {
  function updateTier(index: number, field: keyof MembershipPricingTier, value: string) {
    onChange(
      pricing.map((tier, idx) => {
        if (idx !== index) return tier;
        if (field === "price" || field === "months") {
          return { ...tier, [field]: Math.max(1, Number(value) || 0) };
        }
        return { ...tier, [field]: value };
      })
    );
  }

  return (
    <SettingsSectionCard
      title="Pro Membership Plans"
      description="Prices configured here are stored in brand_settings, displayed on /membership and /account/pro, and enforced server-side when customers submit payment proofs."
    >
      <div className="grid sm:grid-cols-2 gap-4">
        {pricing.map((tier, idx) => (
          <div key={tier.months} className="p-4 rounded-xl border border-border bg-glass space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-brand">
                {tier.months} {tier.months === 1 ? "Month" : "Months"} Plan
              </span>
              {tier.badge && (
                <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-accent/10 text-accent">
                  {tier.badge}
                </span>
              )}
            </div>
            <Input
              label="Display Label"
              value={tier.label}
              onChange={(e) => updateTier(idx, "label", e.target.value)}
            />
            <Input
              label="Price (Rs.)"
              type="number"
              min={1}
              value={String(tier.price)}
              onChange={(e) => updateTier(idx, "price", e.target.value)}
            />
            <Input
              label="Badge (optional)"
              value={tier.badge ?? ""}
              onChange={(e) => updateTier(idx, "badge", e.target.value)}
              placeholder="e.g. Best Value"
            />
          </div>
        ))}
      </div>
    </SettingsSectionCard>
  );
}
