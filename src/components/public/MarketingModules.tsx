"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { cn } from "@/lib/utils";
import { Modal } from "@/components/ui/Modal";

interface MarketingModule {
  id: string;
  type: "membership" | "community" | "blog" | "discount" | "early_access" | "custom";
  title: string;
  subtitle: string;
  ctaText: string;
  ctaUrl: string;
  isPremium: boolean;
  isHidden?: boolean;
  bgColor?: string;
  textColor?: string;
  benefits: Array<{ icon: string; title: string; desc: string }>;
}

export function MarketingModules({ 
  modules, 
  brandName = "ShopOS",
  whatsappGroupLink,
  whatsappCommunityLink,
}: { 
  modules: MarketingModule[]; 
  brandName: string;
  whatsappGroupLink?: string | null;
  whatsappCommunityLink?: string | null;
}) {
  const scrollRef = useRef<HTMLDivElement>(null);
  const [showWhatsappModal, setShowWhatsappModal] = useState(false);

  useEffect(() => {
    const el = scrollRef.current;
    if (!el) return;

    const interval = setInterval(() => {
      const maxScroll = el.scrollWidth - el.clientWidth;
      if (el.scrollLeft >= maxScroll - 10) {
        el.scrollTo({ left: 0, behavior: "smooth" });
      } else {
        el.scrollBy({ left: el.clientWidth * 0.8, behavior: "smooth" });
      }
    }, 5000);
    return () => clearInterval(interval);
  }, []);

  return (
    <div 
      ref={scrollRef} 
      className="flex overflow-x-auto snap-x snap-mandatory hide-scrollbar gap-4 md:gap-6 pb-8 px-4 sm:px-8 mt-6 md:mt-10"
    >
      {(modules || []).filter(m => !m.isHidden).map((m, idx) => {
        const displayTitle = m.title.replace("{{brandName}}", brandName);
        const isMembership = m.type === "membership";
        const isBlog = m.type === "blog";
        const isCommunity = m.type === "community" || m.id === "whatsapp-community";

        // For "Join the 1%" fix URL if it was incorrectly configured as /membership
        const ctaUrl = m.id === "join-1-percent" ? "/membership" : (m.ctaUrl || "#");

        return (
          <section 
            key={m.id || idx} 
            className={cn(
              "relative overflow-hidden w-[calc(100vw-2.5rem)] max-w-[580px] snap-start shrink-0 rounded-[2.5rem] border group shadow-2xl transition-all flex flex-col h-full will-change-transform",
              (m.isPremium) ? "bg-[#09090b] border-white/10" : "bg-card-bg border-border/40"
            )}
            style={{
              backgroundColor: m.bgColor,
              color: m.textColor
            }}
          >
            {/* Mesh / Noise texture */}
            <div 
              className={cn(
                "absolute inset-0 pointer-events-none mix-blend-overlay z-0",
                m.isPremium ? "opacity-[0.04]" : "opacity-[0.02]"
              )}
              style={{ backgroundImage: 'url("data:image/svg+xml,%3Csvg viewBox=%220 0 400 400%22 xmlns=%22http://www.w3.org/2000/svg%22%3E%3Cfilter id=%22noiseFilter%22%3E%3CfeTurbulence type=%22fractalNoise%22 baseFrequency=%220.8%22 numOctaves=%223%22 stitchTiles=%22stitch%22/%3E%3C/filter%3E%3Crect width=%22100%25%22 height=%22100%25%22 filter=%22url(%23noiseFilter)%22/%3E%3C/svg%3E")' }}
            />
            
            {/* Dynamic Glows */}
            {m.isPremium ? (
              <>
                <div className="absolute top-0 right-0 w-[300px] h-[300px] bg-accent/20 rounded-full blur-[80px] -mr-32 -mt-32 mix-blend-screen group-hover:bg-accent/30 transition-colors duration-1000" />
                <div className="absolute bottom-0 left-0 w-[200px] h-[200px] bg-white/5 rounded-full blur-[60px] -ml-24 -mb-24" />
              </>
            ) : (
              <>
                <div className="absolute top-0 right-0 w-[300px] h-[300px] bg-brand/5 rounded-full blur-[80px] -mr-32 -mt-32" />
                <div className="absolute bottom-0 left-0 w-[200px] h-[200px] bg-accent/5 rounded-full blur-[60px] -ml-24 -mb-24" />
              </>
            )}

            <div className="relative z-10 p-7 md:p-10 flex flex-col h-full min-h-[400px] md:min-h-[440px]">
              
              {/* Header: Type Badge & Secondary Info */}
              <div className="flex justify-between items-start mb-8 md:mb-12">
                <div className={cn(
                  "inline-flex items-center gap-2 px-3 py-1.5 rounded-full text-[10px] font-black uppercase tracking-[0.15em] shadow-sm backdrop-blur-md border",
                  m.isPremium 
                    ? "bg-white/5 border-white/10 text-white/90" 
                    : "bg-brand/5 border-brand/10 text-brand"
                )}>
                  {isMembership && <div className={cn("w-1.5 h-1.5 rounded-full animate-pulse shadow-[0_0_8px]", m.isPremium ? "bg-accent shadow-white/50" : "bg-brand shadow-brand/50")} />}
                  <span>{isMembership ? 'Invite Only' : m.type.replace('_', ' ')}</span>
                </div>
                
                <div className={cn(
                  "font-black text-2xl md:text-3xl tracking-tighter select-none transition-all group-hover:tracking-normal duration-500",
                  m.isPremium ? "text-white/10" : "text-brand/5"
                )}>
                  {isMembership ? 'PREMIUM.' : isCommunity ? 'SOCIAL.' : isBlog ? 'READS.' : 'DISCOUNT.'}
                </div>
              </div>

              {/* Main Content */}
              <div className="flex-1">
                <h2 className={cn(
                  "font-display font-black text-4xl md:text-5xl leading-[0.95] mb-4 tracking-tighter drop-shadow-sm",
                  m.isPremium ? "text-white" : "text-brand"
                )} style={{ color: m.textColor }}>
                  {displayTitle}
                </h2>
                
                <p className={cn(
                  "text-sm md:text-base mb-6 md:mb-8 font-medium leading-relaxed max-w-[90%] md:max-w-md opacity-70",
                  m.isPremium ? "text-white/70" : "text-brand/80"
                )}>
                  {m.subtitle}
                </p>

                {/* Benefits as small pills for better mobile space */}
                <div className="flex flex-wrap gap-2 mb-8">
                  {(m.benefits || []).map((benefit, i) => (
                    <div 
                      key={i} 
                      className={cn(
                        "flex items-center gap-2 px-3 py-2 rounded-xl text-[10px] md:text-[11px] font-bold uppercase tracking-wider transition-all border backdrop-blur-sm",
                        m.isPremium 
                          ? "bg-white/5 border-white/5 text-white/60 hover:bg-white/10 hover:border-white/10" 
                          : "bg-brand/5 border-brand/5 text-brand/60 hover:bg-brand/10 hover:border-brand/10"
                      )}
                    >
                      <span className="text-sm">{benefit.icon}</span>
                      {benefit.title}
                    </div>
                  ))}
                </div>
              </div>

              {/* Footer: Avatars & CTA */}
              <div className={cn(
                "flex flex-col sm:flex-row gap-6 items-center justify-between mt-auto pt-6 border-t",
                m.isPremium ? "border-white/5" : "border-brand/5"
              )}>
                {/* Community/Social Proof */}
                <div className="flex items-center gap-4 w-full sm:w-auto">
                    <div className="flex -space-x-2 shrink-0">
                      {[1, 2, 3].map(i => (
                        <div 
                          key={i} 
                          className={cn(
                            "w-8 h-8 md:w-9 md:h-9 rounded-full border-2 flex items-center justify-center overflow-hidden transition-all group-hover:scale-110",
                            m.isPremium ? "border-[#09090b] grayscale opacity-70" : "border-white shadow-sm"
                          )}
                        >
                          <img 
                            src={`https://api.dicebear.com/7.x/avataaars/svg?seed=${m.id}${i}`} 
                            alt="User" 
                            loading="lazy" 
                            className="w-full h-full object-cover"
                          />
                        </div>
                      ))}
                      <div className={cn(
                        "w-8 h-8 md:w-9 md:h-9 rounded-full border-2 flex items-center justify-center text-[10px] font-black backdrop-blur-md transition-all group-hover:scale-110",
                        m.isPremium 
                          ? "border-[#09090b] bg-white/10 text-white/60" 
                          : "border-white bg-brand/10 text-brand"
                      )}>
                        +1K
                      </div>
                    </div>
                    <div className="flex flex-col">
                      <span className={cn(
                        "text-[10px] font-black uppercase tracking-widest leading-none mb-1",
                        m.isPremium ? "text-white/40" : "text-brand/40"
                      )}>Join the</span>
                      <span className={cn(
                        "text-[11px] font-black uppercase tracking-widest leading-none",
                        m.isPremium ? "text-white/90" : "text-brand"
                      )}>{isMembership ? '1% Circle' : isCommunity ? 'Community' : 'Readership'}</span>
                    </div>
                </div>

                {/* Action CTA */}
                {isCommunity && (whatsappGroupLink || whatsappCommunityLink) ? (
                  <button 
                    onClick={() => {
                      if (whatsappGroupLink && whatsappCommunityLink) {
                        setShowWhatsappModal(true);
                      } else {
                        window.location.href = (whatsappGroupLink || whatsappCommunityLink) as string;
                      }
                    }}
                    className={cn(
                      "w-full sm:w-auto h-12 md:h-14 px-8 md:px-10 rounded-2xl font-black tracking-tighter text-sm md:text-base shadow-2xl transition-all inline-flex items-center justify-center hover:scale-[1.02] active:scale-[0.98]",
                      m.isPremium 
                        ? "bg-white text-black hover:bg-white/90 shadow-white/5" 
                        : "bg-brand text-white hover:bg-brand/90 shadow-brand/20"
                    )}
                  >
                    {m.ctaText} <span className="ml-2 transition-transform group-hover:translate-x-1">→</span>
                  </button>
                ) : (
                  <Link 
                    href={ctaUrl}
                    className={cn(
                      "w-full sm:w-auto h-12 md:h-14 px-8 md:px-10 rounded-2xl font-black tracking-tighter text-sm md:text-base shadow-2xl transition-all inline-flex items-center justify-center hover:scale-[1.02] active:scale-[0.98]",
                      m.isPremium 
                        ? "bg-white text-black hover:bg-white/90 shadow-white/5" 
                        : "bg-brand text-white hover:bg-brand/90 shadow-brand/20"
                    )}
                  >
                    {m.ctaText} <span className="ml-2 transition-transform group-hover:translate-x-1">→</span>
                  </Link>
                )}
              </div>
            </div>
          </section>
        );
      })}

      {showWhatsappModal && (
        <Modal isOpen={showWhatsappModal} onClose={() => setShowWhatsappModal(false)} title="Join our WhatsApp">
          <div className="flex flex-col gap-4 p-2">
            <p className="text-sm font-medium text-muted mb-2">Choose which WhatsApp group you would like to join:</p>
            {whatsappCommunityLink && (
              <a href={whatsappCommunityLink} target="_blank" rel="noopener noreferrer" className="btn-primary w-full py-4 text-center justify-center rounded-xl font-bold bg-[#25D366] hover:bg-[#128C7E] text-white">
                Join WhatsApp Community
              </a>
            )}
            {whatsappGroupLink && (
              <a href={whatsappGroupLink} target="_blank" rel="noopener noreferrer" className="btn-secondary w-full py-4 text-center justify-center rounded-xl font-bold bg-white border-2 border-[#25D366] text-[#128C7E] hover:bg-[#25D366]/5">
                Join WhatsApp Group
              </a>
            )}
          </div>
        </Modal>
      )}
    </div>
  );
}
