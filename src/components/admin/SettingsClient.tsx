"use client";

import React, { useState, useEffect, useRef } from "react";
import { useRouter } from "next/navigation";
import Image from "next/image";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import type { BrandSettings } from "@/lib/db/schema";
import { cn } from "@/lib/utils";
import { LogoCropModal } from "@/components/admin/LogoCropModal";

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
  { value: "dark", label: "Dark", desc: "Sleek & Modern", icon: "🌙", bgPreview: "#020617", textPreview: "#f1f5f9", surfacePreview: "#0f172a" },
  { value: "midnight", label: "Midnight", desc: "Deep & Focused", icon: "🌌", bgPreview: "#0a0a1a", textPreview: "#e2e8f0", surfacePreview: "#12122e" },
  { value: "warm", label: "Warm Skin", desc: "Soft & Natural", icon: "🍂", bgPreview: "#faf5f0", textPreview: "#3d2c1f", surfacePreview: "#f0e6d8" },
  { value: "ocean", label: "Ocean", desc: "Calm & Cool", icon: "🌊", bgPreview: "#0c1926", textPreview: "#c8ddf0", surfacePreview: "#132740" },
  { value: "forest", label: "Forest", desc: "Earthy & Grounded", icon: "🌲", bgPreview: "#0f1a12", textPreview: "#d4e8d0", surfacePreview: "#1a2e1e" },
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
  const [whatsappGroupLink, setWhatsappGroupLink] = useState(initialSettings.whatsappGroupLink ?? "");
  const [whatsappCommunityLink, setWhatsappCommunityLink] = useState(initialSettings.whatsappCommunityLink ?? "");
  const [trustAvatars, setTrustAvatars] = useState<Array<{ url: string; publicId: string }>>(
    (initialSettings.trustAvatars as any[]) ?? []
  );
  const [heroTestimonialText, setHeroTestimonialText] = useState((initialSettings.heroTestimonial as any)?.text ?? "");
  const [heroTestimonialAuthor, setHeroTestimonialAuthor] = useState((initialSettings.heroTestimonial as any)?.author ?? "");
  const [heroProductConfig, setHeroProductConfig] = useState<{scale: number; x: number; y: number; blur?: number}>(
    (initialSettings.heroProductConfig as any) ?? { scale: 1, x: 0, y: 0, blur: 0 }
  );
  const [headerBgColor, setHeaderBgColor] = useState(initialSettings.headerBgColor ?? "#ffffff");
  const [headerTextColor, setHeaderTextColor] = useState(initialSettings.headerTextColor ?? "#020617");
  const [footerBgColor, setFooterBgColor] = useState(initialSettings.footerBgColor ?? "#ffffff");
  const [footerTextColor, setFooterTextColor] = useState(initialSettings.footerTextColor ?? "#64748b");
  const [buttonBgColor, setButtonBgColor] = useState(initialSettings.buttonBgColor ?? "#e94560");
  const [buttonTextColor, setButtonTextColor] = useState(initialSettings.buttonTextColor ?? "#ffffff");
  const [bodyBgColor, setBodyBgColor] = useState(initialSettings.bodyBgColor ?? "#ffffff");
  const [bodyTextColor, setBodyTextColor] = useState(initialSettings.bodyTextColor ?? "#020617");
  const [cardBgColor, setCardBgColor] = useState(initialSettings.cardBgColor ?? "#ffffff");
  const [cardTextColor, setCardTextColor] = useState(initialSettings.cardTextColor ?? "#020617");
  const [membershipFee, setMembershipFee] = useState(String(initialSettings.membershipFee ?? 999));

  const dragStartRef = useRef({ x: 0, y: 0, configX: 0, configY: 0 });
  const [isDraggingCanvas, setIsDraggingCanvas] = useState(false);

  const handlePointerDown = (e: React.PointerEvent) => {
    if (heroType !== "image") return;
    setIsDraggingCanvas(true);
    dragStartRef.current = {
      x: e.clientX,
      y: e.clientY,
      configX: heroProductConfig.x,
      configY: heroProductConfig.y,
    };
    (e.target as HTMLElement).setPointerCapture(e.pointerId);
  };

  const handlePointerMove = (e: React.PointerEvent) => {
    if (!isDraggingCanvas) return;
    const deltaX = e.clientX - dragStartRef.current.x;
    const deltaY = e.clientY - dragStartRef.current.y;
    let newX = dragStartRef.current.configX - (deltaX * 0.5);
    let newY = dragStartRef.current.configY - (deltaY * 0.5);
    newX = Math.max(-100, Math.min(100, newX));
    newY = Math.max(-100, Math.min(100, newY));
    setHeroProductConfig(p => ({ ...p, x: newX, y: newY }));
  };

  const handlePointerUp = (e: React.PointerEvent) => {
    setIsDraggingCanvas(false);
    (e.target as HTMLElement).releasePointerCapture(e.pointerId);
  };
  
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
  const [showLogoCrop, setShowLogoCrop] = useState(false);
  const [rawLogoFile, setRawLogoFile] = useState<File | null>(null);

  type Tab = "brand" | "design" | "homepage" | "marketing" | "store" | "danger";
  const [activeTab, setActiveTab] = useState<Tab>("brand");

  // Danger Zone Data
  const [trashData, setTrashData] = useState<any>(null);
  const [loadingTrash, setLoadingTrash] = useState(false);
  const [trashActing, setTrashActing] = useState<string | null>(null);

  useEffect(() => {
    if (activeTab === "danger" && !trashData) {
      fetchTrash();
    }
  }, [activeTab]);

  function fetchTrash() {
    setLoadingTrash(true);
    fetch("/api/admin/trash")
      .then((r) => r.json())
      .then(setTrashData)
      .finally(() => setLoadingTrash(false));
  }

  async function handleRestore(id: string, type: string) {
    if (!confirm("Are you sure you want to restore this item?")) return;
    setTrashActing(id);
    await fetch("/api/admin/trash", {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id, type }),
    });
    fetchTrash();
    setTrashActing(null);
  }

  async function handlePermanentDelete(id: string, type: string) {
    if (!confirm("WARNING: This will permanently delete the item. This action cannot be undone. Proceed?")) return;
    setTrashActing(id);
    await fetch("/api/admin/trash", {
      method: "DELETE",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id, type }),
    });
    fetchTrash();
    setTrashActing(null);
  }

  const getDaysLeft = (deletedAt: string) => {
    const d = new Date(deletedAt);
    const deadline = new Date(d.getTime() + 15 * 24 * 60 * 60 * 1000);
    const diff = deadline.getTime() - Date.now();
    return Math.max(0, Math.ceil(diff / (1000 * 60 * 60 * 24)));
  };

  const renderTrashTable = (items: any[], type: string, icon: string, title: string) => {
    if (!items || items.length === 0) return null;
    return (
      <div className="card mb-6">
        <h2 className="font-bold text-base text-brand mb-4 flex items-center gap-2">{icon} {title}</h2>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-border">
                <th className="text-left py-2 px-3 text-xs font-bold text-muted uppercase">Details</th>
                <th className="text-left py-2 px-3 text-xs font-bold text-muted uppercase">Deleted</th>
                <th className="text-left py-2 px-3 text-xs font-bold text-muted uppercase">Expires</th>
                <th className="text-right py-2 px-3 text-xs font-bold text-muted uppercase">Actions</th>
              </tr>
            </thead>
            <tbody>
              {items.map((item: any) => {
                const isActing = trashActing === item.id;
                let details = "Unknown";
                if (type === "product" || type === "category") details = item.name;
                else if (type === "order") details = `Order #${item.orderNumber} (${item.shippingAddress?.name})`;
                else if (type === "deal") details = item.title;
                else if (type === "coupon") details = `Code: ${item.code}`;

                return (
                  <tr key={item.id} className={`border-b border-border/50 ${isActing ? "opacity-50" : "hover:bg-surface/50"}`}>
                    <td className="py-2.5 px-3 font-semibold text-text">{details}</td>
                    <td className="py-2.5 px-3 text-xs text-muted">{new Date(item.deletedAt).toLocaleDateString()}</td>
                    <td className="py-2.5 px-3">
                      <span className="inline-flex text-[11px] font-bold bg-danger/10 text-danger px-2 py-0.5 rounded-full">
                        {getDaysLeft(item.deletedAt)} days
                      </span>
                    </td>
                    <td className="py-2.5 px-3 text-right space-x-2">
                       <button onClick={() => handleRestore(item.id, type)} disabled={isActing} className="px-3 py-1.5 bg-success/10 text-success font-bold text-[10px] uppercase rounded-lg hover:bg-success hover:text-white transition-colors">Restore</button>
                       <button onClick={() => handlePermanentDelete(item.id, type)} disabled={isActing} className="px-3 py-1.5 bg-danger/10 text-danger font-bold text-[10px] uppercase rounded-lg hover:bg-danger hover:text-white transition-colors">Hard Delete</button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    );
  };

  function handleThemeChange(val: string) {
    setTheme(val);
    if (val === "light") { setPrimary("#0f172a"); setAccent("#4f46e5"); }
    else if (val === "dark") { setPrimary("#ffffff"); setAccent("#3b82f6"); }
    else if (val === "midnight") { setPrimary("#e2e8f0"); setAccent("#818cf8"); }
    else if (val === "warm") { setPrimary("#431407"); setAccent("#ea580c"); }
    else if (val === "ocean") { setPrimary("#c8ddf0"); setAccent("#38bdf8"); }
    else if (val === "forest") { setPrimary("#d4e8d0"); setAccent("#4ade80"); }
  }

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
          whatsappGroupLink,
          whatsappCommunityLink,
          trustAvatars,
          heroTestimonial: { text: heroTestimonialText, author: heroTestimonialAuthor, rating: 5 },
          marketingModules,
          paymentCredentials,
          theme,
          reviewModerationEnabled: reviewModeration,
          heroProductConfig,
          headerBgColor,
          headerTextColor,
          footerBgColor,
          footerTextColor,
          buttonBgColor,
          buttonTextColor,
          bodyBgColor,
          bodyTextColor,
          cardBgColor,
          cardTextColor,
          membershipFee: Number(membershipFee),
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
    <div className="p-4 md:p-8">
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

          {/* Navigation Tabs */}
          <div className="flex gap-1 overflow-x-auto border-b border-border pb-px mb-2 scrollbar-none">
            {[
              { id: "brand", icon: "🏪", label: "Identity" },
              { id: "design", icon: "🎨", label: "Design" },
              { id: "homepage", icon: "🦸", label: "Homepage" },
              { id: "marketing", icon: "🚀", label: "Marketing" },
              { id: "store", icon: "⚙️", label: "Store Toggles" },
              { id: "danger", icon: "⚠️", label: "Danger Zone" },
            ].map(t => (
               <button
                 key={t.id}
                 onClick={() => setActiveTab(t.id as Tab)}
                 className={`flex items-center gap-2 px-4 py-2.5 rounded-t-xl text-sm font-bold transition-colors whitespace-nowrap ${
                   activeTab === t.id 
                     ? t.id === "danger" ? "bg-danger/10 text-danger border-b-2 border-danger" : "bg-brand/5 text-brand border-b-2 border-brand"
                     : "text-muted hover:bg-surface hover:text-text border-b-2 border-transparent"
                 }`}
               >
                 <span>{t.icon}</span> <span>{t.label}</span>
               </button>
            ))}
          </div>

          {/* Brand Identity */}
          {activeTab === "brand" && (
            <div className="space-y-6 animate-in fade-in zoom-in-95 duration-200">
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
                        : "border-border bg-surface hover:border-accent/30"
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
              <p className="text-xs text-muted mb-2">Upload an image and crop it to a perfect circle for your storefront.</p>
              <div className="flex items-center gap-4">
                {(logoPreview || logoFile) && (
                  <div className="w-16 h-16 rounded-full border-2 border-accent/30 overflow-hidden bg-surface flex items-center justify-center shadow-lg shadow-accent/10">
                    <Image
                      src={logoFile ? URL.createObjectURL(logoFile) : logoPreview}
                      alt="Logo"
                      width={64}
                      height={64}
                      className="object-cover w-full h-full"
                    />
                  </div>
                )}
                <div className="flex flex-col gap-1.5">
                  <label className="btn-secondary text-sm px-4 py-2 cursor-pointer inline-flex items-center gap-2">
                    {uploadingLogo ? "Uploading…" : "✂️ Upload & Crop Logo"}
                    <input
                      type="file"
                      accept="image/*"
                      className="hidden"
                      onChange={(e) => {
                        const f = e.target.files?.[0];
                        if (f) {
                          setRawLogoFile(f);
                          setShowLogoCrop(true);
                        }
                        e.target.value = "";
                      }}
                    />
                  </label>
                  <span className="text-[10px] text-muted">PNG, JPG, WebP · Cropped to circle · 400×400 output</span>
                </div>
              </div>

              {showLogoCrop && rawLogoFile && (
                <LogoCropModal
                  file={rawLogoFile}
                  onCrop={(croppedFile) => {
                    setLogoFile(croppedFile);
                    setLogoPreview(URL.createObjectURL(croppedFile));
                    setShowLogoCrop(false);
                    setRawLogoFile(null);
                  }}
                  onCancel={() => {
                    setShowLogoCrop(false);
                    setRawLogoFile(null);
                  }}
                />
              )}
            </div>
            
            <hr className="border-border my-6" />
            <h2 className="font-bold text-base text-brand">💬 Social & Contact</h2>
            <div className="grid gap-4">
              <Input 
                label="WhatsApp Number (for floating button)" 
                value={whatsappNumber} 
                onChange={(e) => setWhatsappNumber(e.target.value)} 
                placeholder="e.g. 923123456789" 
                hint="Include country code without + (e.g. 92 for Pakistan)"
              />
              <Input 
                label="WhatsApp Group Link" 
                value={whatsappGroupLink} 
                onChange={(e) => setWhatsappGroupLink(e.target.value)} 
                placeholder="https://chat.whatsapp.com/..." 
              />
              <Input 
                label="WhatsApp Community Link" 
                value={whatsappCommunityLink} 
                onChange={(e) => setWhatsappCommunityLink(e.target.value)} 
                placeholder="https://chat.whatsapp.com/..." 
              />
            </div>

            <div className="flex items-center justify-between mt-6">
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
            </div>
          )}

          {/* Theme Colors */}
          {activeTab === "design" && (
            <div className="space-y-6 animate-in fade-in zoom-in-95 duration-200">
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
                  onClick={() => handleThemeChange(t.value)}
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

          <div className="card space-y-4">
            <h2 className="font-bold text-base text-brand">🎨 Detailed Color Controls</h2>
            <p className="text-xs text-muted -mt-2">Customize exact colors for header, footer, body background, text, and buttons.</p>
            
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="text-xs font-bold text-muted uppercase tracking-wider block mb-1.5">Header Background</label>
                <div className="flex items-center gap-2">
                  <input type="color" value={headerBgColor} onChange={(e) => setHeaderBgColor(e.target.value)} className="w-8 h-8 rounded-xl border border-border cursor-pointer shrink-0" />
                  <input type="text" value={headerBgColor} onChange={(e) => setHeaderBgColor(e.target.value)} className="input text-xs font-mono" />
                </div>
              </div>
              <div>
                <label className="text-xs font-bold text-muted uppercase tracking-wider block mb-1.5">Header Text</label>
                <div className="flex items-center gap-2">
                  <input type="color" value={headerTextColor} onChange={(e) => setHeaderTextColor(e.target.value)} className="w-8 h-8 rounded-xl border border-border cursor-pointer shrink-0" />
                  <input type="text" value={headerTextColor} onChange={(e) => setHeaderTextColor(e.target.value)} className="input text-xs font-mono" />
                </div>
              </div>
              <div>
                <label className="text-xs font-bold text-muted uppercase tracking-wider block mb-1.5">Footer Background</label>
                <div className="flex items-center gap-2">
                  <input type="color" value={footerBgColor} onChange={(e) => setFooterBgColor(e.target.value)} className="w-8 h-8 rounded-xl border border-border cursor-pointer shrink-0" />
                  <input type="text" value={footerBgColor} onChange={(e) => setFooterBgColor(e.target.value)} className="input text-xs font-mono" />
                </div>
              </div>
              <div>
                <label className="text-xs font-bold text-muted uppercase tracking-wider block mb-1.5">Footer Text</label>
                <div className="flex items-center gap-2">
                  <input type="color" value={footerTextColor} onChange={(e) => setFooterTextColor(e.target.value)} className="w-8 h-8 rounded-xl border border-border cursor-pointer shrink-0" />
                  <input type="text" value={footerTextColor} onChange={(e) => setFooterTextColor(e.target.value)} className="input text-xs font-mono" />
                </div>
              </div>
              <div>
                <label className="text-xs font-bold text-muted uppercase tracking-wider block mb-1.5">Button Background</label>
                <div className="flex items-center gap-2">
                  <input type="color" value={buttonBgColor} onChange={(e) => setButtonBgColor(e.target.value)} className="w-8 h-8 rounded-xl border border-border cursor-pointer shrink-0" />
                  <input type="text" value={buttonBgColor} onChange={(e) => setButtonBgColor(e.target.value)} className="input text-xs font-mono" />
                </div>
              </div>
              <div>
                <label className="text-xs font-bold text-muted uppercase tracking-wider block mb-1.5">Button Text</label>
                <div className="flex items-center gap-2">
                  <input type="color" value={buttonTextColor} onChange={(e) => setButtonTextColor(e.target.value)} className="w-8 h-8 rounded-xl border border-border cursor-pointer shrink-0" />
                  <input type="text" value={buttonTextColor} onChange={(e) => setButtonTextColor(e.target.value)} className="input text-xs font-mono" />
                </div>
              </div>
              <div>
                <label className="text-xs font-bold text-muted uppercase tracking-wider block mb-1.5">Body Background</label>
                <div className="flex items-center gap-2">
                  <input type="color" value={bodyBgColor} onChange={(e) => setBodyBgColor(e.target.value)} className="w-8 h-8 rounded-xl border border-border shrink-0" />
                  <input type="text" value={bodyBgColor} onChange={(e) => setBodyBgColor(e.target.value)} className="input text-xs font-mono" />
                </div>
              </div>
              <div>
                <label className="text-xs font-bold text-muted uppercase tracking-wider block mb-1.5">Body Text</label>
                <div className="flex items-center gap-2">
                  <input type="color" value={bodyTextColor} onChange={(e) => setBodyTextColor(e.target.value)} className="w-8 h-8 rounded-xl border border-border shrink-0" />
                  <input type="text" value={bodyTextColor} onChange={(e) => setBodyTextColor(e.target.value)} className="input text-xs font-mono" />
                </div>
              </div>
              <div>
                <label className="text-xs font-bold text-muted uppercase tracking-wider block mb-1.5">Card Background</label>
                <div className="flex items-center gap-2">
                  <input type="color" value={cardBgColor} onChange={(e) => setCardBgColor(e.target.value)} className="w-8 h-8 rounded-xl border border-border shrink-0" />
                  <input type="text" value={cardBgColor} onChange={(e) => setCardBgColor(e.target.value)} className="input text-xs font-mono" />
                </div>
              </div>
              <div>
                <label className="text-xs font-bold text-muted uppercase tracking-wider block mb-1.5">Card Text</label>
                <div className="flex items-center gap-2">
                  <input type="color" value={cardTextColor} onChange={(e) => setCardTextColor(e.target.value)} className="w-8 h-8 rounded-xl border border-border shrink-0" />
                  <input type="text" value={cardTextColor} onChange={(e) => setCardTextColor(e.target.value)} className="input text-xs font-mono" />
                </div>
              </div>
              <p className="sm:col-span-2 text-[11px] text-muted -mt-2">If left as-is, card text automatically adapts for readability against your card background.</p>
            </div>
          </div>

            </div>
          )}

          {/* Hero Section */}
          {activeTab === "homepage" && (
            <div className="space-y-6 animate-in fade-in zoom-in-95 duration-200">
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
              <label className="label">
                {heroType === "video" ? "Hero Background Video" : "Hero Background Image"}
              </label>
              
              <div className="flex flex-col gap-4 mt-2">
                {(heroMediaPreview || heroMediaFile) ? (
                  <div className="flex flex-col gap-3">
                    {/* Media Preview / Canvas */}
                    {heroType === "video" ? (
                      <div className="w-full h-48 sm:h-64 rounded-xl border border-border overflow-hidden bg-black flex items-center justify-center">
                        <video 
                          src={heroMediaFile ? URL.createObjectURL(heroMediaFile) : heroMediaPreview} 
                          className="w-full h-full object-cover" 
                          style={{ 
                            objectPosition: `calc(50% + ${(heroProductConfig?.x || 0) / 2}%) calc(50% + ${(heroProductConfig?.y || 0) / 2}%)`,
                            transform: `scale(${heroProductConfig.scale})`,
                            filter: `blur(${heroProductConfig.blur || 0}px)` 
                          }}
                          muted autoPlay loop playsInline 
                        />
                      </div>
                    ) : (
                      // Interactive Canvas for Image
                      <div 
                        className="relative w-full h-64 sm:h-80 rounded-xl border border-border bg-[#09090b] overflow-hidden group shadow-inner touch-none cursor-grab active:cursor-grabbing"
                        onPointerDown={handlePointerDown}
                        onPointerMove={handlePointerMove}
                        onPointerUp={handlePointerUp}
                        onPointerLeave={handlePointerUp}
                      >
                        <div className="absolute inset-0 flex flex-col items-center justify-center opacity-0 group-hover:opacity-100 bg-black/40 z-10 transition-opacity pointer-events-none text-white/80 text-xs font-bold">
                           Drag to pan image
                        </div>
                        <div className="absolute inset-0 pointer-events-none">
                          <Image
                            src={heroMediaFile ? URL.createObjectURL(heroMediaFile) : heroMediaPreview}
                            alt="Hero Media"
                            fill
                            className="object-cover opacity-80"
                            style={{
                              objectPosition: `calc(50% + ${(heroProductConfig?.x || 0) / 2}%) calc(50% + ${(heroProductConfig?.y || 0) / 2}%)`,
                              transform: `scale(${heroProductConfig.scale})`,
                              filter: `blur(${heroProductConfig.blur || 0}px)`,
                              transition: isDraggingCanvas ? "none" : "transform 0.1s, object-position 0.1s"
                            }}
                          />
                        </div>
                      </div>
                    )}
                    
                    {/* Controls */}
                    <div className="flex flex-col gap-3 p-4 bg-surface rounded-xl border border-border shadow-sm">
                      <div className="grid gap-4 pb-2 border-b border-border/50 grid-cols-2 sm:grid-cols-4">
                        <div className="flex flex-col gap-1.5">
                           <label className="text-xs text-muted font-bold">Scale ({heroProductConfig.scale}x)</label>
                           <input type="range" min="0.5" max="3" step="0.1" value={heroProductConfig.scale} onChange={(e)=>setHeroProductConfig(p=>({...p, scale: parseFloat(e.target.value)}))} className="w-full accent-accent" />
                        </div>
                        <div className="flex flex-col gap-1.5">
                           <label className="text-xs text-muted font-bold">Pan X ({heroProductConfig.x}%)</label>
                           <input type="range" min="-100" max="100" value={heroProductConfig.x} onChange={(e)=>setHeroProductConfig(p=>({...p, x: parseFloat(e.target.value)}))} className="w-full accent-accent" />
                        </div>
                        <div className="flex flex-col gap-1.5">
                           <label className="text-xs text-muted font-bold">Pan Y ({heroProductConfig.y}%)</label>
                           <input type="range" min="-100" max="100" value={heroProductConfig.y} onChange={(e)=>setHeroProductConfig(p=>({...p, y: parseFloat(e.target.value)}))} className="w-full accent-accent" />
                        </div>
                        <div className="flex flex-col gap-1.5">
                           <label className="text-xs text-muted font-bold">Blur ({heroProductConfig.blur || 0}px)</label>
                           <input type="range" min="0" max="20" step="0.5" value={heroProductConfig.blur || 0} onChange={(e)=>setHeroProductConfig(p=>({...p, blur: parseFloat(e.target.value)}))} className="w-full accent-accent" />
                        </div>
                      </div>
                      
                      <div className="flex gap-2">
                        <label className="btn-secondary text-sm px-4 py-2.5 cursor-pointer flex-1 text-center font-bold relative overflow-hidden group">
                          Choose new file
                          <input type="file" accept={heroType === "video" ? "video/*" : "image/*"} className="hidden" onChange={(e)=>{const f=e.target.files?.[0]; if(f){setHeroMediaFile(f); setHeroMediaPreview(URL.createObjectURL(f));}}} />
                        </label>
                        <button type="button" onClick={() => { setHeroMediaPreview(""); setHeroMediaFile(null); setHeroProductConfig({scale: 1, x: 0, y: 0}); }} className="px-5 py-2.5 bg-red-500/10 text-red-500 hover:bg-red-500/20 font-bold rounded-xl text-sm transition-colors border border-red-500/20">
                          Delete
                        </button>
                      </div>
                    </div>
                  </div>
                ) : (
                  <label className="w-full h-32 rounded-xl border-2 border-dashed border-border flex flex-col items-center justify-center cursor-pointer hover:border-accent hover:bg-accent/5 transition-colors bg-surface group">
                    <span className="text-2xl mb-2 group-hover:scale-110 transition-transform">📸</span>
                    <span className="text-sm font-bold text-muted group-hover:text-text">{uploadingHeroMedia ? "Uploading…" : `Upload ${heroType === "video" ? "Video" : "Product Image"}`}</span>
                    <input type="file" accept={heroType === "video" ? "video/*" : "image/*"} className="hidden" onChange={(e)=>{const f=e.target.files?.[0]; if(f) { setHeroMediaFile(f); setHeroMediaPreview(URL.createObjectURL(f)); }}} />
                  </label>
                )}
              </div>
              <p className="text-xs text-muted mt-2 font-medium">{heroType === "video" ? "MP4 recommended for background loop." : "High quality image recommended. Drag the canvas above to position it."}</p>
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

            </div>
          )}

          {/* Marketing Modules */}
          {activeTab === "marketing" && (
            <div className="card space-y-4 shadow-sm border-accent/20 animate-in fade-in zoom-in-95 duration-200">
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
                <div key={m.id} className="p-6 bg-surface rounded-2xl border border-border relative group/module shadow-sm hover:border-accent/30 transition-all">
                  <div className="absolute top-4 right-4 flex items-center gap-2">
                    <button 
                      onClick={() => setMarketingModules(prev => prev.map((item, idx) => idx === i ? { ...item, isHidden: !item.isHidden } : item))}
                      className={cn(
                        "px-2 py-1 rounded text-[10px] font-black transition-all uppercase tracking-wider",
                        m.isHidden ? "bg-amber-100 text-amber-700 hover:bg-amber-200" : "bg-blue-50 text-blue-600 hover:bg-blue-500 hover:text-white"
                      )}
                      title={m.isHidden ? "Show module" : "Hide module from homepage"}
                    >
                      {m.isHidden ? "🙈 Hidden" : "👁️ Visible"}
                    </button>
                    <div className="flex bg-surface border border-border rounded-lg overflow-hidden">
                      <button 
                        disabled={i === 0}
                        onClick={() => {
                          const next = [...marketingModules];
                          [next[i - 1], next[i]] = [next[i], next[i - 1]];
                          setMarketingModules(next);
                        }}
                        className="p-1 px-2 text-xs hover:bg-surface/80 disabled:opacity-30 border-r border-border thick"
                      >
                        ↑
                      </button>
                      <button 
                        disabled={i === marketingModules.length - 1}
                        onClick={() => {
                          const next = [...marketingModules];
                          [next[i + 1], next[i]] = [next[i], next[i + 1]];
                          setMarketingModules(next);
                        }}
                        className="p-1 px-2 text-xs hover:bg-surface/80 disabled:opacity-30"
                      >
                        ↓
                      </button>
                    </div>
                    <button 
                      onClick={() => setMarketingModules(prev => prev.filter((_, idx) => idx !== i))}
                      className="text-red-500 bg-red-50 px-2 py-1 rounded text-[10px] font-black hover:bg-red-500 hover:text-white transition-all uppercase tracking-wider"
                    >
                      Remove
                    </button>
                  </div>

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
                        <option value="community">💬 WhatsApp / Community</option>
                        <option value="blog">📝 Blog Teaser</option>
                        <option value="custom">🛠️ Custom</option>
                      </select>
                    </div>
                    <div>
                      <label className="label text-[10px] uppercase tracking-widest opacity-70">Theme Style</label>
                      <div className="flex items-center gap-2 mt-1">
                        <button 
                          onClick={() => setMarketingModules(prev => prev.map((item, idx) => idx === i ? { ...item, isPremium: true, bgColor: "", textColor: "" } : item))}
                          className={cn("flex-1 px-3 py-2 rounded-lg text-xs font-bold transition-all", m.isPremium && !m.bgColor ? "bg-brand text-white shadow-md" : "bg-surface text-muted border border-border")}
                        >
                          Obsidian
                        </button>
                        <button 
                          onClick={() => setMarketingModules(prev => prev.map((item, idx) => idx === i ? { ...item, isPremium: false, bgColor: "", textColor: "" } : item))}
                          className={cn("flex-1 px-3 py-2 rounded-lg text-xs font-bold transition-all", !m.isPremium && !m.bgColor ? "bg-accent/10 text-accent border border-accent/20" : "bg-surface text-muted border border-border")}
                        >
                          Clean
                        </button>
                        <button 
                          onClick={() => setMarketingModules(prev => prev.map((item, idx) => idx === i ? { ...item, bgColor: m.bgColor || "#111111", textColor: m.textColor || "#ffffff" } : item))}
                          className={cn("flex-1 px-3 py-2 rounded-lg text-xs font-bold transition-all", m.bgColor ? "bg-emerald-100 text-emerald-800 border border-emerald-200" : "bg-surface text-muted border border-border")}
                        >
                          Custom Color
                        </button>
                      </div>
                    </div>
                  </div>

                  {m.bgColor && (
                    <div className="grid md:grid-cols-2 gap-4 mb-4 p-4 border border-border rounded-xl bg-surface/50">
                      <div>
                        <label className="label text-[10px] uppercase tracking-widest opacity-70">Background Color</label>
                        <div className="flex gap-2 items-center mt-1">
                          <input type="color" value={m.bgColor || "#ffffff"} onChange={(e) => setMarketingModules(prev => prev.map((item, idx) => idx === i ? { ...item, bgColor: e.target.value } : item))} className="w-8 h-8 rounded-lg cursor-pointer" />
                          <input type="text" value={m.bgColor || ""} onChange={(e) => setMarketingModules(prev => prev.map((item, idx) => idx === i ? { ...item, bgColor: e.target.value } : item))} className="input flex-1 h-8 text-xs font-mono" />
                        </div>
                      </div>
                      <div>
                        <label className="label text-[10px] uppercase tracking-widest opacity-70">Text Color</label>
                        <div className="flex gap-2 items-center mt-1">
                          <input type="color" value={m.textColor || "#000000"} onChange={(e) => setMarketingModules(prev => prev.map((item, idx) => idx === i ? { ...item, textColor: e.target.value } : item))} className="w-8 h-8 rounded-lg cursor-pointer" />
                          <input type="text" value={m.textColor || ""} onChange={(e) => setMarketingModules(prev => prev.map((item, idx) => idx === i ? { ...item, textColor: e.target.value } : item))} className="input flex-1 h-8 text-xs font-mono" />
                        </div>
                      </div>
                    </div>
                  )}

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
                        <div key={bIdx} className="flex gap-2 items-start bg-surface p-3 rounded-xl border border-border shadow-sm">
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
          )}

          {/* Payment Credentials */}
          {activeTab === "store" && (
            <div className="space-y-6 animate-in fade-in zoom-in-95 duration-200">
              <div className="card space-y-4">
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
              <div className="p-4 md:p-8 border-2 border-dashed border-border rounded-2xl text-center bg-surface/50">
                <p className="text-sm text-muted">No payment methods added. Add one to enable manual membership requests.</p>
              </div>
            )}

            <div className="space-y-4">
              {paymentCredentials.map((pc, i) => (
                <div key={i} className="p-5 bg-surface rounded-2xl border border-border flex flex-col gap-4 relative group">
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

            <Input
              label="Pro Membership Fee (Rs.)"
              type="number"
              value={membershipFee}
              onChange={(e) => setMembershipFee(e.target.value)}
              hint="Set the one-time or subscription fee for Inner Circle Pro membership."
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
          )}

          {/* Danger Zone */}
          {activeTab === "danger" && (
            <div className="space-y-6 animate-in fade-in zoom-in-95 duration-200">
              <div className="p-6 bg-danger/5 border border-danger/20 rounded-2xl flex items-start gap-4">
                <div className="w-12 h-12 rounded-xl bg-danger/10 flex items-center justify-center text-3xl shrink-0">🗑️</div>
                <div>
                  <h1 className="font-display font-bold text-2xl text-danger mb-1">Danger Zone & Trash</h1>
                  <p className="text-danger/80 text-sm">
                    Deleted items are kept here for a <strong className="font-semibold text-danger">15-day backup period</strong> before they are permanently eradicated.
                  </p>
                </div>
              </div>
              
              {loadingTrash ? (
                <div className="p-8 text-center text-muted animate-pulse">Loading Trash...</div>
              ) : Object.values(trashData || {}).reduce((acc: number, arr: any) => acc + (arr?.length || 0), 0) === 0 ? (
                <div className="text-center py-12 text-muted text-sm font-semibold bg-surface border border-border rounded-2xl">
                  Trash is completely empty.
                </div>
              ) : (
                <>
                  {renderTrashTable(trashData?.products, "product", "📦", "Products")}
                  {renderTrashTable(trashData?.categories, "category", "🗂️", "Categories")}
                  {renderTrashTable(trashData?.orders, "order", "💳", "Sales Records (Orders)")}
                  {renderTrashTable(trashData?.deals, "deal", "🏷️", "Deals")}
                  {renderTrashTable(trashData?.coupons, "coupon", "🎫", "Coupons")}
                </>
              )}
            </div>
          )}
        </div>

        {/* Right — live preview */}
        <div className="lg:sticky lg:top-24 h-fit self-start space-y-4">
          <div className="card p-0 overflow-hidden shadow-2xl shadow-brand/10 border-border/50 bg-[#f8fafc]">
            <div className="px-4 py-3 border-b border-border bg-white flex justify-between items-center">
              <h2 className="font-bold text-sm text-brand">✨ Live Preview</h2>
              <span className="text-[10px] bg-accent/10 text-accent font-bold px-2 py-0.5 rounded-full">Mobile View</span>
            </div>

            {/* Mini store preview */}
            <div className="flex flex-col mx-auto bg-surface overflow-hidden border-x border-b border-border shadow-inner" style={{ height: "500px", width: "100%", maxWidth: "320px", margin: "0 auto" }}>
              
              {/* Header preview (Real website uses bg-surface, not primary color) */}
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

              {/* Scrollable Content */}
              <div className="overflow-y-auto flex-1 pb-4">
                {/* Hero preview - Uses image or video realistically */}
                <div className="relative text-center bg-gray-900 border-b border-border shrink-0" style={{ height: "200px" }}>
                  {(heroMediaPreview || heroMediaFile) ? (
                    heroType === "video" ? (
                      <video 
                        src={heroMediaFile ? URL.createObjectURL(heroMediaFile) : heroMediaPreview} 
                        autoPlay muted loop 
                        className="absolute inset-0 w-full h-full object-cover opacity-60" 
                        style={{
                          objectPosition: `calc(50% + ${(heroProductConfig?.x || 0) / 2}%) calc(50% + ${(heroProductConfig?.y || 0) / 2}%)`,
                          transform: `scale(${heroProductConfig.scale})`,
                          filter: `blur(${heroProductConfig.blur || 0}px)`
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
                          filter: `blur(${heroProductConfig.blur || 0}px)`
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

                {/* Section title */}
                <div className="px-4 py-3 flex justify-between items-end">
                  <h3 className="text-xs font-bold text-brand">Featured Products</h3>
                  <span className="text-[9px] text-accent font-semibold">View All</span>
                </div>

                {/* Product cards preview */}
                <div className="px-4 grid grid-cols-2 gap-3 shrink-0">
                  {[1, 2].map((n) => (
                    <div key={n} className="bg-surface rounded-2xl border border-border overflow-hidden shadow-sm flex flex-col">
                      <div className="h-24 bg-slate-100 flex items-center justify-center text-3xl shrink-0">
                        {n === 1 ? "👟" : "🎧"}
                        {n === 1 && <span className="absolute top-1 left-1 bg-accent/10 border border-accent/20 text-accent text-[8px] font-bold px-1.5 py-0.5 rounded-full">HOT</span>}
                      </div>
                      <div className="p-2.5 flex flex-col flex-1">
                        <div className="text-[10px] font-semibold mb-0.5 text-brand truncate">Product Name</div>
                        <div className="text-[11px] font-extrabold text-brand">
                          Rs 4,500
                        </div>
                        <div className="mt-auto pt-2">
                           <button className="w-full py-1.5 rounded-lg text-white text-[10px] font-bold" style={{ background: `linear-gradient(135deg, ${accent}, #ff6b35)` }}>
                             Add to Cart
                           </button>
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
            <div className="mt-2 text-xs font-semibold text-brand bg-surface p-2 rounded-md border border-border">
              💡 Changes apply to the live store immediately after saving.
            </div>
          </div>

          {/* Action Button */}
          <Button onClick={save} loading={saving} disabled={saved} className="w-full btn-primary h-12 text-base shadow-xl mt-4">
            {saved ? "✅ Settings Saved" : "💾 Save Settings"}
          </Button>

        </div>
      </div>
    </div>
  );
}
