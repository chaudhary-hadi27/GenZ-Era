"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import Image from "next/image";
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
  icon: string;
  label: string;
  badge?: string;
}

interface NavSection {
  section: string;
  links: NavLink[];
}

const NAV: NavSection[] = [
  {
    section: "Analytics",
    links: [
      { href: "/admin/analytics", icon: "📊", label: "User Behavior", badge: "LIVE" },
    ],
  },
  {
    section: "Catalog",
    links: [
      { href: "/admin/products", icon: "📦", label: "Products" },
      { href: "/admin/products?tab=categories", icon: "🗂️", label: "Categories" },
    ],
  },
  {
    section: "Marketing",
    links: [
      { href: "/admin/deals", icon: "🏷️", label: "Deals & Coupons" },
    ],
  },
  {
    section: "Business",
    links: [
      { href: "/admin/records", icon: "📈", label: "Sales Records" },
    ],
  },
  {
    section: "Customers",
    links: [
      { href: "/admin/users", icon: "👥", label: "Users Management" },
      { href: "/admin/membership", icon: "💎", label: "Member Requests", badge: "NEW" },
      { href: "/admin/reviews", icon: "⭐", label: "Reviews" },
      { href: "/admin/feedback", icon: "💬", label: "Feedback" },
    ],
  },
  {
    section: "System",
    links: [
      { href: "/admin/settings", icon: "⚙️", label: "Brand Settings" },
      { href: "/admin/trash", icon: "🗑️", label: "Danger Zone" },
    ],
  },
];

export function AdminSidebar({ brandName, logoUrl, isOpen, onClose, userName }: SidebarProps) {
  const pathname = usePathname();

  return (
    <>
      {/* Mobile Backdrop */}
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
          background: "linear-gradient(135deg, var(--brand), color-mix(in srgb, var(--brand), #020617 80%))",
          color: "var(--text-on-primary)",
          borderColor: "rgba(255,255,255,0.08)",
          height: "100dvh",
        }}
      >
      {/* Brand */}
      <div 
        className="px-5 py-5 border-b flex items-center justify-between"
        style={{ borderColor: "rgba(0,0,0,0.05)" }} // Subtle border
      >
        <div className="flex items-center gap-2.5">
          {logoUrl ? (
            <Image src={logoUrl} alt={brandName} width={28} height={28} className="rounded-lg object-contain" />
          ) : (
            <div className="w-7 h-7 rounded-lg bg-accent flex items-center justify-center text-white font-bold text-xs">
              {brandName.charAt(0)}
            </div>
          )}
          <div>
            <div className="font-display font-bold text-white text-[15px]">{brandName}</div>
            <div className="text-[10px] text-white/30 font-medium">Admin Panel</div>
          </div>
        </div>
        
        {/* Close button for mobile */}
        <button
          onClick={onClose}
          className="lg:hidden w-8 h-8 flex items-center justify-center text-white/50 hover:text-white"
        >
          ✕
        </button>
      </div>

      {/* Nav */}
      <nav className="flex-1 px-3 py-4 space-y-4">
        {NAV.map((section) => (
          <div key={section.section}>
            <p className="text-[10px] font-bold uppercase tracking-widest opacity-25 px-2 mb-1.5">
              {section.section}
            </p>
            {section.links.map((link) => {
              const active =
                pathname === link.href ||
                (link.href !== "/admin" && pathname.startsWith(link.href.split("?")[0]));
              return (
                <Link
                  key={link.href}
                  href={link.href}
                  className={cn(
                    "flex items-center gap-2.5 px-3 py-2.5 rounded-xl text-[13.5px] font-medium transition-all duration-150 mb-0.5",
                    active
                      ? "bg-white/10 shadow-sm" 
                      : "opacity-60 hover:opacity-100 hover:bg-white/5"
                  )}
                  style={{ color: "inherit" }}
                >
                  <span
                    className={cn(
                      "w-7 h-7 rounded-lg flex items-center justify-center text-sm shrink-0",
                      active ? "bg-accent" : "bg-white/8"
                    )}
                  >
                    {link.icon}
                  </span>
                  <span className="flex-1">{link.label}</span>
                  {link.badge && (
                    <span className="text-[9px] font-bold bg-accent text-white px-1.5 py-0.5 rounded-full">
                      {link.badge}
                    </span>
                  )}
                </Link>
              );
            })}
          </div>
        ))}
      </nav>

      {/* Profile/Footer */}
      <div className="mt-auto border-t border-white/10 p-4 space-y-3">
        {userName && (
          <div className="flex items-center gap-3 px-2 py-2 mb-2">
            <div className="w-8 h-8 rounded-full bg-accent/20 border border-accent/30 flex items-center justify-center text-accent font-black text-xs">
              {userName.split(" ").map(n => n[0]).join("").toUpperCase().slice(0, 2)}
            </div>
            <div className="flex-1 min-w-0">
              <div className="text-[13px] font-bold truncate leading-tight">{userName}</div>
              <div className="text-[10px] opacity-40 font-black uppercase tracking-widest mt-0.5">Administrator</div>
            </div>
          </div>
        )}
        <Link
          href="/"
          target="_blank"
          className="flex items-center gap-2 text-white/40 hover:text-white/70 text-[11px] font-bold transition-all px-1 hover:translate-x-1"
        >
          <span>🌐</span>
          <span>View Store →</span>
        </Link>
      </div>
    </aside>
    </>
  );
}
