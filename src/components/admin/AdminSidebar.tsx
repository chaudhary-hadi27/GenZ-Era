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
  exact?: boolean;
}

const NAV: NavLink[] = [
  { href: "/admin/analytics", icon: "📊", label: "Dashboard", badge: "LIVE" },
  { href: "/admin/products", icon: "📦", label: "Products" },
  { href: "/admin/deals", icon: "🏷️", label: "Deals & Coupons" },
  { href: "/admin/records", icon: "📈", label: "Sales Records" },
  { href: "/admin/customer-voice", icon: "⭐", label: "Customer Voice" },
  { href: "/admin/users", icon: "👥", label: "People" },
  { href: "/admin/blog", icon: "📝", label: "Blog Editor" },
  { href: "/admin/settings", icon: "⚙️", label: "Settings" },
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
            <div className="font-display font-bold text-[15px]" style={{ color: "var(--text-on-primary)" }}>{brandName}</div>
            <div className="text-[10px] font-medium" style={{ color: "color-mix(in srgb, var(--text-on-primary), transparent 70%)" }}>Admin Panel</div>
          </div>
        </div>
        
        {/* Close button for mobile */}
        <button
          onClick={onClose}
          className="lg:hidden w-8 h-8 flex items-center justify-center transition-opacity hover:opacity-100"
          style={{ color: "color-mix(in srgb, var(--text-on-primary), transparent 50%)" }}
        >
          ✕
        </button>
      </div>

      {/* Nav */}
      <nav className="flex-1 px-3 py-6 space-y-1">
        {NAV.map((link) => {
          const isDashboard = link.href === "/admin/analytics";
          const active = isDashboard 
            ? pathname === link.href 
            : pathname.startsWith(link.href.split("?")[0]);
            
          return (
            <Link
              key={link.href}
              href={link.href}
              className={cn(
                "group flex items-center gap-3 px-3 py-3 rounded-xl text-sm font-medium transition-all duration-300 relative overflow-hidden",
                active
                  ? "bg-white/10 shadow-sm" 
                  : "hover:bg-white/5"
              )}
              style={{ 
                color: active ? "var(--text-on-primary)" : "color-mix(in srgb, var(--text-on-primary), transparent 40%)" 
              }}
            >
              {active && (
                <span className="absolute left-0 top-1/2 -translate-y-1/2 w-1 h-1/2 bg-accent rounded-r-full" />
              )}
              <span
                className={cn(
                  "w-8 h-8 rounded-lg flex items-center justify-center text-lg shrink-0 transition-transform group-hover:scale-110",
                  active ? "bg-accent/20 border border-accent/30 shadow-inner" : "bg-white/5 border border-white/10"
                )}
              >
                {link.icon}
              </span>
              <span className="flex-1 font-semibold">{link.label}</span>
              {link.badge && (
                <span className="text-[9px] font-bold bg-accent text-on-accent px-2 py-0.5 rounded-full shadow-sm">
                  {link.badge}
                </span>
              )}
            </Link>
          );
        })}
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
          className="flex items-center gap-2 text-[11px] font-bold transition-all px-1 hover:translate-x-1"
          style={{ color: "color-mix(in srgb, var(--text-on-primary), transparent 60%)" }}
        >
          <span>🌐</span>
          <span>View Store →</span>
        </Link>
      </div>
    </aside>
    </>
  );
}
