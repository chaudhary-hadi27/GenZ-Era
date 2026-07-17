import type { Metadata, Viewport } from "next";
import { Plus_Jakarta_Sans, Syne, Inter, Roboto, Poppins, Outfit } from "next/font/google";
import "./globals.css";
import { getBrandSettings } from "@/lib/db/queries";
import { Providers } from "./providers";

const jakarta = Plus_Jakarta_Sans({
  subsets: ["latin"],
  variable: "--font-jakarta",
  display: "swap",
  weight: ["300", "400", "500", "600", "700", "800"],
});

const syne = Syne({
  subsets: ["latin"],
  variable: "--font-syne",
  display: "swap",
  weight: ["400", "500", "600", "700", "800"],
});

const inter = Inter({ subsets: ["latin"], variable: "--font-inter", display: "swap" });
const roboto = Roboto({ subsets: ["latin"], variable: "--font-roboto", weight: ["400", "500", "700"], display: "swap" });
const poppins = Poppins({ subsets: ["latin"], variable: "--font-poppins", weight: ["400", "500", "600", "700"], display: "swap" });
const outfit = Outfit({ subsets: ["latin"], variable: "--font-outfit", display: "swap" });

function getContrastColor(hexColor: string) {
  const hex = hexColor.replace('#', '');
  const r = parseInt(hex.substring(0, 2), 16) || 0;
  const g = parseInt(hex.substring(2, 4), 16) || 0;
  const b = parseInt(hex.substring(4, 6), 16) || 0;
  const yiq = ((r * 299) + (g * 587) + (b * 114)) / 1000;
  return yiq >= 128 ? '#000000' : '#ffffff';
}

/** Returns true if the color is too light to be readable on a white/light background */
function isLightColor(hexColor: string): boolean {
  const hex = hexColor.replace('#', '');
  const r = parseInt(hex.substring(0, 2), 16) || 0;
  const g = parseInt(hex.substring(2, 4), 16) || 0;
  const b = parseInt(hex.substring(4, 6), 16) || 0;
  // Relative luminance weighted check — anything above 160 is "too light" for white bg
  const luminance = (r * 0.299 + g * 0.587 + b * 0.114);
  return luminance > 160;
}

/** Darkens a hex color by a given percentage (0-100) */
function darkenColor(hexColor: string, percent: number): string {
  const hex = hexColor.replace('#', '');
  const r = Math.max(0, Math.round((parseInt(hex.substring(0, 2), 16) || 0) * (1 - percent / 100)));
  const g = Math.max(0, Math.round((parseInt(hex.substring(2, 4), 16) || 0) * (1 - percent / 100)));
  const b = Math.max(0, Math.round((parseInt(hex.substring(4, 6), 16) || 0) * (1 - percent / 100)));
  return `#${r.toString(16).padStart(2, '0')}${g.toString(16).padStart(2, '0')}${b.toString(16).padStart(2, '0')}`;
}

export async function generateMetadata(): Promise<Metadata> {
  let brandName = "ShopOS";
  try {
    const settings = await getBrandSettings();
    brandName = settings.name;
  } catch {
    // DB not connected yet (build time)
  }

  return {
    title: { default: brandName, template: `%s | ${brandName}` },
    description: `${brandName} — Pakistan's trusted online store. Quality products, fast delivery.`,
    metadataBase: new URL(process.env.NEXT_PUBLIC_APP_URL ?? "http://localhost:3000"),
    openGraph: {
      type: "website",
      siteName: brandName,
      locale: "en_PK",
    },
    twitter: { card: "summary_large_image" },
    robots: { index: true, follow: true },
    icons: {
      icon: "/icons/icon-192.png",
      apple: "/icons/icon-180.png",
    },
  };
}

