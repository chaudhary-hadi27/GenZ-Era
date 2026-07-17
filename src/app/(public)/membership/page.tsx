import { getBrandSettings } from "@/lib/db/queries";
import Link from "next/link";
import { MembershipForm } from "@/components/public/MembershipForm";

export default async function MembershipPage() {
  const settings = await getBrandSettings();
  const paymentMethods = (settings.paymentCredentials as any[]) || [];

  return (
    <div className="min-h-screen bg-surface selection:bg-accent selection:text-on-accent pb-20">
      {/* Hero Section */}
      <section className="relative pt-24 sm:pt-32 pb-16 sm:pb-20 overflow-hidden">
        <div className="absolute top-0 right-0 w-[400px] h-[400px] bg-accent/10 rounded-full blur-[120px] -mr-64 -mt-64 pointer-events-none" />
        <div className="absolute bottom-0 left-0 w-[400px] h-[400px] bg-accent/5 rounded-full blur-[120px] -ml-64 -mb-64 pointer-events-none" />

        <div className="container-pad relative z-10 text-center">
          <div className="inline-flex items-center gap-2 bg-accent/20 text-accent px-4 py-1.5 rounded-full text-[10px] font-black uppercase tracking-[0.3em] mb-6">
            💎 Membership Application
          </div>
          <h1 className="font-display font-black text-4xl sm:text-6xl md:text-8xl text-main leading-[0.9] mb-6 tracking-tighter">
            JOIN THE <br />
            <span className="text-transparent bg-clip-text bg-gradient-to-r from-accent via-[#ff8a00] to-accent">
              INNER CIRCLE
            </span>
          </h1>
          <p className="max-w-xl mx-auto text-muted text-base sm:text-lg font-medium leading-relaxed mb-4">
            Manual Bank/Mobile Transfer process
          </p>

          {/* Trust avatars + count */}
          <div className="flex items-center justify-center gap-4 mt-8">
            <div className="flex -space-x-3">
              {/* Generate 8 diverse avatars */}
              {["seed1", "seed2", "seed3", "seed4", "seed5", "seed6", "seed7", "seed8"].map((seed, i) => (
                <div
                  key={seed}
                  className="w-9 h-9 sm:w-11 sm:h-11 rounded-full border-2 border-surface overflow-hidden bg-accent/10 shadow-md"
                  style={{ zIndex: 8 - i }}
                >
                  {/* Use dicebear for avatar variety */}
                  <img
                    src={`https://api.dicebear.com/7.x/avataaars/svg?seed=${seed}&backgroundColor=b6e3f4,c0aede,d1d4f9,ffd5dc,ffdfbf`}
                    alt="member"
                    className="w-full h-full object-cover"
                  />
                </div>
              ))}
              <div className="w-9 h-9 sm:w-11 sm:h-11 rounded-full border-2 border-surface bg-accent flex items-center justify-center text-white text-[10px] font-black shadow-md">
                +1.5K
              </div>
            </div>
            <div className="text-left">
              <div className="font-black text-main text-sm sm:text-base">1,500+ Members</div>
              <div className="text-xs text-muted font-medium">Already inside the circle</div>
            </div>
          </div>

          {/* CTA to join */}
          <div className="mt-8">
            <a
              href="#join-form"
              className="inline-flex items-center gap-2 px-8 py-3.5 rounded-2xl bg-gradient-to-r from-accent to-orange-500 text-white font-black text-base shadow-xl shadow-accent/25 hover:-translate-y-1 hover:shadow-2xl transition-all"
            >
              Join Now — Rs. {(settings.membershipFee ?? 999).toLocaleString()}
              <span className="ml-1">→</span>
            </a>
            <p className="text-xs text-muted mt-3">One-time payment · Activate within 1-2 hours</p>
          </div>
        </div>
      </section>

      {/* Pricing comparison */}
      <section className="container-pad relative z-10 mb-12">
        <div className="bg-glass border border-border/10 rounded-[2.5rem] overflow-hidden backdrop-blur-xl shadow-2xl">
          <div className="grid lg:grid-cols-[1fr_1.2fr] divide-y lg:divide-y-0 lg:divide-x divide-border/10">
            {/* Basic Tier */}
            <div className="p-8 sm:p-10 flex flex-col justify-between opacity-50 bg-glass/5">
              <div>
                <h3 className="text-muted font-black text-lg mb-6 tracking-tight uppercase">Basic User</h3>
                <ul className="space-y-4">
                  {["Standard Delivery", "Regular Prices", "No Coin Multiplier", "Standard Support"].map((f, i) => (
                    <li key={i} className="flex items-center gap-3 text-muted text-sm font-medium">
                      <span>❌</span> {f}
                    </li>
                  ))}
                </ul>
              </div>
              <div className="mt-10">
                <div className="text-3xl font-black text-main/30">Free</div>
                <div className="text-[10px] text-muted font-bold uppercase mt-1">Default Account</div>
              </div>
            </div>

            {/* Pro Tier */}
            <div className="p-8 sm:p-10 bg-accent/5 relative overflow-hidden group border-2 border-accent/20">
              <div className="absolute top-0 right-0 bg-accent text-on-accent font-black text-[10px] uppercase px-4 py-2 rounded-bl-2xl">
                Best Value ⭐
              </div>
              <h3 className="text-accent font-black text-xl mb-6 tracking-tight uppercase">Inner Circle Pro</h3>
              <ul className="space-y-5">
                {[
                  { t: "Free Delivery Forever", d: "Zero delivery fees on all future orders", i: "🚚" },
                  { t: "Priority Fulfillment", d: "Orders jump to the front of the queue", i: "⚡" },
                  { t: "2x Coin Multiplier", d: "Earn double rewards on every purchase", i: "🪙" },
                  { t: "Inner Circle Deals", d: "Access to private sales & early drops", i: "🎟️" },
                ].map((f, i) => (
                  <li key={i} className="flex gap-4">
                    <span className="text-xl shrink-0 leading-none">{f.i}</span>
                    <div>
                      <h4 className="text-main font-bold text-sm leading-none mb-1.5">{f.t}</h4>
                      <p className="text-muted text-[11px] leading-tight font-medium">{f.d}</p>
                    </div>
                  </li>
                ))}
              </ul>
              <div className="mt-10 flex items-end gap-3">
                <div>
                  <div className="text-muted text-sm line-through font-bold mb-1 opacity-50">Rs. 2,500</div>
                  <div className="text-4xl sm:text-5xl font-black text-main tracking-tighter">
                    Rs. {(settings.membershipFee ?? 999).toLocaleString()}
                  </div>
                </div>
                <div className="bg-accent/10 text-accent text-[9px] font-black px-3 py-1 rounded-full mb-1 uppercase tracking-widest border border-accent/20">
                  One-time Fee
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Main Form Section */}
      <section id="join-form" className="container-pad relative z-10 scroll-mt-24">
        <div className="text-center mb-10">
          <h2 className="text-main font-black text-2xl uppercase tracking-tighter">Submit Your Proof</h2>
          <p className="text-muted text-sm font-medium mt-2">
            Send payment to one of our accounts and upload the screenshot.
          </p>
        </div>
        <MembershipForm
          methods={paymentMethods}
          pricingOptions={[
            { months: 1,  label: "1 Month",  price: settings.membershipFee ?? 999,                          badge: "" },
            { months: 3,  label: "3 Months", price: Math.round((settings.membershipFee ?? 999) * 2.5),      badge: "Popular" },
            { months: 6,  label: "6 Months", price: Math.round((settings.membershipFee ?? 999) * 4.5),      badge: "Save 25%" },
            { months: 12, label: "1 Year",   price: Math.round((settings.membershipFee ?? 999) * 8),        badge: "Best Value" },
          ]}
        />
      </section>
    </div>
  );
}