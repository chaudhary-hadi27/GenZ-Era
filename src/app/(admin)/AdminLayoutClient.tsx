"use client";

import { useState, useEffect, Suspense } from "react";
import dynamic from "next/dynamic";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { AlertCircle, Menu, Search } from "lucide-react";
import { AdminSidebar } from "@/components/admin/AdminSidebar";
import { QuickCreateMenu } from "@/components/admin/ui/QuickCreateMenu";
import { WindowDockProvider } from "@/components/ui/WindowDockContext";
import { KeyboardNavHandler } from "@/components/ui/KeyboardNavHandler";
import { RouteTransitionBar, UbuntuPageFrame } from "@/components/ui/RouteTransitionBar";

const GlobalSearchModal = dynamic(
  () => import("@/components/admin/ui/GlobalSearchModal").then((m) => m.GlobalSearchModal),
  { ssr: false }
);

interface Props {
  children: React.ReactNode;
  brandName: string;
  logoUrl?: string | null;
  userName?: string | null;
}

export function AdminLayoutClient({ children, brandName, logoUrl, userName }: Props) {
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [needsActionCount, setNeedsActionCount] = useState<number | null>(null);
  const pathname = usePathname();

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setSearchOpen((prev) => !prev);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);

  useEffect(() => {
    fetch("/api/admin/overview")
      .then((r) => (r.ok ? r.json() : null))
      .then((data: { needsAction?: { total?: number } } | null) => {
        if (typeof data?.needsAction?.total === "number") {
          setNeedsActionCount(data.needsAction.total);
        }
      })
      .catch(() => {});
  }, [pathname]);

  return (
    <WindowDockProvider>
      <Suspense fallback={null}>
        <RouteTransitionBar />
      </Suspense>
      <KeyboardNavHandler />
      <div className="flex min-h-screen bg-surface">
      <AdminSidebar
        brandName={brandName}
        logoUrl={logoUrl}
        isOpen={isSidebarOpen}
        onClose={() => setIsSidebarOpen(false)}
        userName={userName}
      />

      <div className="flex-1 flex flex-col min-w-0">
        <header className="sticky top-0 z-30 h-14 bg-surface/95 backdrop-blur-sm border-b border-border px-4 md:px-6 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0 flex-1">
            <button
              type="button"
              onClick={() => setIsSidebarOpen(true)}
              className="lg:hidden p-2 text-brand hover:bg-glass rounded-xl transition-colors"
              aria-label="Open menu"
            >
              <Menu className="w-5 h-5" />
            </button>

            <button
              type="button"
              onClick={() => setSearchOpen(true)}
              className="flex items-center gap-2 px-3 py-1.5 rounded-xl border border-border bg-glass hover:border-accent/40 text-xs text-muted w-full max-w-xs transition-colors"
            >
              <Search className="w-3.5 h-3.5 shrink-0" />
              <span className="truncate flex-1 text-left">
                Search orders, products, customers…
              </span>
              <kbd className="hidden sm:inline-block text-[10px] px-1.5 py-0.5 rounded bg-surface border border-border font-mono">
                Ctrl+K
              </kbd>
            </button>
          </div>

          <div className="flex items-center gap-2.5 shrink-0">
            {needsActionCount !== null && needsActionCount > 0 && (
              <Link
                href="/admin"
                className="hidden sm:inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-bold bg-amber-50 text-amber-700 border border-amber-200 hover:bg-amber-100 transition-colors"
              >
                <AlertCircle className="w-3.5 h-3.5" />
                <span>{needsActionCount} needs action</span>
              </Link>
            )}
            <QuickCreateMenu />
          </div>
        </header>

        <main className="flex-1 overflow-auto">
          <UbuntuPageFrame>{children}</UbuntuPageFrame>
        </main>
      </div>

      <GlobalSearchModal open={searchOpen} onClose={() => setSearchOpen(false)} />
    </div>
    </WindowDockProvider>
  );
}