export const viewport: Viewport = {
  themeColor: "#0f0f1a",
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
};

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  let settings;
  try {
    settings = await getBrandSettings();
  } catch {
    settings = { primaryColor: '#0f0f1a', accentColor: '#e94560', fontFamily: 'jakarta', theme: 'light' };
  }

  return (
    <html lang="en" 
      data-theme={settings.theme || "light"}
      className={`${jakarta.variable} ${syne.variable} ${inter.variable} ${roboto.variable} ${poppins.variable} ${outfit.variable}`}
    >
      <head>
        <style dangerouslySetInnerHTML={{ __html: `
          :root {
            --brand: ${settings.primaryColor};
            --brand-raw: ${settings.primaryColor};
            --color-brand-900: ${settings.primaryColor};
            --text-on-primary: ${getContrastColor(settings.primaryColor)};
            
            --accent: ${settings.accentColor};
            --color-accent: ${settings.accentColor};
            --text-on-accent: ${getContrastColor(settings.accentColor)};

            /* Deep contrast: compute a readable brand-text for use on light backgrounds */
            --brand-text: ${isLightColor(settings.primaryColor) ? '#020617' : settings.primaryColor};
            --brand-text-muted: ${isLightColor(settings.primaryColor) ? '#334155' : darkenColor(settings.primaryColor, 20)};

            /* Card text always has a safe default: auto-computed contrast against the card background,
               overridden only if the merchant explicitly sets cardTextColor. */
            --card-text: ${settings.cardTextColor || getContrastColor(settings.cardBgColor || '#ffffff')};
          }

          /* ── LIGHT THEME (default) ──────────────────────────────────── */
          [data-theme="light"] {
            --bg-main: #ffffff;
            --bg-card: #ffffff;
            --text-main: #020617;
            --text-muted-fg: #64748b;
            --border-main: #e5e7eb;
            --glass-bg: rgba(248, 250, 252, 0.8);
            --glass-border: rgba(0, 0, 0, 0.06);
            --color-brand: var(--brand-text); /* Contrast enforced above */
            --shadow-main: 0 1px 3px rgba(0,0,0,0.08);
          }

          /* ── DARK THEME ────────────────────────────────────────────── */
          [data-theme="dark"] {
            --bg-main: #020617;
            --bg-card: #0f172a;
            --text-main: #f1f5f9;
            --text-muted-fg: #94a3b8;
            --border-main: rgba(148, 163, 184, 0.12);
            --glass-bg: rgba(15, 23, 42, 0.7);
            --glass-border: rgba(255, 255, 255, 0.08);
            --color-brand: var(--text-main); /* Force light text on dark bg */
            --shadow-main: 0 1px 3px rgba(0,0,0,0.3);
          }

          /* ── MIDNIGHT THEME ─────────────────────────────────────────── */
          [data-theme="midnight"] {
            --bg-main: #0a0a1a;
            --bg-card: #12122e;
            --text-main: #e2e8f0;
            --text-muted-fg: #8b8fa8;
            --border-main: rgba(130, 130, 180, 0.12);
            --glass-bg: rgba(10, 10, 26, 0.8);
            --glass-border: rgba(255, 255, 255, 0.06);
            --color-brand: var(--text-main); /* Force light text */
            --shadow-main: 0 1px 3px rgba(0,0,0,0.4);
          }

          /* ── WARM / SKIN THEME ──────────────────────────────────────── */
          [data-theme="warm"] {
            --bg-main: #faf5f0;
            --bg-card: #fff8f0;
            --text-main: #3d2c1f;
            --text-muted-fg: #8c7a6a;
            --border-main: #e8ddd0;
            --glass-bg: rgba(250, 245, 240, 0.85);
            --glass-border: rgba(0, 0, 0, 0.05);
            --color-brand: var(--brand-text); /* Light theme uses calculated brand contrast */
            --shadow-main: 0 1px 3px rgba(80,50,20,0.08);
          }

          /* ── OCEAN THEME ────────────────────────────────────────────── */
          [data-theme="ocean"] {
            --bg-main: #0c1926;
            --bg-card: #132740;
            --text-main: #c8ddf0;
            --text-muted-fg: #7a9ab8;
            --border-main: rgba(100, 160, 220, 0.12);
            --glass-bg: rgba(12, 25, 38, 0.8);
            --glass-border: rgba(200, 220, 240, 0.08);
            --color-brand: var(--text-main); /* Force light text */
            --shadow-main: 0 1px 3px rgba(0,0,0,0.3);
          }

          /* ── FOREST THEME ───────────────────────────────────────────── */
          [data-theme="forest"] {
            --bg-main: #0f1a12;
            --bg-card: #1a2e1e;
            --text-main: #d4e8d0;
            --text-muted-fg: #7a9a78;
            --border-main: rgba(100, 160, 100, 0.12);
            --glass-bg: rgba(15, 26, 18, 0.8);
            --glass-border: rgba(200, 240, 200, 0.08);
            --color-brand: var(--text-main); /* Force light text */
            --shadow-main: 0 1px 3px rgba(0,0,0,0.3);
          }

          body {
            --font-sans: var(--font-${settings.fontFamily}, var(--font-jakarta)), system-ui, sans-serif;
            --font-display: var(--font-${settings.fontFamily}, var(--font-jakarta)), system-ui, sans-serif;
            background-color: var(--bg-main);
            color: var(--text-main);
          }

          html, :root {
            --header-bg: ${settings.headerBgColor || "#ffffff"};
            --header-text: ${settings.headerTextColor || "#020617"};
            --footer-bg: ${settings.footerBgColor || "#ffffff"};
            --footer-text: ${settings.footerTextColor || "#64748b"};
            --btn-bg: ${settings.buttonBgColor || settings.accentColor || "#e94560"};
            --btn-text: ${settings.buttonTextColor || "#ffffff"};
          }

          /* Force custom design overrides if present in DB */
          ${settings.bodyBgColor ? `html, :root, [data-theme] { --bg-main: ${settings.bodyBgColor} !important; }` : ''}
          ${settings.bodyTextColor ? `html, :root, [data-theme] { --text-main: ${settings.bodyTextColor} !important; }` : ''}
          ${settings.cardBgColor ? `html, :root, [data-theme] { --bg-card: ${settings.cardBgColor} !important; }` : ''}

          /* Apply custom button styling */
          .btn-primary, button.btn-primary, a.btn-primary {
            background: var(--btn-bg) !important;
            color: var(--btn-text) !important;
            box-shadow: none !important;
          }
          .btn-primary:hover, button.btn-primary:hover, a.btn-primary:hover {
            opacity: 0.9 !important;
            transform: translateY(-1px) !important;
          }
        `}} />
      </head>
      <body>
        <Providers>
          {children}
        </Providers>

        {/* Register Service Worker for PWA */}
        <script
          dangerouslySetInnerHTML={{
            __html: `
              if ('serviceWorker' in navigator) {
                window.addEventListener('load', function() {
                  navigator.serviceWorker.register('/sw.js').then(
                    function(registration) {
                      // Check for updates every 60s
                      setInterval(function() { registration.update(); }, 60000);
                      // When new SW is waiting, tell it to skip waiting
                      registration.addEventListener('updatefound', function() {
                        var newWorker = registration.installing;
                        if (newWorker) {
                          newWorker.addEventListener('statechange', function() {
                            if (newWorker.state === 'activated' && navigator.serviceWorker.controller) {
                              // New SW activated — reload to get fresh content
                              window.location.reload();
                            }
                          });
                        }
                      });
                    },
                    function(err) {
                      console.log('ServiceWorker registration failed: ', err);
                    }
                  );
                  // Also reload if controller changes (another tab activated new SW)
                  navigator.serviceWorker.addEventListener('controllerchange', function() {
                    window.location.reload();
                  });
                });
              }
            `,
          }}
        />

        {/* Global SEO Schemas (Organization & WebSite) */}
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{
            __html: JSON.stringify([
              {
                "@context": "https://schema.org",
                "@type": "Organization",
                name: "ShopOS",
                url: process.env.NEXT_PUBLIC_APP_URL || "https://shopos.pk",
                logo: `${process.env.NEXT_PUBLIC_APP_URL || "https://shopos.pk"}/icons/icon-512.png`,
                sameAs: [
                  "https://facebook.com/shopos",
                  "https://instagram.com/shopos"
                ]
              },
              {
                "@context": "https://schema.org",
                "@type": "WebSite",
                name: "ShopOS",
                url: process.env.NEXT_PUBLIC_APP_URL || "https://shopos.pk",
                potentialAction: {
                  "@type": "SearchAction",
                  target: `${process.env.NEXT_PUBLIC_APP_URL || "https://shopos.pk"}/products?search={search_term_string}`,
                  "query-input": "required name=search_term_string"
                }
              }
            ]),
          }}
        />
      </body>
    </html>
  );
}
