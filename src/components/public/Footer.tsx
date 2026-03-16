import Link from "next/link";
import Image from "next/image";
import type { BrandSettings } from "@/lib/db/schema";

const PLATFORM_ICONS: Record<string, string> = {
  instagram: "📸",
  facebook: "📘",
  youtube: "▶️",
  tiktok: "🎵",
  whatsapp: "💬",
  twitter: "🐦",
  x: "🐦",
  linkedin: "💼",
  pinterest: "📌",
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

  // Build social URLs — if admin just typed a username, auto-prefix the URL
  function buildSocialUrl(platform: string, url: string): string {
    if (url.startsWith("http")) return url;
    const base = PLATFORM_URLS[platform.toLowerCase()] ?? "";
    return base + url;
  }

  return (
    <footer
      className="bg-brand text-white/60 pb-14 lg:pb-0"
    >
      <div className="container-pad py-12">
        {/* Main grid */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-10 mb-10">

          {/* Brand column */}
          <div>
            <div className="flex items-center gap-2.5 mb-4">
              {settings.logoUrl ? (
                <Image
                  src={settings.logoUrl}
                  alt={settings.name}
                  width={32}
                  height={32}
                  className="rounded-lg object-contain"
                />
              ) : (
                <div
                  className="w-8 h-8 rounded-lg flex items-center justify-center text-white font-bold text-sm"
                  style={{ background: "linear-gradient(135deg, #e94560, #ff6b35)" }}
                >
                  {settings.name.charAt(0)}
                </div>
              )}
              <span className="font-display font-bold text-lg text-white">
                {settings.name}
              </span>
            </div>
            <p className="text-sm leading-relaxed mb-5">
              Pakistan&apos;s trusted online store. Quality products, fast delivery, and unbeatable prices.
            </p>

            {/* Social links */}
            {socialLinks.length > 0 && (
              <div className="flex gap-2 flex-wrap">
                {socialLinks.map((s, i) => (
                  <a
                    key={i}
                    href={buildSocialUrl(s.platform, s.url)}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="w-9 h-9 rounded-xl bg-white/8 hover:bg-accent transition-colors flex items-center justify-center text-base"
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
                    className="w-9 h-9 rounded-xl bg-white/8 hover:bg-accent transition-colors flex items-center justify-center text-base"
                    title={l.label}
                  >
                    {l.iconUrl ? (
                      <Image src={l.iconUrl} alt={l.label} width={20} height={20} />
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
            <h4 className="font-display font-semibold text-white text-sm mb-4 uppercase tracking-wider">
              Quick Links
            </h4>
            <ul className="space-y-2.5">
              {[
                { href: "/", label: "Home" },
                { href: "/products", label: "All Products" },
                { href: "/products?deals=true", label: "Flash Deals 🔥" },
                { href: "/contact", label: "Contact Us" },
              ].map((l) => (
                <li key={l.href}>
                  <Link
                    href={l.href}
                    className="text-sm hover:text-white transition-colors hover:translate-x-1 inline-block"
                  >
                    {l.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          {/* Customer */}
          <div>
            <h4 className="font-display font-semibold text-white text-sm mb-4 uppercase tracking-wider">
              Customer
            </h4>
            <ul className="space-y-2.5">
              {[
                { href: "/account", label: "My Account" },
                { href: "/account", label: "Order Tracking" },
                { href: "/account", label: "Wishlist ❤️" },
                { href: "/account", label: "Pro Membership ⭐" },
              ].map((l, i) => (
                <li key={i}>
                  <Link
                    href={l.href}
                    className="text-sm hover:text-white transition-colors hover:translate-x-1 inline-block"
                  >
                    {l.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          {/* Support */}
          <div>
            <h4 className="font-display font-semibold text-white text-sm mb-4 uppercase tracking-wider">
              Support
            </h4>
            <ul className="space-y-2.5 text-sm">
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
                      className="hover:text-white transition-colors"
                    >
                      💬 WhatsApp Us
                    </a>
                  </li>
                )}
              <li>
                <Link href="/contact" className="hover:text-white transition-colors">
                  📧 Send a Message
                </Link>
              </li>
              <li>
                <span className="text-white/40">🇵🇰 Shipping across Pakistan</span>
              </li>
            </ul>

            {/* Trust badges */}
            <div className="mt-5 grid grid-cols-2 gap-2">
              {[
                { icon: "🔒", text: "Secure" },
                { icon: "✅", text: "Authentic" },
                { icon: "🔄", text: "Easy Return" },
                { icon: "🚚", text: "Fast Delivery" },
              ].map((b) => (
                <div
                  key={b.text}
                  className="flex items-center gap-1.5 bg-white/5 rounded-lg px-2 py-1.5"
                >
                  <span className="text-xs">{b.icon}</span>
                  <span className="text-[10px] font-semibold text-white/70">
                    {b.text}
                  </span>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Bottom bar */}
        <div className="border-t border-white/10 pt-6 flex flex-col sm:flex-row justify-between gap-3 text-xs">
          <span>© {new Date().getFullYear()} {settings.name}. All rights reserved.</span>
          <span>Made with ❤️ in Pakistan 🇵🇰</span>
        </div>
      </div>
    </footer>
  );
}
