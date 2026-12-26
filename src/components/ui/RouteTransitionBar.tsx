"use client";

import { useEffect, useState } from "react";
import { usePathname, useSearchParams } from "next/navigation";

/**
 * Instant top navigation progress bar so tapping any link (especially on mobile)
 * gives immediate visual feedback while Next.js streams the next route.
 */
export function RouteTransitionBar() {
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const qs = searchParams.toString();
  const currentKey = qs ? `${pathname}?${qs}` : pathname;
  const [navigatingFrom, setNavigatingFrom] = useState<string | null>(null);

  const navigating = navigatingFrom === currentKey;

  useEffect(() => {
    const onClick = (e: MouseEvent) => {
      if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey) {
        return;
      }
      const anchor = (e.target as HTMLElement | null)?.closest("a");
      if (!anchor) return;
      const href = anchor.getAttribute("href");
      if (
        !href ||
        href.startsWith("#") ||
        href.startsWith("http") ||
        href.startsWith("mailto:") ||
        href.startsWith("tel:") ||
        anchor.target === "_blank"
      ) {
        return;
      }
      if (href !== currentKey) {
        setNavigatingFrom(currentKey);
      }
    };

    document.addEventListener("click", onClick, true);
    return () => document.removeEventListener("click", onClick, true);
  }, [currentKey]);

  if (!navigating) return null;

  return (
    <div
      aria-hidden="true"
      className="fixed top-0 left-0 right-0 z-[200] h-[3px] bg-accent/20 overflow-hidden pointer-events-none"
    >
      <div className="h-full w-1/2 bg-accent animate-[pulse_0.7s_ease-in-out_infinite] rounded-r-full" />
    </div>
  );
}

/**
 * Smooth Ubuntu/GNOME cubic-bezier page entrance wrapper keyed by pathname.
 */
export function UbuntuPageFrame({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();

  useEffect(() => {
    if (typeof window !== "undefined" && !window.location.hash) {
      window.scrollTo({ top: 0, left: 0, behavior: "instant" });
    }
  }, [pathname]);

  return (
    <div key={pathname} className="ubuntu-page-in">
      {children}
    </div>
  );
}
