"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import Image from "next/image";
import { cn } from "@/lib/utils";

interface SidebarProps {
  brandName: string;
  logoUrl?: string | null;
}

const NAV = [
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
    section: "System",
    links: [
      { href: "/admin/settings", icon: "⚙️", label: "Brand Settings" },
    ],
  },
];

export function AdminSidebar({ brandName, logoUrl }: SidebarProps) {
  const pathname = usePathname();

  return (
    <aside
      className="flex flex-col border-r border-white/10 overflow-y-auto"
      style={{
        width: "var(--sidebar-w)",
        background: "var(--brand)",
        minHeight: "calc(100vh - var(--header-h))",
      }}
    >
      {/* Brand */}
      <div className="px-5 py-5 border-b border-white/10">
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
      </div>

      {/* Nav */}
      <nav className="flex-1 px-3 py-4 space-y-4">
        {NAV.map((section) => (
          <div key={section.section}>
            <p className="text-[10px] font-bold uppercase tracking-widest text-white/25 px-2 mb-1.5">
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
                      ? "bg-accent/15 text-white"
                      : "text-white/55 hover:text-white hover:bg-white/7"
                  )}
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

      {/* Footer */}
      <div className="px-5 py-4 border-t border-white/10">
        <Link
          href="/"
          target="_blank"
          className="flex items-center gap-2 text-white/40 hover:text-white/70 text-xs font-medium transition-colors"
        >
          <span>🌐</span>
          <span>View Store →</span>
        </Link>
      </div>
    </aside>
  );
}
