"use client";

import { useState, useEffect } from "react";
import { AdminSidebar } from "@/components/admin/AdminSidebar";
import { usePathname } from "next/navigation";

interface Props {
  children: React.ReactNode;
  brandName: string;
  logoUrl?: string | null;
  userName?: string | null;
}

export function AdminLayoutClient({ children, brandName, logoUrl, userName }: Props) {
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);
  const pathname = usePathname();

  // Close sidebar on navigation
  useEffect(() => {
    setIsSidebarOpen(false);
  }, [pathname]);

  return (
    <div className="flex min-h-screen bg-surface">
      {/* Mobile Top Header */}
      <header className="lg:hidden fixed top-0 left-0 right-0 h-16 bg-brand z-30 flex items-center px-4 justify-between border-b border-white/10 shadow-lg">
        <div className="flex items-center gap-3">
          <div className="w-8 h-8 rounded-lg flex items-center justify-center text-white font-bold text-sm" style={{ background: "var(--accent)" }}>
            {brandName.charAt(0)}
          </div>
          <div className="flex flex-col">
            <span className="font-display font-bold text-on-brand text-[13px] leading-tight">{brandName}</span>
            <span className="text-[10px] text-on-brand opacity-50 font-medium uppercase tracking-widest leading-tight">
              {pathname.split("/").pop()?.replace("-", " ") || "Admin"}
            </span>
          </div>
        </div>
        <button
          onClick={() => setIsSidebarOpen(true)}
          className="p-2 text-on-brand hover:bg-white/10 rounded-xl transition-colors"
        >
          <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><line x1="3" y1="12" x2="21" y2="12"/><line x1="3" y1="6" x2="21" y2="6"/><line x1="3" y1="18" x2="21" y2="18"/></svg>
        </button>
      </header>

      <AdminSidebar
        brandName={brandName}
        logoUrl={logoUrl}
        isOpen={isSidebarOpen}
        onClose={() => setIsSidebarOpen(false)}
        userName={userName}
      />

      <main className="flex-1 overflow-auto pt-16 lg:pt-0">
        {children}
      </main>
    </div>
  );
}
