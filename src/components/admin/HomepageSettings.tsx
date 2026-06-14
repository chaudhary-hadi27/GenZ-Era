"use client";

import { useState, useRef, useCallback } from "react";
import Image from "next/image";

type MediaType = "image" | "video";

interface HomepageSettings {
    heroMediaType: MediaType;
    heroImageUrl: string;
    heroVideoUrl: string;
    heroOverlayOpacity: number; // 0-100
    heroHeading: string;
    heroTagline: string;
    heroCTAText: string;
    heroCTALink: string;
    heroSecondaryText: string;
    heroSecondaryLink: string;
    featuredSection: boolean;
    featuredSectionTitle: string;
    announcementBannerEnabled: boolean;
    announcementBannerText: string;
    reviewsSectionEnabled: boolean;
    collectionsSectionEnabled: boolean;
    membershipCTAEnabled: boolean;
}

export function HomepageSettings({
    initial,
    onSave,
}: {
    initial: Partial<HomepageSettings>;
    onSave: (data: HomepageSettings) => Promise<void>;
}) {
    const [settings, setSettings] = useState<HomepageSettings>({
        heroMediaType: "image",
        heroImageUrl: "",
        heroVideoUrl: "",
        heroOverlayOpacity: 50,
        heroHeading: "YOUR HEADLINE",
        heroTagline: "Your tagline here",
        heroCTAText: "Shop Now",
        heroCTALink: "/shop",
        heroSecondaryText: "Join Inner Circle",
        heroSecondaryLink: "/membership",
        featuredSection: true,
        featuredSectionTitle: "Featured Products",
        announcementBannerEnabled: false,
        announcementBannerText: "",
        reviewsSectionEnabled: true,
        collectionsSectionEnabled: true,
        membershipCTAEnabled: true,
        ...initial,
    });

    const [saving, setSaving] = useState(false);
    const [saved, setSaved] = useState(false);
    const [uploading, setUploading] = useState<"image" | "video" | null>(null);
    const imgInputRef = useRef<HTMLInputElement>(null);
    const videoInputRef = useRef<HTMLInputElement>(null);

    const set = useCallback(<K extends keyof HomepageSettings>(key: K, value: HomepageSettings[K]) => {
        setSettings((prev) => ({ ...prev, [key]: value }));
    }, []);

    const handleMediaUpload = async (file: File, type: "image" | "video") => {
        setUploading(type);
        try {
            const fd = new FormData();
            fd.append("file", file);
            fd.append("type", type);
            const res = await fetch("/api/upload", { method: "POST", body: fd });
            const data = await res.json();
            if (res.ok) {
                if (type === "image") set("heroImageUrl", data.url);
                else set("heroVideoUrl", data.url);
            }
        } finally {
            setUploading(null);
        }
    };

    const handleSave = async () => {
        setSaving(true);
        try {
            await onSave(settings);
            setSaved(true);
            setTimeout(() => setSaved(false), 3000);
        } finally {
            setSaving(false);
        }
    };

    const overlayStyle = {
        background: `rgba(0,0,0,${settings.heroOverlayOpacity / 100})`,
    };

    const hasMedia = settings.heroMediaType === "image" ? !!settings.heroImageUrl : !!settings.heroVideoUrl;

    return (
        <div className="space-y-6">

            {/* Header + Save */}
            <div className="flex items-center justify-between flex-wrap gap-4">
                <div>
                    <h2 className="text-lg font-bold text-brand">🏠 Homepage Settings</h2>
                    <p className="text-xs text-muted mt-1">Configure your hero section, visible page sections, and announcement banners.</p>
                </div>
                <button
                    onClick={handleSave}
                    disabled={saving}
                    className={`px-6 py-2.5 rounded-xl text-sm font-bold transition-all shadow-lg ${saved ? "bg-success text-white" : "bg-brand text-on-brand hover:opacity-90"
                        } disabled:opacity-50`}
                >
                    {saved ? "✅ Saved!" : saving ? "Saving…" : "Save Settings"}
                </button>
            </div>

            {/* ─── HERO MEDIA SECTION ─── */}
            <div className="card p-5 md:p-6 space-y-5">
                <div>
                    <h3 className="text-sm font-bold text-brand mb-0.5">🎬 Hero Background Media</h3>
                    <p className="text-xs text-muted">Upload and preview the image or video that appears in your homepage hero section.</p>
                </div>

                {/* Media type toggle */}
                <div className="flex gap-1 p-1 bg-surface border border-border rounded-xl w-fit">
                    {(["image", "video"] as const).map((t) => (
                        <button
                            key={t}
                            onClick={() => set("heroMediaType", t)}
                            className={`px-5 py-2 rounded-lg text-xs font-bold capitalize transition-all flex items-center gap-2 ${settings.heroMediaType === t ? "bg-brand text-on-brand shadow" : "text-muted hover:text-brand"
                                }`}
                        >
                            {t === "image" ? "🖼️" : "🎥"} {t}
                        </button>
                    ))}
                </div>

                {/* MAIN CANVAS PREVIEW — shows EXACTLY what the hero looks like */}
                <div className="relative w-full rounded-2xl overflow-hidden border border-border bg-black shadow-xl">
                    {/* Aspect ratio: 16:9 for landscape / mobile-aware */}
                    <div className="w-full" style={{ paddingBottom: "56.25%" }}>
                        <div className="absolute inset-0">

                            {/* Background media */}
                            {settings.heroMediaType === "image" && settings.heroImageUrl ? (
                                <Image
                                    src={settings.heroImageUrl}
                                    alt="Hero Preview"
                                    fill
                                    className="object-cover"
                                    sizes="100vw"
                                />
                            ) : settings.heroMediaType === "video" && settings.heroVideoUrl ? (
                                <video
                                    src={settings.heroVideoUrl}
                                    className="absolute inset-0 w-full h-full object-cover"
                                    autoPlay
                                    muted
                                    loop
                                    playsInline
                                />
                            ) : (
                                /* Empty state */
                                <div className="absolute inset-0 bg-gradient-to-br from-gray-800 to-gray-900 flex flex-col items-center justify-center gap-3">
                                    <div className="text-4xl opacity-30">{settings.heroMediaType === "image" ? "🖼️" : "🎥"}</div>
                                    <p className="text-gray-400 text-xs font-bold uppercase tracking-wider text-center px-4">
                                        No {settings.heroMediaType} uploaded yet
                                    </p>
                                    <button
                                        onClick={() => (settings.heroMediaType === "image" ? imgInputRef : videoInputRef).current?.click()}
                                        className="px-4 py-2 bg-white/10 hover:bg-white/20 text-white text-xs font-bold rounded-xl border border-white/20 transition-all"
                                    >
                                        Upload {settings.heroMediaType}
                                    </button>
                                </div>
                            )}

                            {/* Overlay */}
                            {hasMedia && (
                                <div className="absolute inset-0 pointer-events-none" style={overlayStyle} />
                            )}

                            {/* Hero text preview */}
                            {hasMedia && (
                                <div className="absolute inset-0 flex flex-col items-center justify-center text-center px-6 pointer-events-none">
                                    <span className="text-white/60 text-[8px] sm:text-[10px] font-black uppercase tracking-[0.4em] mb-1 sm:mb-2">
                                        {settings.heroTagline}
                                    </span>
                                    <h1 className="text-white font-black text-lg sm:text-3xl md:text-4xl leading-[0.9] tracking-tighter mb-2 sm:mb-4">
                                        {settings.heroHeading}
                                    </h1>
                                    <div className="flex gap-2">
                                        {settings.heroCTAText && (
                                            <span className="bg-white text-black text-[8px] sm:text-xs font-black px-2 sm:px-4 py-1 sm:py-2 rounded-lg">
                                                {settings.heroCTAText}
                                            </span>
                                        )}
                                        {settings.heroSecondaryText && (
                                            <span className="border border-white/40 text-white text-[8px] sm:text-xs font-bold px-2 sm:px-4 py-1 sm:py-2 rounded-lg">
                                                {settings.heroSecondaryText}
                                            </span>
                                        )}
                                    </div>
                                </div>
                            )}

                            {/* Replace button overlay when media exists */}
                            {hasMedia && (
                                <button
                                    onClick={() => (settings.heroMediaType === "image" ? imgInputRef : videoInputRef).current?.click()}
                                    className="absolute top-2 right-2 bg-black/50 hover:bg-black/70 text-white text-[10px] font-bold px-2.5 py-1.5 rounded-lg border border-white/20 transition-all backdrop-blur-sm"
                                >
                                    {uploading ? "Uploading…" : "🔄 Replace"}
                                </button>
                            )}

                            {/* Label */}
                            <div className="absolute top-2 left-2 bg-black/50 text-white text-[8px] font-bold px-2 py-1 rounded-md backdrop-blur-sm border border-white/10 uppercase tracking-wider">
                                Live Preview
                            </div>
                        </div>
                    </div>
                </div>

                {/* Hidden file inputs */}
                <input
                    ref={imgInputRef}
                    type="file"
                    accept="image/*"
                    className="hidden"
                    onChange={(e) => { const f = e.target.files?.[0]; if (f) handleMediaUpload(f, "image"); }}
                />
                <input
                    ref={videoInputRef}
                    type="file"
                    accept="video/*"
                    className="hidden"
                    onChange={(e) => { const f = e.target.files?.[0]; if (f) handleMediaUpload(f, "video"); }}
                />

                {/* Mobile preview note */}
                {settings.heroMediaType === "video" && settings.heroVideoUrl && (
                    <div className="flex items-start gap-2 bg-blue-50 border border-blue-200 rounded-xl p-3">
                        <span className="text-blue-500 text-base shrink-0">📱</span>
                        <p className="text-xs text-blue-700 font-medium">
                            On mobile, videos use <strong>object-fit: cover</strong> and the video is anchored to the center.
                            The preview above is 16:9 — on actual mobile screens the hero will fill the full viewport height.
                        </p>
                    </div>
                )}
            </div>

            {/* ─── OVERLAY OPACITY ─── */}
            <div className="card p-5 md:p-6">
                <h3 className="text-sm font-bold text-brand mb-1">🌑 Overlay Opacity</h3>
                <p className="text-xs text-muted mb-4">Controls how dark the overlay on top of the media is. Higher = darker text background.</p>
                <div className="flex items-center gap-4">
                    <div
                        className="w-10 h-10 rounded-xl border border-border shrink-0"
                        style={{ background: `rgba(0,0,0,${settings.heroOverlayOpacity / 100})`, outline: "2px solid #ccc" }}
                    />
                    <input
                        type="range"
                        min={0}
                        max={90}
                        value={settings.heroOverlayOpacity}
                        onChange={(e) => set("heroOverlayOpacity", Number(e.target.value))}
                        className="flex-1 accent-brand"
                    />
                    <span className="text-sm font-bold text-brand w-10 text-right">{settings.heroOverlayOpacity}%</span>
                </div>
            </div>

            {/* ─── HERO TEXT ─── */}
            <div className="card p-5 md:p-6 space-y-4">
                <div>
                    <h3 className="text-sm font-bold text-brand mb-0.5">✏️ Hero Text & Buttons</h3>
                    <p className="text-xs text-muted">Text that appears over the hero. Changes reflect live in the preview above when saved.</p>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                        <label className="text-xs font-bold text-muted uppercase tracking-wider block mb-1.5">Main Heading</label>
                        <input
                            value={settings.heroHeading}
                            onChange={(e) => set("heroHeading", e.target.value)}
                            className="input w-full text-sm font-bold"
                            placeholder="YOUR HEADLINE"
                        />
                    </div>
                    <div>
                        <label className="text-xs font-bold text-muted uppercase tracking-wider block mb-1.5">Tagline (small text above heading)</label>
                        <input
                            value={settings.heroTagline}
                            onChange={(e) => set("heroTagline", e.target.value)}
                            className="input w-full text-sm"
                            placeholder="Short tagline above heading"
                        />
                    </div>
                    <div>
                        <label className="text-xs font-bold text-muted uppercase tracking-wider block mb-1.5">Primary Button Text</label>
                        <input
                            value={settings.heroCTAText}
                            onChange={(e) => set("heroCTAText", e.target.value)}
                            className="input w-full text-sm"
                            placeholder="Shop Now"
                        />
                    </div>
                    <div>
                        <label className="text-xs font-bold text-muted uppercase tracking-wider block mb-1.5">Primary Button Link</label>
                        <input
                            value={settings.heroCTALink}
                            onChange={(e) => set("heroCTALink", e.target.value)}
                            className="input w-full text-sm font-mono"
                            placeholder="/shop"
                        />
                    </div>
                    <div>
                        <label className="text-xs font-bold text-muted uppercase tracking-wider block mb-1.5">Secondary Button Text</label>
                        <input
                            value={settings.heroSecondaryText}
                            onChange={(e) => set("heroSecondaryText", e.target.value)}
                            className="input w-full text-sm"
                            placeholder="Join Inner Circle"
                        />
                    </div>
                    <div>
                        <label className="text-xs font-bold text-muted uppercase tracking-wider block mb-1.5">Secondary Button Link</label>
                        <input
                            value={settings.heroSecondaryLink}
                            onChange={(e) => set("heroSecondaryLink", e.target.value)}
                            className="input w-full text-sm font-mono"
                            placeholder="/membership"
                        />
                    </div>
                </div>
            </div>

            {/* ─── PAGE SECTIONS TOGGLES ─── */}
            <div className="card p-5 md:p-6 space-y-4">
                <div>
                    <h3 className="text-sm font-bold text-brand mb-0.5">📐 Page Sections</h3>
                    <p className="text-xs text-muted">Toggle which sections appear on the homepage below the hero.</p>
                </div>

                {[
                    { key: "announcementBannerEnabled" as const, label: "📢 Announcement Banner", desc: "Scrolling top banner for promotions or alerts" },
                    { key: "featuredSection" as const, label: "⭐ Featured Products", desc: "Show a curated row of featured products" },
                    { key: "collectionsSectionEnabled" as const, label: "🗂️ Collections Grid", desc: "Display your product categories/collections" },
                    { key: "reviewsSectionEnabled" as const, label: "⭐ Customer Reviews", desc: "Social proof section with customer testimonials" },
                    { key: "membershipCTAEnabled" as const, label: "💎 Membership CTA", desc: "Banner inviting users to join the Inner Circle" },
                ].map(({ key, label, desc }) => (
                    <div key={key} className="flex items-center justify-between p-3 bg-glass rounded-xl border border-border/40 gap-4">
                        <div>
                            <p className="text-sm font-bold text-brand">{label}</p>
                            <p className="text-xs text-muted">{desc}</p>
                        </div>
                        <button
                            onClick={() => set(key, !settings[key])}
                            className={`relative w-12 h-6 rounded-full border-2 transition-all shrink-0 ${settings[key] ? "bg-success border-success" : "bg-border border-border"
                                }`}
                        >
                            <span className={`absolute top-0.5 left-0.5 w-4 h-4 bg-white rounded-full shadow-sm transition-transform ${settings[key] ? "translate-x-6" : "translate-x-0"
                                }`} />
                        </button>
                    </div>
                ))}

                {/* Announcement text field — only shows if banner enabled */}
                {settings.announcementBannerEnabled && (
                    <div className="mt-2">
                        <label className="text-xs font-bold text-muted uppercase tracking-wider block mb-1.5">Banner Message</label>
                        <input
                            value={settings.announcementBannerText}
                            onChange={(e) => set("announcementBannerText", e.target.value)}
                            className="input w-full text-sm"
                            placeholder="🔥 Free delivery on orders over Rs. 3,000! Use code FREESHIP"
                        />
                    </div>
                )}

                {/* Featured section title — only shows if enabled */}
                {settings.featuredSection && (
                    <div className="mt-2">
                        <label className="text-xs font-bold text-muted uppercase tracking-wider block mb-1.5">Featured Section Title</label>
                        <input
                            value={settings.featuredSectionTitle}
                            onChange={(e) => set("featuredSectionTitle", e.target.value)}
                            className="input w-full text-sm font-bold"
                            placeholder="Featured Products"
                        />
                    </div>
                )}
            </div>
        </div>
    );
}