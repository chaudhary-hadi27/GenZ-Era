"use client";

import Image from "next/image";
import { Button } from "@/components/ui/Button";
import type { HeroProductConfig, SocialLink } from "./types";

const PLATFORMS = [
  { value: "instagram", icon: "📸" },
  { value: "facebook", icon: "📘" },
  { value: "youtube", icon: "▶️" },
  { value: "tiktok", icon: "🎵" },
  { value: "whatsapp", icon: "💬" },
  { value: "twitter", icon: "🐦" },
];

interface SettingsLivePreviewProps {
  name: string;
  primary: string;
  accent: string;
  logoPreview: string;
  logoFile: File | null;
  heroType: "image" | "video";
  heroMediaPreview: string;
  heroMediaFile: File | null;
  heroProductConfig: HeroProductConfig;
  heroTitle: string;
  heroSubtitle: string;
  heroCtaText: string;
  socialLinks: SocialLink[];
  saving: boolean;
  saved: boolean;
  onSave: () => void;
}

export function SettingsLivePreview({
  name,
  primary,
  accent,
  logoPreview,
  logoFile,
  heroType,
  heroMediaPreview,
  heroMediaFile,
  heroProductConfig,
  heroTitle,
  heroSubtitle,
  heroCtaText,
  socialLinks,
  saving,
  saved,
  onSave,
}: SettingsLivePreviewProps) {
  return (
    <div className="lg:sticky lg:top-24 h-fit self-start space-y-4">
      <div className="card p-0 overflow-hidden shadow-2xl shadow-brand/10 border-border/50 bg-[#f8fafc]">
        <div className="px-4 py-3 border-b border-border bg-white flex justify-between items-center">
          <h2 className="font-bold text-sm text-brand">✨ Live Preview</h2>
          <span className="text-[10px] bg-accent/10 text-accent font-bold px-2 py-0.5 rounded-full">
            Mobile View
          </span>
        </div>

        <div
          className="flex flex-col mx-auto bg-surface overflow-hidden border-x border-b border-border shadow-inner"
          style={{ height: "500px", width: "100%", maxWidth: "320px", margin: "0 auto" }}
        >
          <div className="flex items-center justify-between px-4 py-3 bg-surface border-b border-border shrink-0">
            <div className="flex items-center gap-2">
              {logoPreview || logoFile ? (
                <Image
                  src={logoFile ? URL.createObjectURL(logoFile) : logoPreview}
                  alt="Logo"
                  width={22}
                  height={22}
                  className="rounded-md object-contain"
                />
              ) : (
                <div
                  className="w-6 h-6 rounded-md flex items-center justify-center text-white text-[10px] font-bold"
                  style={{ background: `linear-gradient(135deg, ${accent}, #ff6b35)` }}
                >
                  {name.charAt(0)}
                </div>
              )}
              <span className="font-display font-bold text-brand text-sm">{name || "Store"}</span>
            </div>
            <div className="flex gap-2">
              <span className="text-[12px] opacity-70">🔍</span>
              <span className="text-[12px] opacity-70">🛒</span>
            </div>
          </div>

          <div className="overflow-y-auto flex-1 pb-4">
            <div
              className="relative text-center bg-gray-900 border-b border-border shrink-0"
              style={{ height: "200px" }}
            >
              {heroMediaPreview || heroMediaFile ? (
                heroType === "video" ? (
                  <video
                    src={heroMediaFile ? URL.createObjectURL(heroMediaFile) : heroMediaPreview}
                    autoPlay
                    muted
                    loop
                    className="absolute inset-0 w-full h-full object-cover opacity-60"
                    style={{
                      objectPosition: `calc(50% + ${(heroProductConfig?.x || 0) / 2}%) calc(50% + ${(heroProductConfig?.y || 0) / 2}%)`,
                      transform: `scale(${heroProductConfig.scale})`,
                      filter: `blur(${heroProductConfig.blur || 0}px)`,
                    }}
                  />
                ) : (
                  <Image
                    src={heroMediaFile ? URL.createObjectURL(heroMediaFile) : heroMediaPreview}
                    alt="Hero"
                    fill
                    className="absolute inset-0 w-full h-full object-cover opacity-60"
                    style={{
                      objectPosition: `calc(50% + ${(heroProductConfig?.x || 0) / 2}%) calc(50% + ${(heroProductConfig?.y || 0) / 2}%)`,
                      transform: `scale(${heroProductConfig.scale})`,
                      filter: `blur(${heroProductConfig.blur || 0}px)`,
                    }}
                  />
                )
              ) : (
                <div className="absolute inset-0 w-full h-full bg-slate-800" />
              )}

              <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/40 to-transparent flex flex-col items-center justify-center p-4">
                <div className="font-display font-bold text-white text-lg mb-1 leading-tight text-balance shadow-black">
                  {heroTitle || "Discover Premium Products"}
                </div>
                {heroSubtitle && <div className="text-white/80 text-[10px] mb-3">{heroSubtitle}</div>}
                <button
                  className="text-white text-[10px] px-5 py-2 rounded-xl font-bold shadow-lg"
                  style={{ background: `linear-gradient(135deg, ${accent}, #ff6b35)` }}
                >
                  {heroCtaText || "Shop Now"}
                </button>
              </div>
            </div>

            <div className="px-4 py-3 flex justify-between items-end">
              <h3 className="text-xs font-bold text-brand">Featured Products</h3>
              <span className="text-[9px] text-accent font-semibold">View All</span>
            </div>

            <div className="px-4 grid grid-cols-2 gap-3 shrink-0">
              {[1, 2].map((n) => (
                <div
                  key={n}
                  className="bg-surface rounded-2xl border border-border overflow-hidden shadow-sm flex flex-col"
                >
                  <div className="h-24 bg-slate-100 flex items-center justify-center text-3xl shrink-0">
                    {n === 1 ? "👟" : "🎧"}
                    {n === 1 && (
                      <span className="absolute top-1 left-1 bg-accent/10 border border-accent/20 text-accent text-[8px] font-bold px-1.5 py-0.5 rounded-full">
                        HOT
                      </span>
                    )}
                  </div>
                  <div className="p-2.5 flex flex-col flex-1">
                    <div className="text-[10px] font-semibold mb-0.5 text-brand truncate">
                      Product Name
                    </div>
                    <div className="text-[11px] font-extrabold text-brand">Rs 4,500</div>
                    <div className="mt-auto pt-2">
                      <button
                        className="w-full py-1.5 rounded-lg text-white text-[10px] font-bold"
                        style={{ background: `linear-gradient(135deg, ${accent}, #ff6b35)` }}
                      >
                        Add to Cart
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="px-4 py-3 flex items-center justify-between" style={{ background: primary }}>
            <span className="font-display font-bold text-white text-xs">{name || "Store"}</span>
            <div className="flex gap-1.5">
              {socialLinks.slice(0, 3).map((s, i) => (
                <span key={i} className="text-xs">
                  {PLATFORMS.find((p) => p.value === s.platform)?.icon ?? "🌐"}
                </span>
              ))}
            </div>
          </div>
        </div>
      </div>

      <div className="card space-y-3 bg-surface border-border">
        <h3 className="font-bold text-sm text-brand">📋 Updates Overview</h3>
        <ul className="text-xs text-muted space-y-1.5 list-disc pl-4">
          <li>
            <strong>Brand Identity:</strong> Store Name, Font Family, and Logo are mapped to every
            global section.
          </li>
          <li>
            <strong>Theme Colors:</strong> Calculates ideal text color contrast. Re-styles
            backgrounds, buttons, headers, footers automatically.
          </li>
          <li>
            <strong>Hero Section:</strong> Affects the large storefront welcome banner.
          </li>
          <li>
            <strong>Store Settings:</strong> Social icons map to footers and &apos;Free
            shipping&apos; threshold changes checkout banners and rewards.
          </li>
        </ul>
        <div className="mt-2 text-xs font-semibold text-brand bg-surface p-2 rounded-md border border-border">
          💡 Changes apply to the live store immediately after saving.
        </div>
      </div>

      <Button
        onClick={onSave}
        loading={saving}
        disabled={saved}
        className="w-full btn-primary h-12 text-base shadow-xl mt-4"
      >
        {saved ? "✅ Settings Saved" : "💾 Save Settings"}
      </Button>
    </div>
  );
}
