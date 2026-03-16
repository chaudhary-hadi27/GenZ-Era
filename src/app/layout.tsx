import type { Metadata, Viewport } from "next";
import { Plus_Jakarta_Sans, Syne } from "next/font/google";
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
    manifest: "/manifest.json",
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

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={`${jakarta.variable} ${syne.variable}`}>
      <body>
        <Providers>{children}</Providers>
      </body>
    </html>
  );
}
