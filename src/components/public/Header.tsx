"use client";

import { useState, useEffect, useRef, useCallback, useSyncExternalStore } from "react";
import Link from "next/link";
import Image from "next/image";
import { useSession, signOut } from "next-auth/react";
import { useCartStore } from "@/store/cartStore";
import { useUIStore } from "@/store/uiStore";
import { cn } from "@/lib/utils";
import { formatPrice } from "@/lib/utils";
import { Heart, Package, Search, Settings, ShoppingBag, User } from "lucide-react";

interface HeaderProps {
  brandName: string;
  logoUrl?: string | null;
  accentColor?: string;
}

function AccountDropdown({ session }: { session: ReturnType<typeof useSession>["data"] }) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    function handler(e: MouseEvent) {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false);
    }
    document.addEventListener("mousedown", handler);
    return () => document.removeEventListener("mousedown", handler);
  }, []);

  const isAdmin = session?.user?.role === "admin";
  const isPro = session?.user?.isPro as boolean;
  const coins = (session?.user?.coins as number) ?? 0;

  return (
    <div ref={ref} className="relative hidden md:block">
      <button
        onClick={() => setOpen((o) => !o)}
        className="flex items-center gap-2 rounded-xl px-2 py-1 hover:bg-surface transition-colors"
      >
        {session?.user?.image ? (
          <Image src={session.user.image} alt="Account" width={32} height={32} className="rounded-full border-2 border-border" />
        ) : (
          <div className="w-8 h-8 rounded-full bg-accent/10 text-accent flex items-center justify-center font-bold text-sm">
            {session?.user?.name?.charAt(0) ?? "U"}
          </div>
        )}
        <span className="text-sm font-semibold text-text hidden lg:block max-w-[100px] truncate">
          {session?.user?.name?.split(" ")[0]}
        </span>
        <span className="text-muted text-xs">{open ? "▲" : "▼"}</span>
      </button>

      {open && (
        <div className="absolute right-0 top-full mt-2 w-56 bg-surface rounded-2xl border border-border shadow-lg animate-scale-in z-50 overflow-hidden">
          <div className="px-4 py-3 border-b border-border bg-surface">
            <p className="text-sm font-bold text-brand truncate">{session?.user?.name}</p>
            <p className="text-xs text-muted truncate">{session?.user?.email}</p>
            <div className="flex items-center gap-2 mt-1.5">
              {isPro && (
                <span className="text-[10px] font-bold bg-gold text-white px-2 py-0.5 rounded-full">
                  ⭐ PRO
                </span>
              )}
              <span className="text-[10px] font-semibold text-amber-600 bg-amber-50 px-2 py-0.5 rounded-full">
                🪙 {coins} coins
              </span>
            </div>
          </div>

          <div className="py-1.5">
            <Link href="/account" onClick={() => setOpen(false)} className="flex items-center gap-3 px-4 py-2.5 text-sm text-text hover:bg-surface transition-colors">
              <User className="w-4 h-4 text-muted" /> My Account
            </Link>
            <Link href="/orders" onClick={() => setOpen(false)} className="flex items-center gap-3 px-4 py-2.5 text-sm text-text hover:bg-surface transition-colors">
              <Package className="w-4 h-4 text-muted" /> My Orders
            </Link>
            <Link href="/wishlist" onClick={() => setOpen(false)} className="flex items-center gap-3 px-4 py-2.5 text-sm text-text hover:bg-surface transition-colors">
              <Heart className="w-4 h-4 text-red-500" /> Wishlist
            </Link>

            {isAdmin && (
              <>
                <div className="border-t border-border mx-3 my-1" />
                <Link href="/admin/analytics" onClick={() => setOpen(false)} className="flex items-center gap-3 px-4 py-2.5 text-sm text-accent font-semibold hover:bg-accent/5 transition-colors">
                  <Settings className="w-4 h-4" /> Admin Panel
                </Link>
              </>
            )}

            <div className="border-t border-border mx-3 my-1" />
            <button
              onClick={() => { setOpen(false); signOut({ callbackUrl: "/" }); }}
              className="w-full flex items-center gap-3 px-4 py-2.5 text-sm text-red-500 hover:bg-red-50 transition-colors"
            >
              <span>🚪</span> Sign Out
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

const EMPTY_SUBSCRIBE = () => () => {};

interface SearchResultProduct {
  id: string;
  name: string;
  slug: string;
  priceInPaisa: number;
  images?: Array<{ url: string; isCover?: boolean }>;
}

export function Header({ brandName, logoUrl, accentColor = "#e94560" }: HeaderProps) {
  const [scrolled, setScrolled] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [searchVal, setSearchVal] = useState("");
  const [searchResults, setSearchResults] = useState<SearchResultProduct[]>([]);
  const [searchLoading, setSearchLoading] = useState(false);
  const searchRef = useRef<HTMLInputElement>(null);
  const searchContainerRef = useRef<HTMLDivElement>(null);

  const { data: session } = useSession();
  const totalItems = useCartStore((s) => s.getTotalItems());
  const { toggleCart, toggleMobileMenu, isMobileMenuOpen } = useUIStore();

  const mounted = useSyncExternalStore(EMPTY_SUBSCRIBE, () => true, () => false);

  useEffect(() => {
    const handler = () => setScrolled(window.scrollY > 10);
    window.addEventListener("scroll", handler, { passive: true });
    return () => window.removeEventListener("scroll", handler);
  }, []);

  useEffect(() => {
    if (searchOpen) searchRef.current?.focus();
  }, [searchOpen]);

  // Live search debounce
  useEffect(() => {
    if (!searchVal.trim() || searchVal.trim().length < 2) {
      setSearchResults([]);
      return;
    }
    setSearchLoading(true);
    const timer = setTimeout(() => {
      fetch(`/api/products?search=${encodeURIComponent(searchVal.trim())}&limit=5`)
        .then(res => res.json())
        .then(data => setSearchResults(data.products || []))
        .catch(() => setSearchResults([]))
        .finally(() => setSearchLoading(false));
    }, 300);
    return () => clearTimeout(timer);
  }, [searchVal]);

  // Close search on outside click
  useEffect(() => {
    function handler(e: MouseEvent) {
      if (searchContainerRef.current && !searchContainerRef.current.contains(e.target as Node)) {
        setSearchOpen(false);
        setSearchVal("");
        setSearchResults([]);
      }
    }
    if (searchOpen) document.addEventListener("mousedown", handler);
    return () => document.removeEventListener("mousedown", handler);
  }, [searchOpen]);

  const navLinks = [
    { href: "/", label: "Home" },
    { href: "/products", label: "Products" },
    { href: "/products?deals=true", label: "Deals 🔥" },
    { href: "/blog", label: "Blog" },
    { href: "/track", label: "Track Order" },
    { href: "/contact", label: "Contact" },
  ];

  return (
    <>
      <header
        className={cn(
          "fixed top-0 left-0 right-0 z-40 transition-all duration-300 border-b border-border/10",
          scrolled ? "shadow-sm" : ""
        )}
        style={{
          height: "var(--header-h)",
          backgroundColor: "var(--header-bg)",
          color: "var(--header-text)"
        }}
      >
        <div className="container-pad h-full flex items-center gap-4">
          <Link href="/" className="flex items-center gap-2.5 shrink-0">
            {logoUrl ? (
              <Image src={logoUrl} alt={brandName} width={36} height={36} className="rounded-xl object-contain" />
            ) : (
              <div className="w-9 h-9 rounded-xl flex items-center justify-center text-white font-bold text-base"
                style={{ background: `linear-gradient(135deg, ${accentColor}, #ff6b35)` }}>
                {brandName.charAt(0)}
              </div>
            )}
            <span className="font-display font-bold text-lg hidden sm:block" style={{ color: "var(--header-text)" }}>{brandName}</span>
          </Link>

          <nav className="hidden lg:flex items-center gap-1 ml-4">
            {navLinks.map((l) => (
              <Link key={l.href} href={l.href} className="px-3 py-2 text-sm font-medium rounded-lg opacity-85 hover:opacity-100 hover:bg-accent/5 transition-all duration-150" style={{ color: "var(--header-text)" }}>
                {l.label}
              </Link>
            ))}
          </nav>

          <div className="flex-1" />

          <div ref={searchContainerRef} className="flex items-center relative z-50">
            {searchOpen ? (
              <div className="flex flex-col">
                <div className="flex items-center gap-2 border border-accent rounded-xl px-3 py-2 bg-surface animate-scale-in">
                  <span className="text-muted text-sm">⌕</span>
                  <input
                    ref={searchRef}
                    type="text"
                    value={searchVal}
                    onChange={(e) => setSearchVal(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === "Enter" && searchVal.trim()) {
                        window.location.href = `/products?search=${encodeURIComponent(searchVal)}`;
                        setSearchOpen(false);
                      }
                      if (e.key === "Escape") { setSearchOpen(false); setSearchVal(""); setSearchResults([]); }
                    }}
                    placeholder="Search products…"
                    className="w-36 md:w-52 text-sm outline-none bg-transparent"
                  />
                  {searchLoading && <span className="text-muted text-xs animate-spin">⏳</span>}
                  <button onClick={() => { setSearchOpen(false); setSearchVal(""); setSearchResults([]); }} className="text-muted hover:text-text text-xs">✕</button>
                </div>

                {/* Live search results dropdown */}
                {searchResults.length > 0 && (
                  <div className="absolute top-full mt-1 left-0 right-0 bg-surface border border-border rounded-xl shadow-xl z-50 overflow-hidden max-h-[300px] overflow-y-auto">
                    {searchResults.map((p: any) => (
                      <Link
                        key={p.id}
                        href={`/products/${p.slug}`}
                        onClick={() => { setSearchOpen(false); setSearchVal(""); setSearchResults([]); }}
                        className="flex items-center gap-3 px-3 py-2.5 hover:bg-accent/5 transition-colors border-b border-border/50 last:border-0"
                      >
                        {p.images?.[0]?.url && (
                          <div className="w-10 h-10 rounded-lg overflow-hidden bg-surface border border-border shrink-0">
                            <Image src={p.images[0].url} alt={p.name} width={40} height={40} className="object-cover w-full h-full" />
                          </div>
                        )}
                        <div className="flex-1 min-w-0">
                          <div className="text-sm font-semibold text-text truncate">{p.name}</div>
                          <div className="text-xs font-bold text-accent">{formatPrice(p.priceInPaisa)}</div>
                        </div>
                      </Link>
                    ))}
                    <Link
                      href={`/products?search=${encodeURIComponent(searchVal)}`}
                      onClick={() => { setSearchOpen(false); setSearchVal(""); setSearchResults([]); }}
                      className="block text-center text-xs font-bold text-accent py-2 hover:bg-accent/5 transition-colors"
                    >
                      View all results →
                    </Link>
                  </div>
                )}
              </div>
            ) : (
              <button onClick={() => setSearchOpen(true)} className="btn-icon w-9 h-9 rounded-xl flex items-center justify-center" aria-label="Search"><Search className="w-4 h-4" /></button>
            )}
          </div>

          <Link href="/wishlist" className="btn-icon w-9 h-9 rounded-xl hidden md:flex items-center justify-center" aria-label="Wishlist"><Heart className="w-4 h-4 text-red-500" /></Link>

          <button onClick={toggleCart} className="relative btn-icon w-9 h-9 rounded-xl flex items-center justify-center" aria-label="Cart">
            <ShoppingBag className="w-4 h-4" />
            {mounted && totalItems > 0 && (
              <span className="absolute -top-1.5 -right-1.5 min-w-[18px] h-[18px] rounded-full text-white text-[10px] font-bold flex items-center justify-center px-1"
                style={{ background: accentColor }}>
                {totalItems > 99 ? "99+" : totalItems}
              </span>
            )}
          </button>

          {session ? (
            <AccountDropdown session={session} />
          ) : (
            <Link href="/auth/login" className="hidden md:inline-flex btn-secondary text-sm px-4 py-2 rounded-xl">
              Sign In
            </Link>
          )}

          <button onClick={toggleMobileMenu} className="lg:hidden btn-icon w-9 h-9 rounded-xl flex items-center justify-center ml-1" aria-label="Menu">
            {isMobileMenuOpen ? "✕" : "☰"}
          </button>
        </div>
      </header>

      <div style={{ height: "var(--header-h)" }} />

      {isMobileMenuOpen && (
        <>
          <div className="fixed inset-0 z-30 overlay animate-fade-in lg:hidden" onClick={toggleMobileMenu} />
          <nav className="fixed top-[var(--header-h)] left-0 right-0 z-30 bg-surface border-b border-border animate-slide-up lg:hidden shadow-lg">
            <div className="flex flex-col p-4 gap-1">
              {navLinks.map((l) => (
                <Link key={l.href} href={l.href} onClick={toggleMobileMenu} className="px-4 py-3 text-sm font-semibold text-text rounded-xl hover:bg-surface hover:text-accent transition-colors">
                  {l.label}
                </Link>
              ))}
              {session ? (
                <>
                  <div className="border-t border-border my-1" />
                  <Link href="/account" onClick={toggleMobileMenu} className="px-4 py-3 text-sm font-semibold text-text rounded-xl hover:bg-surface transition-colors">
                    👤 My Account
                  </Link>
                  {session.user?.role === "admin" && (
                    <Link href="/admin/analytics" onClick={toggleMobileMenu} className="px-4 py-3 text-sm font-semibold text-accent rounded-xl hover:bg-accent/5 transition-colors">
                      ⚙️ Admin Panel
                    </Link>
                  )}
                  <button
                    onClick={() => { toggleMobileMenu(); signOut({ callbackUrl: "/" }); }}
                    className="text-left px-4 py-3 text-sm font-semibold text-red-500 rounded-xl hover:bg-red-50 transition-colors"
                  >
                    🚪 Sign Out
                  </button>
                </>
              ) : (
                <Link href="/auth/login" onClick={toggleMobileMenu} className="mt-2 btn-primary text-center py-3 rounded-xl text-sm">
                  Sign In / Register
                </Link>
              )}
            </div>
          </nav>
        </>
      )}

      <MobileBottomNav totalItems={totalItems} session={session} />
    </>
  );
}

function MobileBottomNav({ totalItems, session }: { totalItems: number; session: ReturnType<typeof useSession>["data"] }) {
  const toggleCart = useUIStore((s) => s.toggleCart);
  const [mounted, setMounted] = useState(false);
  useEffect(() => setMounted(true), []);

  return (
    <nav className="fixed bottom-0 left-0 right-0 z-40 bg-surface border-t border-border lg:hidden bottom-nav-safe">
      <div className="grid grid-cols-5 h-14">
        <Link href="/" className="flex flex-col items-center justify-center gap-0.5 text-muted hover:text-accent transition-colors">
          <span className="text-lg leading-none">🏠</span>
          <span className="text-[10px] font-medium">Home</span>
        </Link>
        <Link href="/products" className="flex flex-col items-center justify-center gap-0.5 text-muted hover:text-accent transition-colors">
          <span className="text-lg leading-none">🛍️</span>
          <span className="text-[10px] font-medium">Shop</span>
        </Link>
        <Link href="/products?deals=true" className="flex flex-col items-center justify-center gap-0.5 text-muted hover:text-accent transition-colors">
          <span className="text-lg leading-none">🔥</span>
          <span className="text-[10px] font-medium">Deals</span>
        </Link>
        <button onClick={toggleCart} className="flex flex-col items-center justify-center gap-0.5 text-muted hover:text-accent transition-colors relative">
          <span className="text-lg leading-none">🛒</span>
          {mounted && totalItems > 0 && (
            <span className="absolute top-1 right-4 w-4 h-4 bg-accent text-white text-[9px] font-bold rounded-full flex items-center justify-center">
              {totalItems}
            </span>
          )}
          <span className="text-[10px] font-medium">Cart</span>
        </button>
        {session ? (
          <Link href="/account" className="flex flex-col items-center justify-center gap-0.5 text-muted hover:text-accent transition-colors">
            <span className="text-lg leading-none">👤</span>
            <span className="text-[10px] font-medium">Account</span>
          </Link>
        ) : (
          <Link href="/auth/login" className="flex flex-col items-center justify-center gap-0.5 text-muted hover:text-accent transition-colors">
            <span className="text-lg leading-none">👤</span>
            <span className="text-[10px] font-medium">Login</span>
          </Link>
        )}
      </div>
    </nav>
  );
}