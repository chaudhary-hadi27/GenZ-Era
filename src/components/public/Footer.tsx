import Link from "next/link";
import Image from "next/image";
import type { BrandSettings } from "@/lib/db/schema";

const PLATFORM_ICONS: Record<string, React.ReactNode> = {
  instagram: (
    <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><rect width="20" height="20" x="2" y="2" rx="5" ry="5" /><path d="M16 11.37A4 4 0 1 1 12.63 8 4 4 0 0 1 16 11.37z" /><line x1="17.5" y1="6.5" x2="17.51" y2="6.5" /></svg>
  ),
  facebook: (
    <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M18 2h-3a5 5 0 0 0-5 5v3H7v4h3v8h4v-8h3l1-4h-4V7a1 1 0 0 1 1-1h3z" /></svg>
  ),
  youtube: (
    <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M22.54 6.42a2.78 2.78 0 0 0-1.94-2C18.88 4 12 4 12 4s-6.88 0-8.6.42a2.78 2.78 0 0 0-1.94 2C1 8.11 1 12 1 12s0 3.89.46 5.58a2.78 2.78 0 0 0 1.94 2c1.71.42 8.6.42 8.6.42s6.88 0 8.6-.42a2.78 2.78 0 0 0 1.94-2C23 15.89 23 12 23 12s0-3.89-.46-5.58z" /><polygon points="9.75 15.02 15.5 12 9.75 8.98 9.75 15.02" /></svg>
  ),
  whatsapp: (
    <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M21 11.5a8.38 8.38 0 0 1-.9 3.8 8.5 8.5 0 1 1-7.6-14.08l.9.08a8.38 8.38 0 0 1 7.6 10.2z" /><path d="M7 11V7l5-1 5 1v4" /></svg>
  ),
  twitter: (
    <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M22 4s-.7 2.1-2 3.4c1.6 10-9.4 17.3-18 11.6 2.2.1 4.4-.6 6-2C3 15.5.5 9.6 3 5c2.2 2.6 5.6 4.1 9 4-.9-4.2 4-6.6 7-3.8 1.1 0 3-1.2 3-1.2z" /></svg>
  ),
  x: (
    <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M4 4l11.733 16h4.267l-11.733-16z" /><path d="M4 20l6.768-6.768m2.464-2.464l6.768-6.768" /></svg>
  ),
};

const PLATFORM_URLS: Record<string, string> = {
  instagram: "https://instagram.com/",
  facebook: "https://facebook.com/",
  youtube: "https://youtube.com/@",
  tiktok: "https://tiktok.com/@",
  whatsapp: "https://wa.me/",
  twitter: "https://twitter.com/",
  x: "https://x.com/",
};

interface FooterProps {
  settings: BrandSettings;
}

