"use client";

import { useEffect, useRef, useState } from "react";
import { useUIStore } from "@/store/uiStore";

interface PWAPopupProps {
  delaySeconds: number;
  brandName: string;
}

export function PWAInstallPopup({ delaySeconds, brandName }: PWAPopupProps) {
  const { isPWAPromptVisible, showPWAPrompt, dismissPWAPrompt } = useUIStore();
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const deferredPrompt = useRef<any>(null);
  const [installed, setInstalled] = useState(false);
  const [isIOS, setIsIOS] = useState(false);
  const [showIOSInstructions, setShowIOSInstructions] = useState(false);
  const [showOtherInstructions, setShowOtherInstructions] = useState(false);

  useEffect(() => {
    // Check if already installed or dismissed recently
    const dismissed = sessionStorage.getItem("pwa_dismissed");
    if (dismissed) return;

    // iOS detection
    const ios =
      /iphone|ipad|ipod/.test(navigator.userAgent.toLowerCase()) &&
      !(window.navigator as { standalone?: boolean }).standalone;
    setIsIOS(ios);

    // Listen for Chrome/Android install prompt
    const handler = (e: Event) => {
      e.preventDefault();
      deferredPrompt.current = e;
    };
    window.addEventListener("beforeinstallprompt", handler);

    // Show after delay
    const timer = setTimeout(() => {
      // Only show if not already standalone PWA
      if (!(window.navigator as { standalone?: boolean }).standalone) {
        showPWAPrompt();
      }
    }, delaySeconds * 1000);

    return () => {
      window.removeEventListener("beforeinstallprompt", handler);
      clearTimeout(timer);
    };
  }, [delaySeconds, showPWAPrompt]);

  async function handleInstall() {
    if (isIOS) {
      setShowIOSInstructions(true);
      return;
    }

    if (deferredPrompt.current) {
      deferredPrompt.current.prompt();
      const result = await deferredPrompt.current.userChoice;
      if (result.outcome === "accepted") {
        setInstalled(true);
        setTimeout(dismissPWAPrompt, 2000);
      }
    } else {
      // Fallback for browsers without prompt support
      setShowOtherInstructions(true);
    }
    deferredPrompt.current = null;
  }

  function handleDismiss() {
    sessionStorage.setItem("pwa_dismissed", "1");
    dismissPWAPrompt();
  }

  if (!isPWAPromptVisible) return null;

  const gifts = [
    { icon: "💥", text: "10% OFF on ALL products — your first order" },
    { icon: "🚚", text: "FREE delivery on your first purchase" },
    { icon: "🪙", text: "100 Welcome Coins = Rs. 100 credit" },
  ];

  return (
    <div
      className="fixed bottom-20 left-4 right-4 z-50 sm:left-auto sm:w-[320px] bg-surface rounded-2xl shadow-2xl border border-border animate-slide-up"
      style={{ boxShadow: "0 20px 60px rgba(0,0,0,0.15)" }}
    >
      {installed ? (
        <div className="p-6 text-center">
          <div className="text-4xl mb-3">🎉</div>
          <p className="font-bold text-brand text-base">App Installed!</p>
          <p className="text-sm text-muted mt-1">
            Your 3 gifts have been added to your account.
          </p>
        </div>
      ) : showIOSInstructions ? (
        <div className="p-5">
          <div className="flex justify-between items-start mb-3">
            <p className="font-bold text-brand text-sm">How to Install on iPhone</p>
            <button onClick={handleDismiss} className="text-muted text-lg ml-2">✕</button>
          </div>
          <ol className="text-xs text-muted space-y-2">
            <li className="flex gap-2">
              <span className="font-bold text-accent">1.</span>
              Tap the <strong>Share</strong> button (⬆️) at the bottom of Safari
            </li>
            <li className="flex gap-2">
              <span className="font-bold text-accent">2.</span>
              Scroll down and tap <strong>"Add to Home Screen"</strong>
            </li>
            <li className="flex gap-2">
              <span className="font-bold text-accent">3.</span>
              Tap <strong>"Add"</strong> — done! Your gifts will appear.
            </li>
          </ol>
          <button
            onClick={handleDismiss}
            className="mt-4 w-full py-2.5 bg-surface border border-border rounded-xl text-sm font-semibold text-muted"
          >
            Got it
          </button>
        </div>
      ) : showOtherInstructions ? (
        <div className="p-5">
          <div className="flex justify-between items-start mb-3">
            <p className="font-bold text-brand text-sm">How to Install App</p>
            <button onClick={handleDismiss} className="text-muted text-lg ml-2">✕</button>
          </div>
          <ol className="text-xs text-muted space-y-2">
            <li className="flex gap-2">
              <span className="font-bold text-accent">1.</span>
              Tap your browser's <strong>Menu</strong> button (⋮)
            </li>
            <li className="flex gap-2">
              <span className="font-bold text-accent">2.</span>
              Select <strong>"Install App"</strong> or <strong>"Add to Home Screen"</strong>
            </li>
            <li className="flex gap-2">
              <span className="font-bold text-accent">3.</span>
              Confirm to install and claim your gifts!
            </li>
          </ol>
          <button
            onClick={handleDismiss}
            className="mt-4 w-full py-2.5 bg-surface border border-border rounded-xl text-sm font-semibold text-muted"
          >
            Got it
          </button>
        </div>
      ) : (
        <div className="p-5">
          <div className="flex justify-between items-start mb-1">
            <span className="text-3xl">📱</span>
            <button
              onClick={handleDismiss}
              className="text-muted hover:text-text text-xl leading-none ml-2 mt-0.5"
              aria-label="Dismiss"
            >
              ✕
            </button>
          </div>

          <h3 className="font-display font-bold text-base text-brand mt-2 mb-1">
            Install {brandName} App
          </h3>
          <p className="text-xs text-muted mb-4">
            Free instant install — no app store needed. Get 3 exclusive gifts:
          </p>

          <div className="space-y-2 mb-4">
            {gifts.map((g) => (
              <div
                key={g.icon}
                className="flex items-center gap-3 bg-surface rounded-xl px-3 py-2.5"
              >
                <span className="text-lg">{g.icon}</span>
                <span className="text-xs font-semibold text-text">{g.text}</span>
              </div>
            ))}
          </div>

          <button
            onClick={handleInstall}
            className="w-full py-3 rounded-xl text-white font-bold text-sm transition-all duration-200 hover:-translate-y-0.5"
            style={{
              background: "linear-gradient(135deg, #e94560, #ff6b35)",
              boxShadow: "0 4px 20px rgba(233,69,96,0.35)",
            }}
          >
            Install Now — It&apos;s Free ✨
          </button>

          <button
            onClick={handleDismiss}
            className="w-full text-center text-xs text-muted mt-2 py-1 hover:text-accent transition-colors"
          >
            Maybe later
          </button>
        </div>
      )}
    </div>
  );
}
