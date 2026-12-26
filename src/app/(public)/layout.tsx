import { Suspense } from "react";
import { getBrandSettings } from "@/lib/db/queries";
import { Header } from "@/components/public/Header";
import { Footer } from "@/components/public/Footer";
import { CartDrawer } from "@/components/public/CartDrawer";
import { PWAInstallPopup } from "@/components/public/PWAInstallPopup";
import { LiveSalesPopup } from "@/components/public/LiveSalesPopup";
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

      {/* Header already renders a --header-h spacer div below the fixed bar */}
      <main className="flex-1">
        <UbuntuPageFrame>{children}</UbuntuPageFrame>
        <Footer settings={settings} />
      </main>

      {/* Floating WhatsApp Button */}
      {settings.whatsappNumber && (
        <WhatsAppButton number={settings.whatsappNumber} />
      )}

      {/* Client-side cart drawer — reads Zustand */}
      <CartDrawer
        freeShippingThreshold={settings.freeShippingThreshold * 100}
        deliveryFeePaisa={settings.deliveryFee * 100}
      />

      {/* Live sales social-proof popup */}
      <LiveSalesPopup />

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