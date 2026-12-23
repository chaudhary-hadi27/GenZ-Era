export type SocialLink = {
  platform: string;
  url: string;
  label: string;
};

export type TrustAvatar = {
  url: string;
  publicId: string;
};

export type HeroTestimonial = {
  text: string;
  author: string;
  rating: number;
};

export type HeroProductConfig = {
  scale: number;
  x: number;
  y: number;
  blur?: number;
  overlayOpacity?: number;
};

export type MarketingModule = {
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
};

export type PaymentCredential = {
  platform: string;
  accountNumber: string;
  accountName: string;
};

export type TrashItem = {
  id: string;
  deletedAt: string;
  name?: string;
  title?: string;
  code?: string;
  orderNumber?: string;
  shippingAddress?: { name?: string };
};

export type TrashData = {
  products?: TrashItem[];
  categories?: TrashItem[];
  orders?: TrashItem[];
  deals?: TrashItem[];
  coupons?: TrashItem[];
};
