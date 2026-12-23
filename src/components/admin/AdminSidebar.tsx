"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import Image from "next/image";
import {
  BarChart3,
  ExternalLink,
  FileText,
  Home,
  MessageSquareQuote,
  Package,
  Settings,
  ShoppingBag,
  Tag,
  Users,
  X,
  type LucideIcon,
} from "lucide-react";
import { cn } from "@/lib/utils";

export interface SidebarProps {
  brandName: string;
  logoUrl?: string | null;
  isOpen: boolean;
  onClose: () => void;
  userName?: string | null;
}

interface NavLink {
  href: string;
  icon: LucideIcon;
  label: string;
  exact?: boolean;
}

interface NavGroup {
  title: string;
  items: NavLink[];
}

const NAV_GROUPS: NavGroup[] = [
  {
    title: "Home",
    items: [{ href: "/admin", icon: Home, label: "Overview", exact: true }],
  },
  {
    title: "Daily",
    items: [
      { href: "/admin/records", icon: ShoppingBag, label: "Orders" },
      { href: "/admin/products", icon: Package, label: "Products" },
      { href: "/admin/users", icon: Users, label: "Customers" },
    ],
  },
  {
    title: "Growth",
    items: [
      { href: "/admin/deals", icon: Tag, label: "Deals & Coupons" },
      { href: "/admin/blog", icon: FileText, label: "Blog" },
      { href: "/admin/analytics", icon: BarChart3, label: "Reports" },
      { href: "/admin/customer-voice", icon: MessageSquareQuote, label: "Customer Voice" },
    ],
  },
  {
    title: "Settings",
    items: [{ href: "/admin/settings", icon: Settings, label: "Settings" }],
  },
];

export function AdminSidebar({ brandName, logoUrl, isOpen, onClose, userName }: SidebarProps) {
  const pathname = usePathname();

  return (
    <>
      {isOpen && (
        <div
          className="fixed inset-0 z-40 bg-black/50 backdrop-blur-sm lg:hidden transition-opacity"
          onClick={onClose}
        />
      )}

      <aside
        className={cn(
          "flex flex-col border-r overflow-y-auto fixed inset-y-0 left-0 lg:sticky lg:top-0 z-40 transition-transform duration-300 lg:translate-x-0 w-[var(--sidebar-w)]",
          isOpen ? "translate-x-0" : "-translate-x-full"
        )}
        style={{
          background:
            "linear-gradient(135deg, var(--brand), color-mix(in srgb, var(--brand), #020617 80%))",
          color: "var(--text-on-primary)",
          borderColor: "rgba(255,255,255,0.08)",
          height: "100dvh",
        }}
      >
        <div
          className="px-5 py-4 border-b flex items-center justify-between"
          style={{ borderColor: "rgba(255,255,255,0.08)" }}
        >
          <div className="flex items-center gap-2.5">
            {logoUrl ? (
              <Image
                src={logoUrl}
                alt={brandName}
                width={28}
                height={28}
                className="rounded-lg object-contain"
              />
            ) : (
              <div className="w-7 h-7 rounded-lg bg-accent flex items-center justify-center text-white font-bold text-xs">
                {brandName.charAt(0)}
              </div>
            )}
            <div>
              <div
                className="font-display font-bold text-[15px] leading-tight"
                style={{ color: "var(--text-on-primary)" }}
              >
                {brandName}
              </div>
              <div
                className="text-[10px] font-medium"
                style={{ color: "color-mix(in srgb, var(--text-on-primary), transparent 65%)" }}
              >
                Admin Console
              </div>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close sidebar"
            className="lg:hidden w-8 h-8 flex items-center justify-center rounded-lg hover:bg-white/10 transition-colors"
            style={{ color: "color-mix(in srgb, var(--text-on-primary), transparent 40%)" }}
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <nav className="flex-1 px-3 py-4 space-y-5 overflow-y-auto">
          {NAV_GROUPS.map((group) => (
            <div key={group.title} className="space-y-1">
              <div
                className="px-3 text-[10px] font-bold uppercase tracking-widest"
                style={{ color: "color-mix(in srgb, var(--text-on-primary), transparent 55%)" }}
              >
                {group.title}
              </div>
              {group.items.map((link) => {
                const Icon = link.icon;
                const active = link.exact
                  ? pathname === link.href
                  : pathname.startsWith(link.href.split("?")[0]);

                return (
                  <Link
                    key={link.href}
                    href={link.href}
                    className={cn(
                      "group flex items-center gap-3 px-3 py-2 rounded-xl text-sm font-medium transition-all duration-150 relative",
                      active ? "bg-white/12 shadow-sm" : "hover:bg-white/6"
                    )}
                    style={{
                      color: active
                        ? "var(--text-on-primary)"
                        : "color-mix(in srgb, var(--text-on-primary), transparent 32%)",
                    }}
                  >
                    {active && (
                      <span className="absolute left-0 top-1/2 -translate-y-1/2 w-1 h-5 bg-accent rounded-r-full" />
                    )}
                    <Icon
                      className={cn(
                        "w-4 h-4 shrink-0 transition-colors",
                        active ? "text-accent" : "opacity-80 group-hover:opacity-100"
                      )}
                      strokeWidth={1.85}
                    />
                    <span className="flex-1 font-semibold text-[13px]">{link.label}</span>
                  </Link>
                );
              })}
            </div>
          ))}
        </nav>

        <div className="mt-auto border-t border-white/10 p-4 space-y-3">
          {userName && (
            <div className="flex items-center gap-3 px-1">
              <div className="w-8 h-8 rounded-full bg-accent/20 border border-accent/30 flex items-center justify-center text-accent font-black text-xs">
                {userName
                  .split(" ")
                  .map((n) => n[0])
                  .join("")
                  .toUpperCase()
                  .slice(0, 2)}
              </div>
              <div className="flex-1 min-w-0">
                <div className="text-[13px] font-bold truncate leading-tight">{userName}</div>
                <div className="text-[10px] opacity-50 font-bold uppercase tracking-wider mt-0.5">
                  Administrator
                </div>
              </div>
            </div>
          )}
          <Link
            href="/"
            target="_blank"
            className="flex items-center gap-2 text-xs font-semibold transition-opacity hover:opacity-100 opacity-75 px-1"
            style={{ color: "var(--text-on-primary)" }}
          >
            <ExternalLink className="w-3.5 h-3.5" />
            <span>View Storefront</span>
          </Link>
        </div>
      </aside>
    </>
  );
}
