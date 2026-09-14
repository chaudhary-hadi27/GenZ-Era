# 🛍️ ShopOS — Enterprise Ecommerce Platform

Production-grade, white-label ecommerce built with **Next.js 15+**, **TypeScript**, **Tailwind CSS**, **Neon PostgreSQL**, and **Cloudinary**. Designed for the Pakistan market.

---

## ✅ Features

### Public Store
- SSR homepage with hero (video/image), categories, flash deals, trending
- Product pages with AI advisor (Gemini + Groq), variants, reviews, combos
- Cart drawer with free-shipping progress bar, coupon codes
- Checkout with COD, JazzCash, EasyPaisa, Bank Transfer
- PWA install popup with 3 gifts (reciprocity trick)
- Mobile bottom navigation, Web Share API, offline support
- Pro user account with coins, wishlist, order history
- Contact page, all-products page with filters

### Admin Panel (5 pages)
1. **Analytics** — Conversion funnel, top products, revenue stats
2. **Products** — CRUD with Cloudinary upload, AI copy suggestions
3. **Deals & Coupons** — Auto-scheduled deals, coupon manager
4. **Sales Records** — Revenue, orders, manual order entry (WhatsApp orders)
5. **Settings** — Brand name, logo, theme colors, social links, live preview

### Psychology & Conversion
- Price anchoring (compare-at price always shown crossed out)
- Scarcity counter ("Only 4 left!")
- Social proof ("23 people bought this today")
- Loss aversion ("You save Rs. 4,200")
- Free shipping illusion (cost baked into prices)
- Reciprocity (PWA gifts before asking anything)
- AI advisor that recommends and convinces naturally

---

## 🚀 Quick Start

### 1. Clone and install

```bash
git https://github.com/chaudhary-hadi27/GenZ-Era.git
cd GenZ-Era
npm install
```

### 2. Set up environment variables

```bash
cp .env.example .env.local
# Fill in all values — see comments in .env.example
```

### 3. Set up Neon database

1. Go to [neon.tech](https://neon.tech) → New Project
2. Copy the connection string to `DATABASE_URL`
3. Run migrations:

```bash
npm run db:push
```

### 4. Set up Cloudinary

1. [cloudinary.com](https://cloudinary.com) → Sign up free
2. Dashboard → copy Cloud Name, API Key, API Secret
3. Create an unsigned upload preset named `shopos_unsigned`

### 5. Set up Google OAuth

1. [console.cloud.google.com](https://console.cloud.google.com)
2. APIs & Services → Credentials → Create OAuth 2.0 Client ID
3. Authorized redirect URIs: `http://localhost:3000/api/auth/callback/google`

### 6. Set up Facebook OAuth

1. [developers.facebook.com](https://developers.facebook.com) → My Apps
2. Add Facebook Login product
3. Valid OAuth Redirect URIs: `http://localhost:3000/api/auth/callback/facebook`

### 7. Get AI API keys

- **Gemini**: [aistudio.google.com](https://aistudio.google.com/app/apikey) — Free tier: 15 req/min
- **Groq**: [console.groq.com](https://console.groq.com/keys) — Free tier: 14,400 req/day

### 8. Run development server

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000)

---

## 🔑 Create First Admin User

After running the dev server, register at `/auth/register`, then run:

```bash
# In your Neon SQL editor:
UPDATE users SET role = 'admin' WHERE email = 'your@email.com';
```

Now visit `/admin/analytics` to access the admin panel.

---

## 📁 Project Structure

```
src/
├── app/
│   ├── (public)/          # Customer-facing pages
│   │   ├── page.tsx       # Homepage
│   │   ├── products/      # Products listing + detail
│   │   ├── cart/          # Cart + checkout
│   │   ├── account/       # User dashboard
│   │   ├── contact/       # Contact form
│   │   └── auth/          # Login + register
│   ├── (admin)/           # Admin panel (protected)
│   │   └── admin/
│   │       ├── analytics/ # Behavior dashboard
│   │       ├── products/  # Product CRUD
│   │       ├── deals/     # Deals + coupons
│   │       ├── records/   # Sales + orders
│   │       └── settings/  # Brand customizer
│   └── api/               # REST API routes
├── components/
│   ├── ui/                # Button, Input, Modal, StarRating
│   ├── public/            # Header, Footer, ProductCard, CartDrawer...
│   └── admin/             # Sidebar, ProductForm, SettingsClient...
├── lib/
│   ├── db/
│   │   ├── schema.ts      # 13 tables, all relations
│   │   ├── index.ts       # Neon connection
│   │   └── queries.ts     # All typed query functions
│   ├── auth.ts            # NextAuth config
│   ├── cloudinary.ts      # Image upload/delete
│   ├── ai.ts              # Gemini + Groq
│   └── utils.ts           # Shared helpers
├── store/
│   ├── cartStore.ts       # Zustand + localStorage
│   └── uiStore.ts         # Modals, drawers
└── hooks/
    └── useAnalytics.ts    # Event tracking
```

---

## 🗄️ Database (Storage-Efficient Design)

| Table | Purpose | Storage Notes |
|---|---|---|
| `users` | Customer accounts | JSONB for address (no extra table) |
| `accounts` | OAuth providers (NextAuth) | — |
| `sessions` | Auth sessions | Auto-cleaned by NextAuth |
| `brand_settings` | Single-row config | JSONB for social/custom links |
| `categories` | Product categories | — |
| `products` | Catalog | Images + variants as JSONB (saves 2 join tables) |
| `related_products` | Combo/upsell links | — |
| `deals` | Sales & promotions | productIds as JSONB array |
| `coupons` | Promo codes | — |
| `coupon_usage` | Per-user usage tracking | — |
| `orders` | All transactions | Snapshot of address + prices at order time |
| `order_items` | Line items | Product snapshot (survives edits/deletions) |
| `reviews` | Customer reviews | Approved flag (psychological: user doesn't know state) |
| `analytics_events` | Behavior tracking | Purge after 90 days to stay lean |
| `wishlists` | Saved products | — |
| `coin_transactions` | Reward history | — |

**Prices stored in paisa (integers)** — avoids floating-point bugs.

---

## 🌐 Deployment

### Vercel (Recommended)

```bash
npm install -g vercel
vercel deploy
```

Set all `.env.example` variables in Vercel dashboard → Settings → Environment Variables.

### Environment for Production

```
NEXTAUTH_URL=https://yourdomain.com
NEXT_PUBLIC_APP_URL=https://yourdomain.com
```

---

## 💰 Cost (Free Tier)

| Service | Free Limit | Cost if Exceeded |
|---|---|---|
| Neon PostgreSQL | 0.5 GB, 190 compute hrs/mo | $19/mo Pro |
| Cloudinary | 25 GB storage, 25 GB bandwidth | $89/mo |
| Vercel | 100 GB bandwidth | $20/mo Pro |
| Gemini API | 15 req/min, 1M tokens/day | Pay per use |
| Groq API | 14,400 req/day | Pay per use |
| **Total** | **Rs. 0/month to start** | ~$50/mo at scale |

---

## 📱 PWA Icons

Generate icons from your logo using [realfavicongenerator.net](https://realfavicongenerator.net) and place them in `/public/icons/`:

- `icon-72.png` through `icon-512.png`

---

## 🔧 Useful Commands

```bash
npm run dev          # Start dev server with Turbopack
npm run build        # Production build
npm run db:push      # Push schema changes to Neon
npm run db:studio    # Open Drizzle Studio (visual DB editor)
npm run db:generate  # Generate migration files
```

---

Built with ❤️ for Pakistan 🇵🇰
# GenZ-Era
