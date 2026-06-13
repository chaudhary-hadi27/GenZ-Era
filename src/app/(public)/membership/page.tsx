import { getBrandSettings } from "@/lib/db/queries";
import { Button } from "@/components/ui/Button";
import Link from "next/link";
import { MembershipForm } from "@/components/public/MembershipForm";

export default async function MembershipPage() {
  const settings = await getBrandSettings();
  const paymentMethods = (settings.paymentCredentials as any[]) || [];

  return (
    <div className="min-h-screen bg-surface selection:bg-accent selection:text-on-accent pb-32">
      {/* Hero Section */}
      <section className="relative pt-32 pb-20 overflow-hidden">
        <div className="absolute top-0 right-0 w-[500px] h-[500px] bg-accent/10 rounded-full blur-[120px] -mr-64 -mt-64" />
        <div className="absolute bottom-0 left-0 w-[500px] h-[500px] bg-accent/5 rounded-full blur-[120px] -ml-64 -mb-64" />
        
        <div className="container-pad relative z-10 text-center">
          <div className="inline-flex items-center gap-2 bg-accent/20 text-accent px-4 py-1.5 rounded-full text-[10px] font-black uppercase tracking-[0.3em] mb-8">
            💎 Membership Application
          </div>
          <h1 className="font-display font-black text-5xl md:text-8xl text-main leading-[0.9] mb-8 tracking-tighter">
            JOIN THE <br />
            <span className="text-transparent bg-clip-text bg-gradient-to-r from-accent via-[#ff8a00] to-accent animate-gradient">
              INNER CIRCLE
            </span>
          </h1>
          <p className="max-w-xl mx-auto text-muted text-lg md:text-xl font-medium leading-relaxed mb-6">
            Manual Bank/Mobile Transfer process:
          </p>
        </div>
      </section>

      {/* Pricing Analysis section */}
      <section className="container-pad relative z-10 -mt-10">
        <div className="bg-glass border border-border/10 rounded-[2.5rem] overflow-hidden backdrop-blur-xl shadow-2xl">
          <div className="grid lg:grid-cols-[1fr_1.2fr] divide-y lg:divide-y-0 lg:divide-x divide-border/10">
            {/* Basic Tier (Implicit) */}
            <div className="p-10 flex flex-col justify-between opacity-50 bg-glass/5">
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
              <div className="mt-12">
                <div className="text-3xl font-black text-main/30">Free</div>
                <div className="text-[10px] text-muted font-bold uppercase mt-1">Default Account</div>
              </div>
            </div>

            {/* Pro Tier (Anchor & Spotlight) */}
            <div className="p-10 bg-accent/5 relative overflow-hidden group border-2 border-accent/20">
              <div className="absolute top-0 right-0 bg-accent text-on-accent font-black text-[10px] uppercase px-4 py-2 rounded-bl-2xl">
                Best Value ⭐
              </div>
                <h3 className="text-accent font-black text-xl mb-6 tracking-tight uppercase">Inner Circle Pro</h3>
              <ul className="space-y-5">
                {[
                  { t: "Free Delivery Forever", d: "Zero delivery fees on all future orders", i: "🚚" },
                  { t: "Priority Fulfillment", d: "Orders jump to the front of the queue", i: "⚡" },
                  { t: "2x Coin Multiplier", d: "Earn double rewards on every purchase (Get 20 coins per product instead of 10)", i: "🪙" },
                  { t: "Inner Circle Deals", d: "Access to private sales & early drops", i: "🎟️" }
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

              <div className="mt-12 flex items-end gap-3 translate-y-1">
                <div>
                  <div className="text-muted text-sm line-through font-bold mb-1 opacity-50">Rs. 2,500</div>
                  <div className="text-5xl font-black text-main tracking-tighter drop-shadow-xl animate-pulse">Rs. {(settings.membershipFee ?? 999).toLocaleString()}</div>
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
      <section className="container-pad relative z-10 mt-16">
        <div className="text-center mb-10">
            <h2 className="text-main font-black text-2xl uppercase tracking-tighter">Submit Your Proof</h2>
            <p className="text-muted text-sm font-medium mt-2">Send payment to one of our accounts and upload the screenshot.</p>
        </div>
        <MembershipForm methods={paymentMethods} membershipFee={settings.membershipFee ?? 999} />
      </section>
    </div>
  );
}
