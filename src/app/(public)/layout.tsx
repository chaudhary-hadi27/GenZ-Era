import { Suspense } from "react";
import { getBrandSettings } from "@/lib/db/queries";
import { Header } from "@/components/public/Header";
import { Footer } from "@/components/public/Footer";
import { CartDrawer } from "@/components/public/CartDrawer";
import { PWAInstallPopup } from "@/components/public/PWAInstallPopup";
import { WhatsAppButton } from "@/components/public/WhatsAppButton";
import { RouteTransitionBar, UbuntuPageFrame } from "@/components/ui/RouteTransitionBar";

export default async function PublicLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const settings = await getBrandSettings();

  return (
    // FIX: min-h-screen + flex column so footer sticks to bottom
    <div className="flex flex-col min-h-screen">
      <Suspense fallback={null}>
        <RouteTransitionBar />
      </Suspense>
      <Header
        brandName={settings.name}
        logoUrl={settings.logoUrl}
        accentColor={settings.accentColor}
      />

      {/*
        paddingTop: var(--header-h) — pushes content below the 68px fixed header.
        Using inline style because Tailwind v4 arbitrary values (pt-[68px]) are not
        being generated in this build. CSS variable is always reliable.
      */}
      <main
        className="flex-1"
        style={{ paddingTop: "var(--header-h)" }}
      >
        <UbuntuPageFrame>{children}</UbuntuPageFrame>
        <Footer settings={settings} />
      </main>

      {/* Floating WhatsApp Button */}
      {settings.whatsappNumber && (
        <WhatsAppButton number={settings.whatsappNumber} />
      )}

      {/* Client-side cart drawer — reads Zustand */}
      <CartDrawer freeShippingThreshold={settings.freeShippingThreshold * 100} />

      {/* PWA install popup — shows after delay */}
      {settings.pwaEnabled && (
        <PWAInstallPopup
          delaySeconds={settings.pwaInstallDelaySec}
          brandName={settings.name}
        />
      )}
    </div>
  );
}