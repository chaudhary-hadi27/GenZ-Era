"use client";

import { useSession } from "next-auth/react";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/Button";
import { resolveMembershipPricing } from "@/lib/membership";

export default function ProMembershipPage() {
  const { data: session } = useSession();
  const router = useRouter();
  const [loading, setLoading] = useState(false);
  const [proPrice, setProPrice] = useState<number | null>(null);

  useEffect(() => {
    fetch("/api/settings/public")
      .then((r) => r.json())
      .then((d) => {
        const s = d?.settings;
        const tiers = resolveMembershipPricing(s?.membershipPricing, s?.membershipFee);
        setProPrice(tiers[0]?.price ?? s?.membershipFee ?? 999);
      })
      .catch(() => setProPrice(999));
  }, []);

  const isPro = session?.user?.isPro;

  async function handleUpgrade() {
    if (!session) {
      router.push("/auth/login?callbackUrl=/account/pro");
      return;
    }
    
    setLoading(true);
    try {
      const res = await fetch("/api/users/pro", { method: "POST" });
      if (res.ok) {
        alert("Welcome to ShopOS Pro! You've been awarded 500 bonus coins.");
        router.refresh();
        router.push("/account");
      } else {
        const err = await res.json();
        alert(err.error || "Failed to upgrade");
      }
    } catch {
      alert("Network error");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="container-pad py-12 max-w-4xl min-h-[70vh]">
      {/* Header */}
      <div className="text-center mb-12">
        <div className="inline-block px-4 py-1.5 rounded-full bg-accent/10 border border-accent/20 text-accent font-bold text-sm tracking-widest uppercase mb-4 shadow-[0_0_15px_rgba(var(--accent),0.2)]">
          ShopOS Premium
        </div>
        <h1 className="font-display font-black text-4xl sm:text-5xl text-brand mb-4">
          Upgrade to <span className="text-transparent bg-clip-text bg-gradient-to-r from-accent to-orange-500">Pro</span>
        </h1>
        <p className="text-muted text-lg max-w-xl mx-auto">
          Get the ultimate shopping experience with exclusive perks, faster delivery, and a massive coin multiplier!
        </p>
      </div>

      <div className="grid md:grid-cols-2 gap-8 items-center max-w-3xl mx-auto">
        {/* Benefits Card */}
        <div className="card space-y-6 relative overflow-hidden bg-gradient-to-br from-brand to-brand2 text-white border-0 shadow-2xl">
          <div className="absolute top-0 right-0 w-32 h-32 bg-white/5 rounded-full -translate-y-10 translate-x-10 blur-xl" />
          <div className="absolute bottom-0 left-0 w-40 h-40 bg-accent/20 rounded-full translate-y-10 -translate-x-10 blur-2xl" />
          
          <h2 className="font-bold text-2xl relative z-10">Exclusive Benefits</h2>
          
          <ul className="space-y-4 relative z-10">
            {[
              { icon: "🪙", title: "2x Coin Multiplier", desc: "Earn double coins on every single purchase." },
              { icon: "🎫", title: "Pro-Only Coupons", desc: "Access high-value discount codes." },
              { icon: "🚀", title: "Priority Processing", desc: "Your orders get shipped out first." },
              { icon: "🎁", title: "500 Bonus Coins", desc: "Instantly credited upon activation!" },
            ].map((b, i) => (
              <li key={i} className="flex gap-3 items-start bg-white/5 p-3 rounded-xl border border-white/10 backdrop-blur-sm">
                <span className="text-2xl shrink-0 drop-shadow-md">{b.icon}</span>
                <div>
                  <h4 className="font-bold text-[15px]">{b.title}</h4>
                  <p className="text-white/70 text-xs mt-0.5">{b.desc}</p>
                </div>
              </li>
            ))}
          </ul>
        </div>

        {/* Action Card */}
        <div className="card text-center py-8 px-6 border-2 border-accent/20 shadow-xl shadow-accent/5">
          {isPro ? (
            <div className="flex flex-col items-center justify-center min-h-[250px]">
              <div className="text-6xl mb-4 drop-shadow-xl animate-pulse">👑</div>
              <h2 className="font-display font-bold text-2xl text-brand">You are a Pro!</h2>
              <p className="text-muted text-sm mt-2 mb-6">Enjoy your exclusive benefits across the store.</p>
              <Button onClick={() => router.push("/products")} variant="primary" fullWidth className="shadow-lg shadow-brand/20">
                Start Shopping Now
              </Button>
            </div>
          ) : (
            <div className="flex flex-col items-center justify-center min-h-[250px]">
              <div className="text-5xl mb-3">💎</div>
              <h2 className="font-bold text-xl text-brand mb-1">Pro Membership</h2>
              <div className="font-display font-black text-4xl text-brand mb-4">
                {proPrice !== null ? `Rs. ${proPrice.toLocaleString()}` : "Loading…"}
              </div>
              
              <Button 
                onClick={handleUpgrade} 
                loading={loading} 
                variant="primary" 
                fullWidth 
                size="lg"
                className="h-14 font-extrabold text-base bg-gradient-to-r from-accent to-orange-500 hover:from-orange-500 hover:to-accent transition-all shadow-xl shadow-accent/25 border-0"
              >
                Become a Pro Member
              </Button>
              <p className="text-[10px] text-muted mt-3">One-time payment. Upgrade applied instantly.</p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
