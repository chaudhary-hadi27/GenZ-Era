"use client";

import Link from "next/link";
import { Button } from "@/components/ui/Button";

export function BroMemberHome() {
  return (
    <section className="py-16 relative overflow-hidden bg-brand">
      {/* Decorative elements */}
      <div className="absolute top-0 right-0 w-64 h-64 bg-accent/10 rounded-full blur-3xl -mr-32 -mt-32" />
      <div className="absolute bottom-0 left-0 w-64 h-64 bg-accent/5 rounded-full blur-3xl -ml-32 -mb-32" />

      <div className="container-pad relative z-10">
        <div className="max-w-4xl mx-auto bg-white/5 border border-white/10 rounded-[2.5rem] p-8 md:p-12 backdrop-blur-sm relative overflow-hidden group">
          {/* Animated background gradient */}
          <div className="absolute inset-0 bg-gradient-to-br from-accent/5 via-transparent to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-700" />
          
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-10 items-center">
            <div>
              <div className="inline-flex items-center gap-2 bg-accent/20 text-accent px-4 py-1.5 rounded-full text-xs font-black uppercase tracking-widest mb-6">
                <span className="animate-pulse">💎</span> Exclusive Invitation
              </div>
              
              <h2 className="font-display font-black text-3xl md:text-5xl text-white leading-tight mb-6">
                Level Up your <br />
                Shopping with <br />
                <span className="text-transparent bg-clip-text bg-gradient-to-r from-accent to-[#ff8a00]">
                  Bro Membership
                </span>
              </h2>
              
              <p className="text-white/70 text-lg mb-8 font-medium leading-relaxed">
                Yaar, why pay for delivery? Join the 1% who shop like a boss with premium perks and priority service.
              </p>
              
              <div className="flex flex-col sm:flex-row gap-4">
                <Button variant="primary" size="lg" className="h-14 px-10 text-lg font-black shadow-xl shadow-accent/20">
                  Join the Fam →
                </Button>
                <div className="flex items-center gap-3 px-2">
                  <div className="flex -space-x-2">
                    {[1,2,3].map(i => (
                      <div key={i} className="w-8 h-8 rounded-full border-2 border-brand bg-surface flex items-center justify-center overflow-hidden">
                        <img src={`https://api.dicebear.com/7.x/avataaars/svg?seed=Bro${i}`} alt="Bro" />
                      </div>
                    ))}
                  </div>
                  <span className="text-white/50 text-xs font-bold">1,200+ Bros joined this week</span>
                </div>
              </div>
            </div>

            <div className="grid grid-cols-1 gap-4">
              {[
                { icon: "🚚", title: "Free Delivery Forever", desc: "No minimum order limit. Ever." },
                { icon: "⚡", title: "Priority Fulfillment", desc: "Your orders jump to the front of the queue." },
                { icon: "💎", title: "Exclusive Bro-Deals", desc: "Access to stock before everyone else." },
                { icon: "📞", title: "VIP Support", desc: "Direct line to our senior support team." },
              ].map((benefit, i) => (
                <div key={i} className="flex gap-4 p-5 rounded-2xl bg-white/5 border border-white/5 hover:bg-white/10 hover:border-white/20 transition-all cursor-default group/item">
                  <div className="text-3xl grayscale group-hover/item:grayscale-0 transition-all duration-300">{benefit.icon}</div>
                  <div>
                    <h4 className="text-white font-bold text-base mb-0.5">{benefit.title}</h4>
                    <p className="text-white/40 text-sm font-medium">{benefit.desc}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
