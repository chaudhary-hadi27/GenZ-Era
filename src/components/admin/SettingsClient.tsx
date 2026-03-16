"use client";

import { useState } from "react";
import Image from "next/image";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import type { BrandSettings } from "@/lib/db/schema";
import { cn } from "@/lib/utils";

const PLATFORMS = [
  { value: "instagram", label: "Instagram", icon: "📸" },
  { value: "facebook", label: "Facebook", icon: "📘" },
  { value: "youtube", label: "YouTube", icon: "▶️" },
  { value: "tiktok", label: "TikTok", icon: "🎵" },
  { value: "whatsapp", label: "WhatsApp", icon: "💬" },
  { value: "twitter", label: "Twitter / X", icon: "🐦" },
];

const ACCENT_PRESETS = ["#e94560", "#ff6b35", "#f59e0b", "#10b981", "#6366f1", "#ec4899", "#0ea5e9"];
const PRIMARY_PRESETS = ["#0f0f1a", "#1a1a2e", "#0f4c81", "#1a3c34", "#3d0066", "#1e1e1e"];

type SocialLink = { platform: string; url: string; label: string };

export function SettingsClient({ initialSettings }: { initialSettings: BrandSettings }) {
  const [name, setName] = useState(initialSettings.name);
  const [primary, setPrimary] = useState(initialSettings.primaryColor);
  const [accent, setAccent] = useState(initialSettings.accentColor);
  const [heroTitle, setHeroTitle] = useState(initialSettings.heroTitle ?? "");
  const [heroSubtitle, setHeroSubtitle] = useState(initialSettings.heroSubtitle ?? "");
  const [heroCtaText, setHeroCtaText] = useState(initialSettings.heroCtaText ?? "Shop Now");
  const [freeShipping, setFreeShipping] = useState(String(initialSettings.freeShippingThreshold));
  const [pwaEnabled, setPwaEnabled] = useState(initialSettings.pwaEnabled);
  const [socialLinks, setSocialLinks] = useState<SocialLink[]>(
    (initialSettings.socialLinks as SocialLink[]) ?? []
  );
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const [logoFile, setLogoFile] = useState<File | null>(null);
  const [logoPreview, setLogoPreview] = useState(initialSettings.logoUrl ?? "");
  const [uploadingLogo, setUploadingLogo] = useState(false);

  function addSocial() {
    setSocialLinks((prev) => [...prev, { platform: "instagram", url: "", label: "" }]);
  }
  function removeSocial(i: number) {
    setSocialLinks((prev) => prev.filter((_, idx) => idx !== i));
  }
  function updateSocial(i: number, field: keyof SocialLink, val: string) {
    setSocialLinks((prev) => prev.map((s, idx) => (idx === i ? { ...s, [field]: val } : s)));
  }

  async function uploadLogo(file: File) {
    setUploadingLogo(true);
    try {
      const fd = new FormData();
      fd.append("file", file);
      fd.append("type", "brand");
      const res = await fetch("/api/upload", { method: "POST", body: fd });
      const data = await res.json();
      if (data.url) {
        setLogoPreview(data.url);
        return { url: data.url, publicId: data.publicId };
      }
    } finally {
      setUploadingLogo(false);
    }
    return null;
  }

  async function save() {
    setSaving(true);
    try {
      let logoUrl = initialSettings.logoUrl;
      let logoPublicId = initialSettings.logoPublicId;

      if (logoFile) {
        const uploaded = await uploadLogo(logoFile);
        if (uploaded) { logoUrl = uploaded.url; logoPublicId = uploaded.publicId; }
      }

      await fetch("/api/settings", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name,
          primaryColor: primary,
          accentColor: accent,
          heroTitle,
          heroSubtitle,
          heroCtaText,
          freeShippingThreshold: Number(freeShipping),
          pwaEnabled,
          socialLinks,
          ...(logoUrl ? { logoUrl, logoPublicId } : {}),
        }),
      });

      setSaved(true);
      setTimeout(() => setSaved(false), 2500);
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="p-8">
      <div className="flex items-start justify-between mb-8">
        <div>
          <h1 className="font-display font-bold text-2xl text-brand">Brand Settings</h1>
          <p className="text-muted text-sm mt-1">Customize every aspect of your storefront</p>
        </div>
        <Button onClick={save} loading={saving} variant="primary" size="md">
          {saved ? "✅ Saved!" : "💾 Save All Changes"}
        </Button>
      </div>

      <div className="grid lg:grid-cols-[1fr_340px] gap-8 items-start">
        {/* Left — settings panels */}
        <div className="space-y-6">

          {/* Brand Identity */}
          <div className="card space-y-4">
            <h2 className="font-bold text-base text-brand">🏪 Brand Identity</h2>
            <Input label="Store Name" value={name} onChange={(e) => setName(e.target.value)} placeholder="My Store" />

            {/* Logo upload */}
            <div>
              <label className="label">Store Logo</label>
              <div className="flex items-center gap-4">
                {(logoPreview || logoFile) && (
                  <div className="w-16 h-16 rounded-xl border border-border overflow-hidden bg-surface flex items-center justify-center">
                    <Image
                      src={logoFile ? URL.createObjectURL(logoFile) : logoPreview}
                      alt="Logo"
                      width={64}
                      height={64}
                      className="object-contain"
                    />
                  </div>
                )}
                <label className="btn-secondary text-sm px-4 py-2 cursor-pointer">
                  {uploadingLogo ? "Uploading…" : "Upload Logo"}
                  <input
                    type="file"
                    accept="image/*"
                    className="hidden"
                    onChange={(e) => {
                      const f = e.target.files?.[0];
                      if (f) setLogoFile(f);
                    }}
                  />
                </label>
                <p className="text-xs text-muted">PNG, SVG, or WebP · Auto-optimized</p>
              </div>
            </div>
          </div>

          {/* Theme Colors */}
          <div className="card space-y-4">
            <h2 className="font-bold text-base text-brand">🎨 Theme Colors</h2>

            <div>
              <label className="label">Primary Color (header, footer)</label>
              <div className="flex items-center gap-2 flex-wrap">
                {PRIMARY_PRESETS.map((c) => (
                  <button
                    key={c}
                    onClick={() => setPrimary(c)}
                    className={cn(
                      "w-8 h-8 rounded-xl border-2 transition-all",
                      primary === c ? "border-brand scale-110" : "border-transparent hover:border-border"
                    )}
                    style={{ background: c }}
                  />
                ))}
                <input
                  type="color"
                  value={primary}
                  onChange={(e) => setPrimary(e.target.value)}
                  className="w-8 h-8 rounded-xl border border-border cursor-pointer"
                  title="Custom color"
                />
                <span className="text-xs text-muted font-mono">{primary}</span>
              </div>
            </div>

            <div>
              <label className="label">Accent / Button Color</label>
              <div className="flex items-center gap-2 flex-wrap">
                {ACCENT_PRESETS.map((c) => (
                  <button
                    key={c}
                    onClick={() => setAccent(c)}
                    className={cn(
                      "w-8 h-8 rounded-xl border-2 transition-all",
                      accent === c ? "border-brand scale-110" : "border-transparent hover:border-border"
                    )}
                    style={{ background: c }}
                  />
                ))}
                <input
                  type="color"
                  value={accent}
                  onChange={(e) => setAccent(e.target.value)}
                  className="w-8 h-8 rounded-xl border border-border cursor-pointer"
                  title="Custom color"
                />
                <span className="text-xs text-muted font-mono">{accent}</span>
              </div>
            </div>
          </div>

          {/* Hero Section */}
          <div className="card space-y-4">
            <h2 className="font-bold text-base text-brand">🦸 Hero Section</h2>
            <Input label="Hero Title" value={heroTitle} onChange={(e) => setHeroTitle(e.target.value)} placeholder="Discover Premium Products Made For You" />
            <Input label="Hero Subtitle" value={heroSubtitle} onChange={(e) => setHeroSubtitle(e.target.value)} placeholder="Fast delivery across Pakistan…" />
            <Input label="CTA Button Text" value={heroCtaText} onChange={(e) => setHeroCtaText(e.target.value)} placeholder="Shop Now" />
          </div>

          {/* Social Links */}
          <div className="card space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="font-bold text-base text-brand">🌐 Social Links</h2>
              <Button onClick={addSocial} variant="secondary" size="sm">+ Add Platform</Button>
            </div>

            {socialLinks.length === 0 && (
              <p className="text-sm text-muted">No social links yet. Add your profiles above.</p>
            )}

            {socialLinks.map((s, i) => (
              <div key={i} className="flex items-center gap-2">
                <span className="text-xl w-8 text-center">
                  {PLATFORMS.find((p) => p.value === s.platform)?.icon ?? "🌐"}
                </span>
                <select
                  value={s.platform}
                  onChange={(e) => updateSocial(i, "platform", e.target.value)}
                  className="select w-36 py-2 text-sm"
                >
                  {PLATFORMS.map((p) => (
                    <option key={p.value} value={p.value}>{p.label}</option>
                  ))}
                </select>
                <input
                  value={s.url}
                  onChange={(e) => updateSocial(i, "url", e.target.value)}
                  placeholder="username or full URL"
                  className="input flex-1 text-sm py-2"
                />
                <button
                  onClick={() => removeSocial(i)}
                  className="w-8 h-8 flex items-center justify-center rounded-lg text-red-400 hover:bg-red-50 transition-colors text-sm"
                >
                  ✕
                </button>
              </div>
            ))}
          </div>

          {/* Store Settings */}
          <div className="card space-y-4">
            <h2 className="font-bold text-base text-brand">⚙️ Store Settings</h2>

            <Input
              label='Free Shipping Threshold (Rs.) — "Free Delivery" shows above this amount'
              type="number"
              value={freeShipping}
              onChange={(e) => setFreeShipping(e.target.value)}
              hint="Delivery cost is baked into your product prices. Customers see FREE delivery as a bonus."
            />

            <div className="flex items-center justify-between p-4 bg-surface rounded-xl border border-border">
              <div>
                <div className="text-sm font-bold text-text">PWA Install Popup</div>
                <div className="text-xs text-muted mt-0.5">Show app install prompt with 3 gifts</div>
              </div>
              <button
                onClick={() => setPwaEnabled((v) => !v)}
                className={cn("toggle", pwaEnabled && "on")}
                aria-label="Toggle PWA popup"
              >
                <div className="toggle-knob" />
              </button>
            </div>
          </div>
        </div>

        {/* Right — live preview */}
        <div className="sticky top-8 space-y-4">
          <div className="card p-0 overflow-hidden">
            <div className="px-4 py-3 border-b border-border">
              <h2 className="font-bold text-sm text-brand">👁️ Live Preview</h2>
            </div>

            {/* Mini store preview */}
            <div>
              {/* Header preview */}
              <div
                className="flex items-center justify-between px-4 py-3"
                style={{ background: primary }}
              >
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
                      className="w-6 h-6 rounded-md flex items-center justify-center text-white text-xs font-bold"
                      style={{ background: accent }}
                    >
                      {name.charAt(0)}
                    </div>
                  )}
                  <span className="font-display font-bold text-white text-sm">{name || "Store"}</span>
                </div>
                <div className="flex gap-1.5">
                  {["Home", "Shop"].map((l) => (
                    <span key={l} className="text-[10px] text-white/50">{l}</span>
                  ))}
                </div>
              </div>

              {/* Hero preview */}
              <div
                className="px-4 py-6 text-center"
                style={{ background: `linear-gradient(135deg, ${primary}, ${primary}dd)` }}
              >
                <div className="font-display font-bold text-white text-sm mb-2 line-clamp-2">
                  {heroTitle || "Discover Premium Products"}
                </div>
                <button
                  className="text-white text-xs px-4 py-1.5 rounded-lg font-bold"
                  style={{ background: accent }}
                >
                  {heroCtaText || "Shop Now"}
                </button>
              </div>

              {/* Product card preview */}
              <div className="p-4 bg-surface">
                <div className="grid grid-cols-2 gap-2">
                  {[1, 2].map((n) => (
                    <div key={n} className="bg-white rounded-xl border border-border overflow-hidden">
                      <div className="h-16 bg-slate-100 flex items-center justify-center text-2xl">
                        {n === 1 ? "👟" : "🎧"}
                      </div>
                      <div className="p-2">
                        <div className="text-[10px] font-semibold mb-1 truncate">Product Name</div>
                        <div
                          className="text-[11px] font-extrabold"
                          style={{ color: primary }}
                        >
                          Rs. 7,800
                        </div>
                        <div
                          className="mt-1.5 rounded-md py-1 text-center text-[10px] font-bold text-white"
                          style={{ background: accent }}
                        >
                          Add to Cart
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {/* Footer preview */}
              <div
                className="px-4 py-3 flex items-center justify-between"
                style={{ background: primary }}
              >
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

          <div className="bg-amber-50 border border-amber-200 rounded-xl p-3 text-xs text-amber-700">
            💡 Changes apply to the live store immediately after saving.
          </div>
        </div>
      </div>
    </div>
  );
}