export function Footer({ settings }: FooterProps) {
  const socialLinks = (settings.socialLinks ?? []) as Array<{
    platform: string;
    url: string;
    label: string;
  }>;

  const customLinks = (settings.customLinks ?? []) as Array<{
    label: string;
    url: string;
    iconUrl?: string;
  }>;

  function buildSocialUrl(platform: string, url: string): string {
    if (url.startsWith("http")) return url;
    const base = PLATFORM_URLS[platform.toLowerCase()] ?? "";
    return base + url;
  }

  return (
    <footer
      className="border-t border-border pb-20 sm:pb-14 lg:pb-0"
      style={{
        backgroundColor: "var(--footer-bg)",
        color: "var(--footer-text)",
        // @ts-ignore
        "--color-brand": "var(--footer-text)",
        // @ts-ignore
        "--text-muted-fg": "var(--footer-text)",
        // @ts-ignore
        "--brand": "var(--footer-text)"
      }}
    >
      <div className="container-pad py-6 sm:py-10 lg:py-12">
        {/* Main grid — 2 columns on mobile, 4 on desktop */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-x-4 gap-y-5 sm:gap-x-6 sm:gap-y-8 lg:gap-10 mb-6 sm:mb-10">

          {/* Brand column — full width on mobile, first column on desktop */}
          <div className="col-span-2 lg:col-span-1">
            <div className="flex items-center gap-2 mb-2 sm:mb-4">
              {settings.logoUrl ? (
                <Image
                  src={settings.logoUrl}
                  alt={settings.name}
                  width={28}
                  height={28}
                  className="rounded-lg object-contain sm:w-8 sm:h-8"
                />
              ) : (
                <div
                  className="w-7 h-7 sm:w-8 sm:h-8 rounded-lg flex items-center justify-center text-white font-bold text-sm"
                  style={{ background: "linear-gradient(135deg, #e94560, #ff6b35)" }}
                >
                  {settings.name.charAt(0)}
                </div>
              )}
              <span className="font-display font-bold text-base sm:text-lg text-brand">
                {settings.name}
              </span>
            </div>
            <p className="text-xs sm:text-sm leading-relaxed mb-3 sm:mb-5 max-w-xs">
              Pakistan&apos;s trusted online store. Quality products, fast delivery, and unbeatable prices.
            </p>

            {/* Social links */}
            {socialLinks.length > 0 && (
              <div className="flex gap-1.5 sm:gap-2 flex-wrap">
                {socialLinks.map((s, i) => (
                  <a
                    key={i}
                    href={buildSocialUrl(s.platform, s.url)}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="w-8 h-8 sm:w-9 sm:h-9 rounded-lg sm:rounded-xl bg-surface hover:bg-glass hover:text-text transition-colors flex items-center justify-center text-sm sm:text-base border border-border"
                    title={s.label || s.platform}
                  >
                    {PLATFORM_ICONS[s.platform.toLowerCase()] ?? "🌐"}
                  </a>
                ))}
                {customLinks.map((l, i) => (
                  <a
                    key={`custom-${i}`}
                    href={l.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="w-8 h-8 sm:w-9 sm:h-9 rounded-lg sm:rounded-xl bg-surface hover:bg-glass hover:text-text transition-colors flex items-center justify-center text-sm sm:text-base border border-border"
                    title={l.label}
                  >
                    {l.iconUrl ? (
                      <Image src={l.iconUrl} alt={l.label} width={18} height={18} />
                    ) : (
                      "🔗"
                    )}
                  </a>
                ))}
              </div>
            )}
          </div>

          {/* Quick Links */}
          <div>
            <h4 className="font-display font-semibold text-brand text-xs sm:text-sm mb-2 sm:mb-4 uppercase tracking-wider">
              Quick Links
            </h4>
            <ul className="space-y-1.5 sm:space-y-2.5">
              {[
                { href: "/", label: "Home" },
                { href: "/products", label: "All Products" },
                { href: "/products?deals=true", label: "Flash Deals 🔥" },
                { href: "/contact", label: "Contact Us" },
              ].map((l) => (
                <li key={l.href}>
                  <Link
                    href={l.href}
                    className="text-xs sm:text-sm text-muted hover:text-brand transition-colors hover:translate-x-1 inline-block"
                  >
                    {l.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          {/* Customer */}
          <div>
            <h4 className="font-display font-semibold text-brand text-xs sm:text-sm mb-2 sm:mb-4 uppercase tracking-wider">
              Customer
            </h4>
            <ul className="space-y-1.5 sm:space-y-2.5">
              {[
                { href: "/account", label: "My Account" },
                { href: "/orders", label: "Order History" },
                { href: "/wishlist", label: "Wishlist ❤️" },
                { href: "/account#pro", label: "Pro Membership ⭐" },
              ].map((l, i) => (
                <li key={i}>
                  <Link
                    href={l.href}
                    className="text-xs sm:text-sm text-muted hover:text-brand transition-colors hover:translate-x-1 inline-block"
                  >
                    {l.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          {/* Support — spans 2 cols on mobile for trust badges */}
          <div className="col-span-2 lg:col-span-1">
            <h4 className="font-display font-semibold text-brand text-xs sm:text-sm mb-2 sm:mb-4 uppercase tracking-wider">
              Support
            </h4>
            <ul className="space-y-1.5 sm:space-y-2.5 text-xs sm:text-sm">
              {socialLinks.find(
                (s) => s.platform.toLowerCase() === "whatsapp"
              ) && (
                  <li>
                    <a
                      href={buildSocialUrl(
                        "whatsapp",
                        socialLinks.find(
                          (s) => s.platform.toLowerCase() === "whatsapp"
                        )!.url
                      )}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-muted hover:text-brand transition-colors flex items-center gap-2"
                    >
                      <span className="text-accent">{PLATFORM_ICONS.whatsapp}</span> WhatsApp Us
                    </a>
                  </li>
                )}
              <li>
                <Link href="/contact" className="text-muted hover:text-brand transition-colors">
                  📧 Send a Message
                </Link>
              </li>
              <li>
                <span className="text-muted opacity-60">🇵🇰 Shipping across Pakistan</span>
              </li>
            </ul>

            {/* Trust badges — 3 columns on mobile, 2 on desktop */}
            <div className="mt-3 sm:mt-5 grid grid-cols-3 sm:grid-cols-2 gap-1.5 sm:gap-2">
              {[
                { icon: <svg xmlns="http://www.w3.org/2000/svg" width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><rect width="18" height="11" x="3" y="11" rx="2" ry="2" /><path d="M7 11V7a5 5 0 0 1 10 0v4" /></svg>, text: "Secure" },
                { icon: <svg xmlns="http://www.w3.org/2000/svg" width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M22 11.08V12a10 10 0 1 1-5.93-9.14" /><polyline points="22 4 12 14.01 9 11.01" /></svg>, text: "Authentic" },
                { icon: <svg xmlns="http://www.w3.org/2000/svg" width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="m13 2-2 10h9l-11 10" /></svg>, text: "Fast" },
              ].map((b) => (
                <div
                  key={b.text}
                  className="flex items-center justify-center gap-1 bg-surface rounded-lg px-1.5 py-1 sm:px-2 sm:py-1.5 border border-border group hover:border-accent/30 transition-colors"
                >
                  <span className="text-accent shrink-0">{b.icon}</span>
                  <span className="text-[9px] sm:text-[10px] font-semibold text-muted truncate">
                    {b.text}
                  </span>
                </div>
              ))}
            </div>
            <p className="text-[8px] sm:text-[9px] text-muted opacity-60 mt-1.5 sm:mt-2 font-medium italic">*Same-day delivery in selected cities</p>
          </div>
        </div>

        {/* Bottom bar */}
        <div className="border-t border-border pt-3 sm:pt-6 flex flex-col sm:flex-row justify-between gap-1.5 sm:gap-3 text-[10px] sm:text-xs text-muted opacity-80 text-center sm:text-left">
          <span>© 2026 {settings.name}. All rights reserved.</span>
          <span>Made with ❤️ in Pakistan 🇵🇰</span>
        </div>
      </div>
    </footer>
  );
}