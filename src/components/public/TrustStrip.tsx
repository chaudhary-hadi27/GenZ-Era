"use client";

import { cn } from "@/lib/utils";

interface TrustItem {
  icon: React.ReactNode;
  title: string;
  sub: string;
}

interface Props {
  className?: string;
  items: TrustItem[];
}

export function TrustStrip({ className, items }: Props) {
  return (
    <section className={cn("bg-surface border-b border-border relative z-20 shadow-sm overflow-hidden", className)}>
      {/* Subtle background pattern & ghost icons */}
      <div className="absolute inset-0 opacity-[0.03] pointer-events-none select-none">
        <svg width="100%" height="100%" xmlns="http://www.w3.org/2000/svg">
          <defs>
            <pattern id="dotPattern" x="0" y="0" width="20" height="20" patternUnits="userSpaceOnUse">
              <circle cx="2" cy="2" r="1" fill="currentColor" />
            </pattern>
          </defs>
          <rect width="100%" height="100%" fill="url(#dotPattern)" />
        </svg>
        
        {/* Floating Ghost Icons */}
        <div className="absolute top-2 left-[10%] text-brand transform -rotate-12 scale-150">
          <svg xmlns="http://www.w3.org/2000/svg" width="48" height="48" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1" strokeLinecap="round" strokeLinejoin="round"><path d="M21 11.5a8.38 8.38 0 0 1-.9 3.8 8.5 8.5 0 1 1-7.6-14.08l.9.08a8.38 8.38 0 0 1 7.6 10.2z"/><path d="M7 11V7l5-1 5 1v4"/></svg>
        </div>
        <div className="absolute bottom-4 right-[15%] text-brand transform rotate-12 scale-125">
          <svg xmlns="http://www.w3.org/2000/svg" width="48" height="48" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1" strokeLinecap="round" strokeLinejoin="round"><circle cx="12" cy="12" r="10"/><polyline points="12 6 12 12 16 14"/></svg>
        </div>
        <div className="absolute top-1/2 left-[45%] text-brand opacity-50 transform -rotate-6">
          <svg xmlns="http://www.w3.org/2000/svg" width="64" height="64" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1" strokeLinecap="round" strokeLinejoin="round"><path d="m13 2-2 10h9l-11 10"/></svg>
        </div>
      </div>
      
      <div className="container-pad py-5 sm:py-8 relative z-10 overflow-hidden">
        <div className="flex overflow-x-auto snap-x snap-mandatory hide-scrollbar items-center gap-6 sm:gap-12 pb-2">
          {items.map((t, i) => (
            <div key={i} className="flex shrink-0 min-w-[200px] flex-col sm:flex-row items-center sm:items-start text-center sm:text-left gap-3 group snap-start">
              <div className="w-10 h-10 sm:w-12 sm:h-12 flex items-center justify-center rounded-2xl bg-accent/10 border border-accent/20 group-hover:bg-accent/20 group-hover:scale-110 transition-all duration-300 text-accent shrink-0">
                {t.icon}
              </div>
              <div className="flex flex-col gap-0.5 mt-1 sm:mt-0">
                <div className="text-[13px] sm:text-sm font-extrabold text-brand tracking-tight leading-tight">
                  {t.title}
                </div>
                <div className="text-[11px] sm:text-xs text-muted font-medium leading-tight">
                  {t.sub}
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

// Professional SVG Icons
export const Icons = {
  Clock: (
    <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><circle cx="12" cy="12" r="10"/><polyline points="12 6 12 12 16 14"/></svg>
  ),
  Truck: (
    <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><rect x="1" y="3" width="15" height="13"/><polygon points="16 8 20 8 23 11 23 16 16 16 16 8"/><circle cx="5.5" cy="18.5" r="2.5"/><circle cx="18.5" cy="18.5" r="2.5"/></svg>
  ),
  Shield: (
    <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/></svg>
  ),
  Support: (
    <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><path d="M3 18v-6a9 9 0 0 1 18 0v6"/><path d="M21 19a2 2 0 0 1-2 2h-1a2 2 0 0 1-2-2v-3a2 2 0 0 1 2-2h3z"/><path d="M3 19a2 2 0 0 0 2 2h1a2 2 0 0 0 2-2v-3a2 2 0 0 0-2-2H3z"/></svg>
  ),
};
