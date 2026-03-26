"use client";

import Link from "next/link";
import { Button } from "@/components/ui/Button";
import { cn } from "@/lib/utils";

interface MarketingModule {
  id: string;
  type: "membership" | "discount" | "early_access" | "custom";
  title: string;
  subtitle: string;
  ctaText: string;
  ctaUrl: string;
  isPremium: boolean;
  benefits: Array<{ icon: string; title: string; desc: string }>;
}

export function MarketingModules({ modules }: { modules: MarketingModule[] }) {
  if (!modules || modules.length === 0) return null;

  return (
    <div className="space-y-0">
      {modules.map((m, idx) => (
        <section 
          key={m.id || idx} 
          className={cn(
            "py-20 relative overflow-hidden",
            m.isPremium ? "bg-brand text-white" : "bg-[#f8fafc] text-brand"
          )}
        >
          {/* Decorative elements */}
          {m.isPremium ? (
            <>
              <div className="absolute top-0 right-0 w-96 h-96 bg-accent/10 rounded-full blur-3xl -mr-48 -mt-48" />
              <div className="absolute bottom-0 left-0 w-96 h-96 bg-accent/5 rounded-full blur-3xl -ml-48 -mb-48" />
            </>
          ) : (
            <>
              <div className="absolute top-0 right-0 w-96 h-96 bg-accent/5 rounded-full blur-3xl -mr-48 -mt-48" />
              <div className="absolute bottom-0 left-0 w-64 h-64 bg-brand/5 rounded-full blur-3xl -ml-32 -mb-32" />
            </>
          )}

          <div className="container-pad relative z-10">
            <div className={cn(
              "max-w-5xl mx-auto rounded-[3rem] p-8 md:p-14 border backdrop-blur-sm relative overflow-hidden group transition-all duration-500 hover:shadow-2xl",
              m.isPremium 
                ? "bg-white/5 border-white/10 hover:border-white/20 shadow-black/20" 
                : "bg-white border-brand/5 shadow-brand/5 hover:border-brand/10"
            )}>
              {/* Animated background gradient */}
              <div className={cn(
                "absolute inset-0 opacity-0 group-hover:opacity-100 transition-opacity duration-1000",
                m.isPremium 
                  ? "bg-gradient-to-br from-accent/10 via-transparent to-transparent" 
                  : "bg-gradient-to-br from-brand/5 via-transparent to-transparent"
              )} />
              
              <div className="grid grid-cols-1 lg:grid-cols-[1.2fr_1fr] gap-12 lg:gap-20 items-center">
                <div>
                  <div className={cn(
                    "inline-flex items-center gap-2 px-4 py-1.5 rounded-full text-[10px] font-black uppercase tracking-[0.2em] mb-8 shadow-sm",
                    m.isPremium ? "bg-accent/20 text-accent" : "bg-brand text-white"
                  )}>
                    <span className="animate-pulse">{m.type === 'membership' ? '💎' : '🚀'}</span> {m.type.replace('_', ' ')}
                  </div>
                  
                  <h2 className={cn(
                    "font-display font-black text-4xl md:text-6xl leading-[1.1] mb-8 tracking-tight",
                    m.isPremium ? "text-white" : "text-brand"
                  )}>
                    {m.title.split(' ').map((word, i) => (
                      <span key={i} className={i % 3 === 2 && m.isPremium ? "text-transparent bg-clip-text bg-gradient-to-r from-accent to-[#ff8a00]" : ""}>
                        {word}{' '}
                      </span>
                    ))}
                  </h2>
                  
                  <p className={cn(
                    "text-lg mb-10 font-medium leading-relaxed max-w-lg",
                    m.isPremium ? "text-white/70" : "text-brand/60"
                  )}>
                    {m.subtitle}
                  </p>
                  
                  <div className="flex flex-col sm:flex-row gap-5 items-center">
                    <Link 
                      href={m.ctaUrl || "#"}
                      className={cn(
                        "inline-flex items-center justify-center gap-2 transition-all duration-200",
                        "h-16 px-12 text-lg font-black rounded-2xl transition-transform hover:scale-105 active:scale-95 shadow-xl",
                        m.isPremium 
                          ? "bg-gradient-to-r from-accent to-[#ff6b35] text-white shadow-accent/20" 
                          : "bg-white text-brand border-2 border-brand/10 hover:border-brand shadow-brand/10"
                      )}
                    >
                      {m.ctaText} <span className="ml-2 group-hover:translate-x-1 transition-transform inline-block">→</span>
                    </Link>
                    
                    {m.isPremium && (
                      <div className="flex items-center gap-3">
                        <div className="flex -space-x-2">
                          {[1,2,3].map(i => (
                            <div key={i} className="w-8 h-8 rounded-full border-2 border-brand bg-surface ring-2 ring-white/10 shrink-0">
                              <img src={`https://api.dicebear.com/7.x/avataaars/svg?seed=user${i + idx}`} alt="User" />
                            </div>
                          ))}
                        </div>
                        <span className="text-white/40 text-[10px] font-black uppercase tracking-widest bg-white/5 px-3 py-1 rounded-lg">Popular Choice</span>
                      </div>
                    )}
                  </div>
                </div>

                <div className="grid grid-cols-1 gap-4">
                  {(m.benefits || []).map((benefit, i) => (
                    <div 
                      key={i} 
                      className={cn(
                        "flex gap-5 p-6 rounded-[1.75rem] border transition-all duration-300 group/item hover:-translate-y-1 hover:shadow-lg",
                        m.isPremium 
                          ? "bg-white/5 border-white/5 hover:bg-white/10 hover:border-white/20" 
                          : "bg-surface border-brand/5 hover:border-brand/10 hover:bg-white"
                      )}
                    >
                      <div className={cn(
                        "text-3xl shrink-0 transition-transform duration-500 group-hover/item:scale-110",
                        m.isPremium ? "grayscale group-hover/item:grayscale-0" : ""
                      )}>
                        {benefit.icon}
                      </div>
                      <div>
                        <h4 className={cn(
                          "font-black text-lg mb-1 tracking-tight",
                          m.isPremium ? "text-white" : "text-brand"
                        )}>
                          {benefit.title}
                        </h4>
                        <p className={cn(
                          "text-sm font-medium leading-normal",
                          m.isPremium ? "text-white/40" : "text-brand/50"
                        )}>
                          {benefit.desc}
                        </p>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </section>
      ))}
    </div>
  );
}
