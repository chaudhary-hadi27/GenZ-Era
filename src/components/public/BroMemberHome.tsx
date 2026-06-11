"use client";

import Link from "next/link";

export function BroMemberHome() {
  return (
    <section className="relative overflow-hidden bg-[#09090b] shrink-0 w-[calc(100vw-2rem)] max-w-[600px] snap-start rounded-[2.5rem] border border-white/10 group shadow-2xl will-change-transform">
      {/* Mesh / Noise texture */}
      <div className="absolute inset-0 opacity-[0.04] pointer-events-none mix-blend-overlay" style={{ backgroundImage: 'url("data:image/svg+xml,%3Csvg viewBox=%220 0 400 400%22 xmlns=%22http://www.w3.org/2000/svg%22%3E%3Cfilter id=%22noiseFilter%22%3E%3CfeTurbulence type=%22fractalNoise%22 baseFrequency=%220.8%22 numOctaves=%223%22 stitchTiles=%22stitch%22/%3E%3C/filter%3E%3Crect width=%22100%25%22 height=%22100%25%22 filter=%22url(%23noiseFilter)%22/%3E%3C/svg%3E")' }}></div>
      
      {/* Glows */}
      <div className="absolute top-0 right-0 w-[300px] h-[300px] md:w-[400px] md:h-[400px] bg-accent/20 rounded-full blur-[80px] md:blur-[100px] -mr-32 -mt-32 md:-mr-48 md:-mt-48 transition-all duration-1000 group-hover:bg-accent/30 mix-blend-screen" />
      <div className="absolute bottom-0 left-0 w-[200px] h-[200px] md:w-[300px] md:h-[300px] bg-white/5 rounded-full blur-[60px] md:blur-[80px] -ml-24 -mb-24 md:-ml-32 md:-mb-32" />

      <div className="relative z-10 p-6 md:p-10 flex flex-col justify-between h-full min-h-[320px] md:min-h-[400px]">
        
        {/* Top Header */}
        <div className="flex justify-between items-start">
          <div className="inline-flex items-center gap-2 bg-white/5 backdrop-blur-md border border-white/10 text-white/90 px-3 py-1.5 rounded-full text-[10px] font-bold uppercase tracking-widest shadow-sm">
            <div className="w-1.5 h-1.5 bg-accent rounded-full animate-pulse shadow-[0_0_8px_rgba(255,255,255,0.5)]"></div>
            Invite Only
          </div>
          <div className="text-white/10 font-black text-2xl md:text-3xl tracking-tighter select-none">BRO.</div>
        </div>

        {/* Main Content */}
        <div className="mt-8 mb-8">
          <h2 className="font-display font-black text-4xl md:text-5xl text-white leading-none mb-3 md:mb-4 tracking-tighter drop-shadow-md">
            Join the 1%
          </h2>
          <p className="text-white/60 text-sm md:text-base font-medium max-w-sm leading-relaxed">
            Skip the queue. End delivery fees. Access drops before everyone else. This is not for everyone.
          </p>
          
          {/* Badges */}
          <div className="flex flex-wrap gap-2 mt-5 md:mt-6">
            {["0 Delivery Fees", "Priority Line", "Early Drops", "VIP Support"].map((perk, i) => (
              <span key={i} className="text-[9px] md:text-[10px] font-bold uppercase tracking-[0.15em] text-white/70 bg-white/5 border border-white/10 px-3 py-1.5 rounded-full backdrop-blur-md">
                {perk}
              </span>
            ))}
          </div>
        </div>

        {/* Footer / CTA */}
        <div className="flex flex-col sm:flex-row gap-4 items-center justify-between border-t border-white/5 pt-6 mt-auto">
          <div className="flex items-center gap-3 w-full sm:w-auto">
            <div className="flex -space-x-2 shrink-0">
              {[1,2,3].map(i => (
                <div key={i} className="w-7 h-7 md:w-8 md:h-8 rounded-full border border-[#09090b] flex items-center justify-center overflow-hidden grayscale opacity-70">
                  <img src={`https://api.dicebear.com/7.x/avataaars/svg?seed=VIP${i}`} alt="Bro" loading="lazy" />
                </div>
              ))}
              <div className="w-7 h-7 md:w-8 md:h-8 rounded-full border border-[#09090b] bg-white/10 backdrop-blur-md flex items-center justify-center text-white/60 text-[9px] md:text-[10px] font-bold">
                +1K
              </div>
            </div>
          </div>
          
          <Link href="/membership" className="w-full sm:w-auto h-12 md:h-14 px-8 rounded-2xl bg-white text-black hover:bg-white/90 font-black tracking-tight text-sm md:text-base shadow-[0_0_30px_rgba(255,255,255,0.05)] hover:shadow-[0_0_40px_rgba(255,255,255,0.15)] transition-all inline-flex items-center justify-center">
            Unlock Access →
          </Link>
        </div>
      </div>
    </section>
  );
}
