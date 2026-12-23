export interface MembershipPricingTier {
  months: number;
  label: string;
  price: number;
  badge?: string;
}

export const DEFAULT_MEMBERSHIP_PRICING: MembershipPricingTier[] = [
  { months: 1, label: "1 Month", price: 999, badge: "" },
  { months: 3, label: "3 Months", price: 2499, badge: "Popular" },
  { months: 6, label: "6 Months", price: 4499, badge: "Save 25%" },
  { months: 12, label: "1 Year", price: 7999, badge: "Best Value" },
];

export function resolveMembershipPricing(
  pricing: MembershipPricingTier[] | null | undefined,
  fallbackMonthlyFee = 999
): MembershipPricingTier[] {
  if (Array.isArray(pricing) && pricing.length > 0) {
    return pricing;
  }
  return [
    { months: 1, label: "1 Month", price: fallbackMonthlyFee, badge: "" },
    { months: 3, label: "3 Months", price: Math.round(fallbackMonthlyFee * 2.5), badge: "Popular" },
    { months: 6, label: "6 Months", price: Math.round(fallbackMonthlyFee * 4.5), badge: "Save 25%" },
    { months: 12, label: "1 Year", price: Math.round(fallbackMonthlyFee * 8), badge: "Best Value" },
  ];
}
