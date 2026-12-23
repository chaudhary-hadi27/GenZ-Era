"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import {
  BarChart3,
  CreditCard,
  Crown,
  FileText,
  Home,
  MessageSquareQuote,
  Package,
  Search,
  Settings,
  ShoppingBag,
  Tag,
  Users,
  type LucideIcon,
} from "lucide-react";
import { formatPrice } from "@/lib/utils";
import { StatusBadge } from "./StatusBadge";

interface SearchResult {
  orders: Array<{ id: string; orderNumber: string; status: string; totalInPaisa: number }>;
  products: Array<{ id: string; name: string; sku: string | null; priceInPaisa: number; stock: number }>;
  customers: Array<{ id: string; name: string | null; email: string | null; isPro: boolean | null }>;
}

const ADMIN_PAGES: Array<{ label: string; href: string; icon: LucideIcon }> = [
  { label: "Home — Overview & Needs Action", href: "/admin", icon: Home },
  { label: "Orders — Sales Records", href: "/admin/records", icon: ShoppingBag },
  { label: "Products & Categories", href: "/admin/products", icon: Package },
  { label: "Customers & Pro Requests", href: "/admin/users", icon: Users },
  { label: "Deals & Coupons", href: "/admin/deals", icon: Tag },
  { label: "Blog Posts", href: "/admin/blog", icon: FileText },
  { label: "Sales Reports & Analytics", href: "/admin/analytics", icon: BarChart3 },
  { label: "Customer Voice (Reviews & Messages)", href: "/admin/customer-voice", icon: MessageSquareQuote },
  { label: "Settings — Store", href: "/admin/settings?tab=store", icon: Settings },
  { label: "Settings — Payments & Shipping", href: "/admin/settings?tab=payments", icon: CreditCard },
  { label: "Settings — Membership", href: "/admin/settings?tab=membership", icon: Crown },
];

export function GlobalSearchModal({
  open,
  onClose,
}: {
  open: boolean;
  onClose: () => void;
}) {
  const router = useRouter();
  const [query, setQuery] = useState("");
  const [loading, setLoading] = useState(false);
  const [results, setResults] = useState<SearchResult>({
    orders: [],
    products: [],
    customers: [],
  });

  const handleClose = () => {
    setQuery("");
    setResults({ orders: [], products: [], customers: [] });
    onClose();
  };

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") handleClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);

  useEffect(() => {
    if (!open || query.trim().length < 2) return;
    const timer = setTimeout(async () => {
      setLoading(true);
      try {
        const res = await fetch(`/api/admin/search?q=${encodeURIComponent(query.trim())}`);
        if (res.ok) {
          const data = (await res.json()) as SearchResult;
          setResults(data);
        }
      } finally {
        setLoading(false);
      }
    }, 220);
    return () => clearTimeout(timer);
  }, [query, open]);

  if (!open) return null;

  const activeResults =
    query.trim().length >= 2 ? results : { orders: [], products: [], customers: [] };

  const matchingPages = ADMIN_PAGES.filter((p) =>
    p.label.toLowerCase().includes(query.trim().toLowerCase())
  ).slice(0, 5);

  function go(href: string) {
    handleClose();
    router.push(href);
  }

  return (
    <div className="fixed inset-0 z-50 flex items-start justify-center pt-16 px-4">
      <div className="fixed inset-0 bg-black/50 backdrop-blur-xs" onClick={handleClose} />
      <div className="relative z-10 w-full max-w-xl bg-surface border border-border rounded-2xl shadow-2xl overflow-hidden">
        <div className="flex items-center gap-2.5 px-4 py-3 border-b border-border">
          <Search className="w-4 h-4 text-muted shrink-0" />
          <input
            autoFocus
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search orders (ORD-), products, customers, or pages…"
            className="flex-1 bg-transparent text-sm text-text outline-none"
          />
          {loading && <span className="text-[10px] text-muted">Searching…</span>}
          <kbd className="text-[10px] px-1.5 py-0.5 rounded bg-glass border border-border text-muted">
            ESC
          </kbd>
        </div>

        <div className="max-h-96 overflow-y-auto p-3 space-y-4">
          {activeResults.orders.length > 0 && (
            <div>
              <div className="text-[10px] font-bold uppercase text-muted px-2 mb-1">Orders</div>
              {activeResults.orders.map((o) => (
                <button
                  key={o.id}
                  onClick={() => go(`/admin/records/${o.id}`)}
                  className="w-full flex items-center justify-between px-3 py-2 rounded-xl hover:bg-glass text-left text-sm"
                >
                  <span className="font-mono font-bold text-brand">{o.orderNumber}</span>
                  <div className="flex items-center gap-2">
                    <span className="text-xs text-muted">{formatPrice(o.totalInPaisa)}</span>
                    <StatusBadge status={o.status} />
                  </div>
                </button>
              ))}
            </div>
          )}

          {activeResults.products.length > 0 && (
            <div>
              <div className="text-[10px] font-bold uppercase text-muted px-2 mb-1">Products</div>
              {activeResults.products.map((p) => (
                <button
                  key={p.id}
                  onClick={() => go(`/admin/products?search=${encodeURIComponent(p.name)}`)}
                  className="w-full flex items-center justify-between px-3 py-2 rounded-xl hover:bg-glass text-left text-sm"
                >
                  <span className="font-medium text-text truncate">{p.name}</span>
                  <span className="text-xs text-muted shrink-0">
                    {formatPrice(p.priceInPaisa)} · {p.stock} left
                  </span>
                </button>
              ))}
            </div>
          )}

          {activeResults.customers.length > 0 && (
            <div>
              <div className="text-[10px] font-bold uppercase text-muted px-2 mb-1">Customers</div>
              {activeResults.customers.map((c) => (
                <button
                  key={c.id}
                  onClick={() =>
                    go(`/admin/users?search=${encodeURIComponent(c.email || c.name || "")}`)
                  }
                  className="w-full flex items-center justify-between px-3 py-2 rounded-xl hover:bg-glass text-left text-sm"
                >
                  <span className="font-medium text-text truncate">{c.name || c.email}</span>
                  <span className="text-xs text-muted">{c.isPro ? "Pro" : "Customer"}</span>
                </button>
              ))}
            </div>
          )}

          {matchingPages.length > 0 && (
            <div>
              <div className="text-[10px] font-bold uppercase text-muted px-2 mb-1">Pages</div>
              {matchingPages.map((p) => {
                const Icon = p.icon;
                return (
                  <button
                    key={p.href}
                    onClick={() => go(p.href)}
                    className="w-full flex items-center gap-2.5 px-3 py-2 rounded-xl hover:bg-glass text-left text-sm"
                  >
                    <Icon className="w-4 h-4 text-muted" />
                    <span className="font-medium text-text">{p.label}</span>
                  </button>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
