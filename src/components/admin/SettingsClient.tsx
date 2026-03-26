"use client";

import { useState } from "react";
import Image from "next/image";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import type { BrandSettings } from "@/lib/db/schema";
import { cn } from "@/lib/utils";

const FONT_OPTIONS = [
  { value: "jakarta", label: "Plus Jakarta Sans", sample: "Aa · Hello World", style: "var(--font-jakarta), system-ui" },
  { value: "syne", label: "Syne", sample: "Aa · Hello World", style: "var(--font-syne), system-ui" },
  { value: "inter", label: "Inter", sample: "Aa · Hello World", style: "var(--font-inter), system-ui" },
  { value: "roboto", label: "Roboto", sample: "Aa · Hello World", style: "var(--font-roboto), system-ui" },
  { value: "poppins", label: "Poppins", sample: "Aa · Hello World", style: "var(--font-poppins), system-ui" },
  { value: "outfit", label: "Outfit", sample: "Aa · Hello World", style: "var(--font-outfit), system-ui" },
];

const THEME_OPTIONS = [
  { value: "light", label: "Light", desc: "Clean & Bright", icon: "☀️", bgPreview: "#ffffff", textPreview: "#020617", surfacePreview: "#f1f5f9" },
  { value: "dark", label: "Dark", desc: "Bold & Premium", icon: "🌙", bgPreview: "#020617", textPreview: "#f1f5f9", surfacePreview: "#0f172a" },
  { value: "midnight", label: "Midnight", desc: "Deep & Rich", icon: "🌌", bgPreview: "#0a0a1a", textPreview: "#e2e8f0", surfacePreview: "#12122e" },
  { value: "warm", label: "Warm Skin", desc: "Soft & Natural", icon: "🍂", bgPreview: "#faf5f0", textPreview: "#3d2c1f", surfacePreview: "#f0e6d8" },
  { value: "ocean", label: "Ocean", desc: "Cool & Calm", icon: "🌊", bgPreview: "#0c1926", textPreview: "#c8ddf0", surfacePreview: "#132740" },
  { value: "forest", label: "Forest", desc: "Earthy & Green", icon: "🌿", bgPreview: "#0f1a12", textPreview: "#d4e8d0", surfacePreview: "#1a2e1e" },
];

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
  const [fontFamily, setFontFamily] = useState(initialSettings.fontFamily || "jakarta");
  const [heroTitle, setHeroTitle] = useState(initialSettings.heroTitle ?? "");
  const [heroSubtitle, setHeroSubtitle] = useState(initialSettings.heroSubtitle ?? "");
  const [heroCtaText, setHeroCtaText] = useState(initialSettings.heroCtaText ?? "Shop Now");
  const [heroType, setHeroType] = useState<"image" | "video">(initialSettings.heroType ?? "image");
  const [heroMediaPreview, setHeroMediaPreview] = useState(initialSettings.heroMediaUrl ?? "");
  const [heroMediaFile, setHeroMediaFile] = useState<File | null>(null);
  const [uploadingHeroMedia, setUploadingHeroMedia] = useState(false);
  const [freeShipping, setFreeShipping] = useState(String(initialSettings.freeShippingThreshold));
  const [pwaEnabled, setPwaEnabled] = useState(initialSettings.pwaEnabled);
  const [socialLinks, setSocialLinks] = useState<SocialLink[]>(
    (initialSettings.socialLinks as SocialLink[]) ?? []
  );
  const [whatsappNumber, setWhatsappNumber] = useState(initialSettings.whatsappNumber ?? "");
  const [trustAvatars, setTrustAvatars] = useState<Array<{ url: string; publicId: string }>>(
    (initialSettings.trustAvatars as any[]) ?? []
  );
  const [heroTestimonialText, setHeroTestimonialText] = useState((initialSettings.heroTestimonial as any)?.text ?? "");
  const [heroTestimonialAuthor, setHeroTestimonialAuthor] = useState((initialSettings.heroTestimonial as any)?.author ?? "");
  
  const [marketingModules, setMarketingModules] = useState<any[]>(
    (initialSettings.marketingModules as any[]) ?? []
  );
  const [paymentCredentials, setPaymentCredentials] = useState<any[]>(
    (initialSettings.paymentCredentials as any[]) ?? []
  );
  const [theme, setTheme] = useState(initialSettings.theme ?? 'light');
  const [reviewModeration, setReviewModeration] = useState(initialSettings.reviewModerationEnabled !== false);
  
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

  async function uploadHeroMedia(file: File) {
    setUploadingHeroMedia(true);
    try {
      const fd = new FormData();
      fd.append("file", file);
      fd.append("type", file.type.startsWith("video") ? "video" : "brand");
      const res = await fetch("/api/upload", { method: "POST", body: fd });
      const data = await res.json();
      if (data.url) {
        setHeroMediaPreview(data.url);
        return { url: data.url, publicId: data.publicId };
      }
    } finally {
      setUploadingHeroMedia(false);
    }
    return null;
  }

  async function save() {
    setSaving(true);
    try {
      let logoUrl = initialSettings.logoUrl;
      let logoPublicId = initialSettings.logoPublicId;
      let heroMediaUrl = initialSettings.heroMediaUrl;
      let heroMediaPublicId = initialSettings.heroMediaPublicId;

      if (logoFile) {
        const uploaded = await uploadLogo(logoFile);
        if (uploaded) { logoUrl = uploaded.url; logoPublicId = uploaded.publicId; }
      }

      if (heroMediaFile) {
        const uploaded = await uploadHeroMedia(heroMediaFile);
        if (uploaded) { heroMediaUrl = uploaded.url; heroMediaPublicId = uploaded.publicId; }
      }

      await fetch("/api/settings", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name,
          primaryColor: primary,
          accentColor: accent,
          fontFamily,
          heroType,
          heroTitle,
          heroSubtitle,
          heroCtaText,
          freeShippingThreshold: Number(freeShipping),
          pwaEnabled,
          whatsappNumber,
          trustAvatars,
          heroTestimonial: { text: heroTestimonialText, author: heroTestimonialAuthor, rating: 5 },
          marketingModules,
          paymentCredentials,
          theme,
          reviewModerationEnabled: reviewModeration,
          ...(logoUrl ? { logoUrl, logoPublicId } : {}),
          ...(heroMediaUrl ? { heroMediaUrl, heroMediaPublicId } : {}),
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

            <div>
              <label className="label">Font Family</label>
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 mt-1">
                {FONT_OPTIONS.map((f) => (
                  <button
                    key={f.value}
                    type="button"
                    onClick={() => setFontFamily(f.value)}
                    className={cn(
                      "relative p-4 rounded-2xl border-2 transition-all text-left",
                      fontFamily === f.value
                        ? "border-accent bg-accent/5 shadow-lg shadow-accent/10 scale-[1.02]"
                        : "border-border bg-white hover:border-accent/30"
                    )}
                  >
                    <div
                      className="text-2xl font-bold text-brand mb-1 leading-tight"
                      style={{ fontFamily: f.style }}
                    >
                      {f.sample}
                    </div>
                    <div className="text-[10px] text-muted font-medium uppercase tracking-widest">
                      {f.label}
                    </div>
                    {fontFamily === f.value && (
                      <div className="absolute top-2 right-2 w-5 h-5 rounded-full bg-accent text-white flex items-center justify-center text-[10px] font-bold">✓</div>
                    )}
                  </button>
                ))}
              </div>
              <p className="text-xs text-muted mt-2">This font will be used as the primary text font across the website.</p>
            </div>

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

          {/* Social & Contact */}
          <div className="card space-y-4">
            <h2 className="font-bold text-base text-brand">💬 Social & Contact</h2>
            <Input 
              label="WhatsApp Number (for floating button)" 
              value={whatsappNumber} 
              onChange={(e) => setWhatsappNumber(e.target.value)} 
              placeholder="e.g. 923123456789" 
              hint="Include country code without + (e.g. 92 for Pakistan)"
            />

            <div className="flex items-center justify-between">
              <h3 className="font-bold text-sm text-brand">🌐 Social Links</h3>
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

          {/* Theme Mode */}
          <div className="card space-y-4">
            <h2 className="font-bold text-base text-brand">🌗 Website Theme</h2>
            <p className="text-xs text-muted -mt-2">Choose the background mode for your storefront. This affects all pages.</p>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-4">
              {THEME_OPTIONS.map((t) => (
                <button
                  key={t.value}
                  onClick={() => setTheme(t.value)}
                  className={cn(
                    "relative p-4 rounded-2xl border-2 transition-all text-left",
                    theme === t.value
                      ? "border-accent shadow-lg shadow-accent/10 scale-[1.02]"
                      : "border-border hover:border-accent/30"
                  )}
                  style={{ backgroundColor: t.bgPreview }}
                >
                  <div className="flex items-center gap-2 mb-3">
                    <div
                      className="w-7 h-7 rounded-lg flex items-center justify-center text-base"
                      style={{ backgroundColor: t.surfacePreview }}
                    >
                      {t.icon}
                    </div>
                    <div>
                      <div className="font-black text-sm" style={{ color: t.textPreview }}>{t.label}</div>
                      <div className="text-[10px] font-medium" style={{ color: t.textPreview, opacity: 0.6 }}>{t.desc}</div>
                    </div>
                  </div>
                  <div className="flex gap-1">
                    <div className="h-2 w-6 rounded-full" style={{ backgroundColor: t.surfacePreview }} />
                    <div className="h-2 w-6 rounded-full" style={{ backgroundColor: t.textPreview, opacity: 0.3 }} />
                    <div className="h-2 w-6 rounded-full" style={{ backgroundColor: t.textPreview, opacity: 0.15 }} />
                  </div>
                  {theme === t.value && (
                    <div className="absolute top-2 right-2 w-5 h-5 rounded-full bg-accent text-white flex items-center justify-center text-[10px] font-bold">✓</div>
                  )}
                </button>
              ))}
            </div>
          </div>

          {/* Hero Section */}
          <div className="card space-y-4">
            <h2 className="font-bold text-base text-brand">🦸 Hero Section</h2>

            {/* Hero Media Type Toggle */}
            <div>
              <label className="label">Hero Background Type</label>
              <div className="flex items-center gap-2 mt-1">
                <button
                  onClick={() => setHeroType("image")}
                  className={cn("flex-1 px-4 py-2.5 rounded-xl text-sm font-bold transition-all", heroType === "image" ? "bg-accent text-white shadow-md" : "bg-surface text-muted border border-border")}
                >
                  🖼️ Image
                </button>
                <button
                  onClick={() => setHeroType("video")}
                  className={cn("flex-1 px-4 py-2.5 rounded-xl text-sm font-bold transition-all", heroType === "video" ? "bg-accent text-white shadow-md" : "bg-surface text-muted border border-border")}
                >
                  🎬 Video
                </button>
              </div>
            </div>

            {/* Hero Media Upload */}
            <div>
              <label className="label">Hero {heroType === "video" ? "Video" : "Image"}</label>
              <div className="flex items-center gap-4">
                {(heroMediaPreview || heroMediaFile) && (
                  <div className="w-40 h-24 rounded-xl border border-border overflow-hidden bg-surface flex items-center justify-center">
                    {heroType === "video" ? (
                      <video
                        src={heroMediaFile ? URL.createObjectURL(heroMediaFile) : heroMediaPreview}
                        className="w-full h-full object-cover"
                        muted
                        autoPlay
                        loop
                        playsInline
                      />
                    ) : (
                      <Image
                        src={heroMediaFile ? URL.createObjectURL(heroMediaFile) : heroMediaPreview}
                        alt="Hero Media"
                        width={160}
                        height={96}
                        className="object-cover w-full h-full"
                      />
                    )}
                  </div>
                )}
                <label className="btn-secondary text-sm px-4 py-2 cursor-pointer">
                  {uploadingHeroMedia ? "Uploading…" : `Upload ${heroType === "video" ? "Video" : "Image"}`}
                  <input
                    type="file"
                    accept={heroType === "video" ? "video/*" : "image/*"}
                    className="hidden"
                    onChange={(e) => {
                      const f = e.target.files?.[0];
                      if (f) {
                        setHeroMediaFile(f);
                        setHeroMediaPreview(URL.createObjectURL(f));
                      }
                    }}
                  />
                </label>
              </div>
              <p className="text-xs text-muted mt-1">{heroType === "video" ? "MP4 recommended. Will auto-play muted in hero background." : "JPG/PNG/WebP. Will display as hero background."}</p>
            </div>

            <Input label="Hero Title" value={heroTitle} onChange={(e) => setHeroTitle(e.target.value)} placeholder="Discover Premium Products Made For You" />
            <Input label="Hero Subtitle" value={heroSubtitle} onChange={(e) => setHeroSubtitle(e.target.value)} placeholder="Fast delivery across Pakistan…" />
            <Input label="CTA Button Text" value={heroCtaText} onChange={(e) => setHeroCtaText(e.target.value)} placeholder="Shop Now" />
            
            <div className="grid md:grid-cols-2 gap-4">
              <Input 
                label="Hero Testimonial Text" 
                value={heroTestimonialText} 
                onChange={(e) => setHeroTestimonialText(e.target.value)} 
                placeholder="Absolutely amazing quality!..." 
              />
              <Input 
                label="Hero Testimonial Author" 
                value={heroTestimonialAuthor} 
                onChange={(e) => setHeroTestimonialAuthor(e.target.value)} 
                placeholder="Fatima, Karachi" 
              />
            </div>

            <div>
              <label className="label">Trust Avatars (multiple)</label>
              <div className="flex flex-wrap gap-3 mb-3">
                {trustAvatars.map((av, idx) => (
                  <div key={idx} className="relative w-12 h-12 rounded-full border border-border overflow-hidden bg-surface group">
                    <Image src={av.url} alt="Trust Avatar" fill className="object-cover" />
                    <button 
                      onClick={() => setTrustAvatars((prev) => prev.filter((_, i) => i !== idx))}
                      className="absolute inset-0 bg-black/40 text-white opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center text-[10px]"
                    >
                      Delete
                    </button>
                  </div>
                ))}
                <label className="w-12 h-12 rounded-full border-2 border-dashed border-border flex items-center justify-center cursor-pointer hover:border-accent hover:text-accent transition-colors">
                  <span className="text-lg">+</span>
                  <input 
                    type="file" 
                    accept="image/*" 
                    className="hidden" 
                    onChange={async (e) => {
                      const f = e.target.files?.[0];
                      if (f) {
                        const uploaded = await uploadLogo(f);
                        if (uploaded) setTrustAvatars((prev) => [...prev, uploaded]);
                      }
                    }}
                  />
                </label>
              </div>
              <p className="text-xs text-muted">Uploaded images appear in the "Trusted by thousands" hero section.</p>
            </div>
          </div>

          {/* Marketing Modules */}
          <div className="card space-y-4 shadow-sm border-accent/20">
            <div className="flex items-center justify-between">
              <div>
                <h2 className="font-bold text-base text-brand">🚀 Marketing Modules</h2>
                <p className="text-xs text-muted">Create high-conversion blocks for memberships or special offers.</p>
              </div>
              <Button 
                onClick={() => setMarketingModules(prev => [...prev, {
                  id: Math.random().toString(36).substr(2, 9),
                  type: "membership",
                  title: "Join the Family",
                  subtitle: "Exclusive perks for our top supporters.",
                  ctaText: "Join Now",
                  ctaUrl: "/membership",
                  isPremium: true,
                  benefits: [{ icon: "🚚", title: "Free Shipping", desc: "No minimum order." }]
                }])} 
                variant="secondary" 
                size="sm"
              >
                + Add Module
              </Button>
            </div>

            {marketingModules.length === 0 && (
              <div className="p-10 border-2 border-dashed border-border rounded-2xl text-center bg-surface/50">
                <p className="text-sm text-muted">No marketing modules active. Start by adding one!</p>
              </div>
            )}

            <div className="space-y-6">
              {marketingModules.map((m, i) => (
                <div key={m.id} className="p-6 bg-white rounded-2xl border border-border relative group/module shadow-sm hover:border-accent/30 transition-all">
                  <button 
                    onClick={() => setMarketingModules(prev => prev.filter((_, idx) => idx !== i))}
                    className="absolute top-4 right-4 text-red-500 bg-red-50 px-2 py-1 rounded text-[10px] font-black hover:bg-red-500 hover:text-white transition-all uppercase tracking-wider"
                  >
                    Remove
                  </button>

                  <div className="grid md:grid-cols-2 gap-4 mb-4">
                    <div>
                      <label className="label text-[10px] uppercase tracking-widest opacity-70">Template Type</label>
                      <select 
                        className="select mt-1"
                        value={m.type}
                        onChange={(e) => setMarketingModules(prev => prev.map((item, idx) => idx === i ? { ...item, type: e.target.value } : item))}
                      >
                        <option value="membership">💎 Membership (Premium)</option>
                        <option value="discount">🏷️ Discount/Offer</option>
                        <option value="early_access">⚡ Early Access</option>
                        <option value="custom">🛠️ Custom</option>
                      </select>
                    </div>
                    <div>
                      <label className="label text-[10px] uppercase tracking-widest opacity-70">Theme Style</label>
                      <div className="flex items-center gap-2 mt-1">
                        <button 
                          onClick={() => setMarketingModules(prev => prev.map((item, idx) => idx === i ? { ...item, isPremium: true } : item))}
                          className={cn("flex-1 px-3 py-2 rounded-lg text-xs font-bold transition-all", m.isPremium ? "bg-brand text-white shadow-md" : "bg-surface text-muted border border-border")}
                        >
                          Obsidian
                        </button>
                        <button 
                          onClick={() => setMarketingModules(prev => prev.map((item, idx) => idx === i ? { ...item, isPremium: false } : item))}
                          className={cn("flex-1 px-3 py-2 rounded-lg text-xs font-bold transition-all", !m.isPremium ? "bg-accent/10 text-accent border border-accent/20" : "bg-surface text-muted border border-border")}
                        >
                          Clean
                        </button>
                      </div>
                    </div>
                  </div>

                  <div className="grid gap-4">
                    <Input label="Main Headline" value={m.title} onChange={(e) => setMarketingModules(prev => prev.map((item, idx) => idx === i ? { ...item, title: e.target.value } : item))} />
                    <Input label="Sub-headline" value={m.subtitle} onChange={(e) => setMarketingModules(prev => prev.map((item, idx) => idx === i ? { ...item, subtitle: e.target.value } : item))} />
                    <div className="grid grid-cols-2 gap-4">
                      <Input label="Button Text" value={m.ctaText} onChange={(e) => setMarketingModules(prev => prev.map((item, idx) => idx === i ? { ...item, ctaText: e.target.value } : item))} />
                      <Input label="Target URL" value={m.ctaUrl} onChange={(e) => setMarketingModules(prev => prev.map((item, idx) => idx === i ? { ...item, ctaUrl: e.target.value } : item))} />
                    </div>
                  </div>

                  <div className="mt-6 border-t border-border pt-4 bg-surface/30 -mx-6 px-6 -mb-6 rounded-b-2xl">
                    <div className="flex items-center justify-between mb-3">
                      <h4 className="text-[10px] font-black text-brand uppercase tracking-[0.2em]">Module Benefits</h4>
                      <button 
                        onClick={() => setMarketingModules(prev => prev.map((item, idx) => idx === i ? { ...item, benefits: [...(item.benefits || []), { icon: "✨", title: "New Point", desc: "Short description" }] } : item))}
                        className="text-[10px] text-accent hover:underline font-black uppercase tracking-widest"
                      >
                        + Add Point
                      </button>
                    </div>
                    <div className="grid sm:grid-cols-2 gap-3 pb-6">
                      {(m.benefits || []).map((b: any, bIdx: number) => (
                        <div key={bIdx} className="flex gap-2 items-start bg-white p-3 rounded-xl border border-border shadow-sm">
                          <input 
                            className="w-8 text-center text-lg bg-transparent border-none focus:ring-0 p-0" 
                            value={b.icon} 
                            onChange={(e) => setMarketingModules(prev => prev.map((item, idx) => idx === i ? { ...item, benefits: item.benefits.map((benefit: any, j: number) => j === bIdx ? { ...benefit, icon: e.target.value } : benefit) } : item))}
                          />
                          <div className="flex-1">
                            <input 
                              className="w-full text-xs font-bold mb-0.5 border-none bg-transparent focus:ring-0 p-0" 
                              value={b.title} 
                              onChange={(e) => setMarketingModules(prev => prev.map((item, idx) => idx === i ? { ...item, benefits: item.benefits.map((benefit: any, j: number) => j === bIdx ? { ...benefit, title: e.target.value } : benefit) } : item))}
                            />
                            <input 
                              className="w-full text-[10px] text-muted border-none bg-transparent focus:ring-0 p-0" 
                              value={b.desc} 
                              onChange={(e) => setMarketingModules(prev => prev.map((item, idx) => idx === i ? { ...item, benefits: item.benefits.map((benefit: any, j: number) => j === bIdx ? { ...benefit, desc: e.target.value } : benefit) } : item))}
                            />
                          </div>
                          <button 
                            onClick={() => setMarketingModules(prev => prev.map((item, idx) => idx === i ? { ...item, benefits: item.benefits.filter((_: any, j: number) => j !== bIdx) } : item))}
                            className="text-red-300 hover:text-red-500 p-1"
                          >
                            ✕
                          </button>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Payment Credentials */}
          <div className="card space-y-4 border-accent/20">
            <div className="flex items-center justify-between">
              <div>
                <h2 className="font-bold text-base text-brand">💰 Payment Credentials</h2>
                <p className="text-xs text-muted">Manage JazzCash, EasyPaisa, and Bank details for manual memberships.</p>
              </div>
              <Button 
                onClick={() => setPaymentCredentials(prev => [...prev, { platform: "JazzCash", accountNumber: "", accountName: "" }])} 
                variant="secondary" 
                size="sm"
              >
                + Add Method
              </Button>
            </div>

            {paymentCredentials.length === 0 && (
              <div className="p-8 border-2 border-dashed border-border rounded-2xl text-center bg-surface/50">
                <p className="text-sm text-muted">No payment methods added. Add one to enable manual membership requests.</p>
              </div>
            )}

            <div className="space-y-4">
              {paymentCredentials.map((pc, i) => (
                <div key={i} className="p-5 bg-white rounded-2xl border border-border flex flex-col gap-4 relative group">
                  <button 
                    onClick={() => setPaymentCredentials(prev => prev.filter((_, idx) => idx !== i))}
                    className="absolute top-4 right-4 text-red-500 hover:text-red-700"
                  >
                    ✕
                  </button>
                  <div className="grid md:grid-cols-3 gap-4">
                    <div>
                      <label className="label text-[10px] uppercase tracking-widest opacity-70">Platform</label>
                      <select 
                        className="select mt-1"
                        value={pc.platform}
                        onChange={(e) => setPaymentCredentials(prev => prev.map((item, idx) => idx === i ? { ...item, platform: e.target.value } : item))}
                      >
                        <option value="JazzCash">JazzCash</option>
                        <option value="EasyPaisa">EasyPaisa</option>
                        <option value="SadaPay">SadaPay</option>
                        <option value="NayaPay">NayaPay</option>
                        <option value="Bank Transfer">Bank Transfer</option>
                      </select>
                    </div>
                    <div>
                      <label className="label text-[10px] uppercase tracking-widest opacity-70">Account Number</label>
                      <input 
                        className="input mt-1"
                        value={pc.accountNumber}
                        onChange={(e) => setPaymentCredentials(prev => prev.map((item, idx) => idx === i ? { ...item, accountNumber: e.target.value } : item))}
                        placeholder="03xx-xxxxxxx"
                      />
                    </div>
                    <div>
                      <label className="label text-[10px] uppercase tracking-widest opacity-70">Account Name</label>
                      <input 
                        className="input mt-1"
                        value={pc.accountName}
                        onChange={(e) => setPaymentCredentials(prev => prev.map((item, idx) => idx === i ? { ...item, accountName: e.target.value } : item))}
                        placeholder="Name on account"
                      />
                    </div>
                  </div>
                </div>
              ))}
            </div>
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

            <div className="flex items-center justify-between p-4 bg-surface rounded-xl border border-border">
              <div>
                <div className="text-sm font-bold text-text">⭐ Review Moderation</div>
                <div className="text-xs text-muted mt-0.5">When ON, reviews need admin approval before going public. When OFF, reviews appear instantly.</div>
              </div>
              <button
                onClick={() => setReviewModeration((v) => !v)}
                className={cn("toggle", reviewModeration && "on")}
                aria-label="Toggle Review Moderation"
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
              <h2 className="font-bold text-sm text-brand">✨ Live Preview</h2>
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

          <div className="card space-y-3 bg-surface border-border">
            <h3 className="font-bold text-sm text-brand">📋 Updates Overview</h3>
            <ul className="text-xs text-muted space-y-1.5 list-disc pl-4">
              <li><strong>Brand Identity:</strong> Store Name, Font Family, and Logo are mapped to every global section.</li>
              <li><strong>Theme Colors:</strong> Calculates ideal text color contrast. Re-styles backgrounds, buttons, headers, footers automatically.</li>
              <li><strong>Hero Section:</strong> Affects the large storefront welcome banner.</li>
              <li><strong>Store Settings:</strong> Social icons map to footers and 'Free shipping' threshold changes checkout banners and rewards.</li>
            </ul>
            <div className="mt-2 text-xs font-semibold text-brand bg-white p-2 rounded-md border border-border">
              💡 Changes apply to the live store immediately after saving.
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
