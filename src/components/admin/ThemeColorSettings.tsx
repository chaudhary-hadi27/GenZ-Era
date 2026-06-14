"use client";

import { useState, useCallback, useRef } from "react";

/* ─── Types ─── */
interface ColorStop {
    color: string;
    position: number; // 0-100
}

interface GradientConfig {
    type: "linear" | "radial";
    angle: number;
    stops: ColorStop[];
}

interface ColorSettings {
    primary: string;
    accent: string;
    background: string;
    surface: string;
    text: string;
    textMuted: string;
    border: string;
    success: string;
    danger: string;
    warning: string;
    // Gradients
    primaryGradient: GradientConfig;
    accentGradient: GradientConfig;
    heroGradient: GradientConfig;
    cardGradient: GradientConfig;
}

/* ─── Helpers ─── */
function buildGradientCSS(g: GradientConfig): string {
    const stops = g.stops.map((s) => `${s.color} ${s.position}%`).join(", ");
    if (g.type === "radial") return `radial-gradient(circle, ${stops})`;
    return `linear-gradient(${g.angle}deg, ${stops})`;
}

function hexToHsl(hex: string): string {
    const r = parseInt(hex.slice(1, 3), 16) / 255;
    const g = parseInt(hex.slice(3, 5), 16) / 255;
    const b = parseInt(hex.slice(5, 7), 16) / 255;
    const max = Math.max(r, g, b), min = Math.min(r, g, b);
    let h = 0, s = 0, l = (max + min) / 2;
    if (max !== min) {
        const d = max - min;
        s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
        switch (max) {
            case r: h = ((g - b) / d + (g < b ? 6 : 0)) / 6; break;
            case g: h = ((b - r) / d + 2) / 6; break;
            case b: h = ((r - g) / d + 4) / 6; break;
        }
    }
    return `${Math.round(h * 360)} ${Math.round(s * 100)}% ${Math.round(l * 100)}%`;
}

/* ─── Default Presets ─── */
const PRESET_THEMES = [
    {
        name: "🔥 Brand Orange",
        colors: { primary: "#ff6b35", accent: "#ff8c42", background: "#0f0f0f", surface: "#1a1a1a", text: "#ffffff", textMuted: "#888888", border: "#2a2a2a", success: "#22c55e", danger: "#ef4444", warning: "#f59e0b" },
        primaryGradient: { type: "linear" as const, angle: 135, stops: [{ color: "#ff6b35", position: 0 }, { color: "#ff8c42", position: 100 }] },
        accentGradient: { type: "linear" as const, angle: 135, stops: [{ color: "#ff8c42", position: 0 }, { color: "#ffb347", position: 100 }] },
    },
    {
        name: "💜 Royal Purple",
        colors: { primary: "#7c3aed", accent: "#8b5cf6", background: "#0a0a0f", surface: "#13131f", text: "#f8f7ff", textMuted: "#7b7a94", border: "#1e1d30", success: "#10b981", danger: "#f43f5e", warning: "#f59e0b" },
        primaryGradient: { type: "linear" as const, angle: 135, stops: [{ color: "#7c3aed", position: 0 }, { color: "#4f46e5", position: 100 }] },
        accentGradient: { type: "linear" as const, angle: 135, stops: [{ color: "#8b5cf6", position: 0 }, { color: "#a78bfa", position: 100 }] },
    },
    {
        name: "🌊 Ocean Blue",
        colors: { primary: "#0ea5e9", accent: "#38bdf8", background: "#020617", surface: "#0f172a", text: "#f1f5f9", textMuted: "#64748b", border: "#1e293b", success: "#22c55e", danger: "#f43f5e", warning: "#fb923c" },
        primaryGradient: { type: "linear" as const, angle: 135, stops: [{ color: "#0ea5e9", position: 0 }, { color: "#2563eb", position: 100 }] },
        accentGradient: { type: "linear" as const, angle: 135, stops: [{ color: "#38bdf8", position: 0 }, { color: "#7dd3fc", position: 100 }] },
    },
    {
        name: "🌿 Forest Green",
        colors: { primary: "#16a34a", accent: "#22c55e", background: "#031407", surface: "#0a1f0e", text: "#f0fdf4", textMuted: "#4b7a55", border: "#14532d", success: "#86efac", danger: "#f87171", warning: "#fbbf24" },
        primaryGradient: { type: "linear" as const, angle: 135, stops: [{ color: "#16a34a", position: 0 }, { color: "#15803d", position: 100 }] },
        accentGradient: { type: "linear" as const, angle: 135, stops: [{ color: "#22c55e", position: 0 }, { color: "#4ade80", position: 100 }] },
    },
    {
        name: "🌸 Pink Blossom",
        colors: { primary: "#db2777", accent: "#ec4899", background: "#0f0308", surface: "#1a0511", text: "#fdf2f8", textMuted: "#9d6b7e", border: "#2d1020", success: "#34d399", danger: "#f87171", warning: "#fbbf24" },
        primaryGradient: { type: "linear" as const, angle: 135, stops: [{ color: "#db2777", position: 0 }, { color: "#be185d", position: 100 }] },
        accentGradient: { type: "linear" as const, angle: 135, stops: [{ color: "#ec4899", position: 0 }, { color: "#f9a8d4", position: 100 }] },
    },
];

const DEFAULT_GRADIENT: GradientConfig = {
    type: "linear",
    angle: 135,
    stops: [{ color: "#ff6b35", position: 0 }, { color: "#ff8c42", position: 100 }],
};

/* ─── Sub-components ─── */
function ColorSwatch({ value, onChange, label }: { value: string; onChange: (v: string) => void; label: string }) {
    return (
        <div className="flex items-center gap-3">
            <div className="relative shrink-0">
                <input
                    type="color"
                    value={value}
                    onChange={(e) => onChange(e.target.value)}
                    className="w-10 h-10 rounded-xl border-2 border-border cursor-pointer"
                    style={{ padding: "2px" }}
                />
            </div>
            <div className="flex-1 min-w-0">
                <p className="text-xs font-bold text-text mb-1">{label}</p>
                <input
                    type="text"
                    value={value.toUpperCase()}
                    onChange={(e) => /^#[0-9A-Fa-f]{0,6}$/.test(e.target.value) && onChange(e.target.value)}
                    className="w-full px-2 py-1 text-xs font-mono rounded-lg border border-border bg-glass focus:border-accent outline-none"
                    maxLength={7}
                />
            </div>
        </div>
    );
}

function GradientEditor({ value, onChange, label }: { value: GradientConfig; onChange: (v: GradientConfig) => void; label: string }) {
    const addStop = () => {
        const newStop: ColorStop = { color: "#ffffff", position: 50 };
        onChange({ ...value, stops: [...value.stops, newStop].sort((a, b) => a.position - b.position) });
    };

    const removeStop = (i: number) => {
        if (value.stops.length <= 2) return;
        onChange({ ...value, stops: value.stops.filter((_, idx) => idx !== i) });
    };

    const updateStop = (i: number, patch: Partial<ColorStop>) => {
        const stops = value.stops.map((s, idx) => (idx === i ? { ...s, ...patch } : s));
        onChange({ ...value, stops: stops.sort((a, b) => a.position - b.position) });
    };

    const preview = buildGradientCSS(value);

    return (
        <div className="space-y-3">
            <p className="text-xs font-bold text-text uppercase tracking-wider">{label}</p>

            {/* Preview bar */}
            <div
                className="h-12 rounded-xl border border-border shadow-inner"
                style={{ background: preview }}
            />

            {/* Type + Angle */}
            <div className="flex gap-3">
                <div className="flex-1">
                    <p className="text-[10px] font-bold text-muted mb-1 uppercase tracking-wider">Type</p>
                    <div className="flex gap-1">
                        {(["linear", "radial"] as const).map((t) => (
                            <button
                                key={t}
                                onClick={() => onChange({ ...value, type: t })}
                                className={`flex-1 py-1.5 text-[10px] font-bold rounded-lg border transition-all capitalize ${value.type === t ? "bg-accent text-white border-accent" : "border-border text-muted hover:border-accent"
                                    }`}
                            >
                                {t}
                            </button>
                        ))}
                    </div>
                </div>

                {value.type === "linear" && (
                    <div className="flex-1">
                        <p className="text-[10px] font-bold text-muted mb-1 uppercase tracking-wider">Angle: {value.angle}°</p>
                        <input
                            type="range"
                            min={0}
                            max={360}
                            value={value.angle}
                            onChange={(e) => onChange({ ...value, angle: Number(e.target.value) })}
                            className="w-full accent-accent"
                        />
                    </div>
                )}
            </div>

            {/* Color Stops */}
            <div className="space-y-2">
                {value.stops.map((stop, i) => (
                    <div key={i} className="flex items-center gap-2">
                        <input
                            type="color"
                            value={stop.color}
                            onChange={(e) => updateStop(i, { color: e.target.value })}
                            className="w-8 h-8 rounded-lg border border-border cursor-pointer shrink-0"
                        />
                        <input
                            type="text"
                            value={stop.color.toUpperCase()}
                            onChange={(e) => /^#[0-9A-Fa-f]{0,6}$/.test(e.target.value) && updateStop(i, { color: e.target.value })}
                            className="w-20 px-2 py-1 text-[10px] font-mono rounded border border-border bg-glass focus:border-accent outline-none"
                        />
                        <input
                            type="range"
                            min={0}
                            max={100}
                            value={stop.position}
                            onChange={(e) => updateStop(i, { position: Number(e.target.value) })}
                            className="flex-1 accent-accent"
                        />
                        <span className="text-[10px] text-muted w-7 font-mono shrink-0">{stop.position}%</span>
                        {value.stops.length > 2 && (
                            <button
                                onClick={() => removeStop(i)}
                                className="text-danger hover:bg-danger/10 rounded-lg px-1 text-xs shrink-0"
                                title="Remove stop"
                            >✕</button>
                        )}
                    </div>
                ))}
                <button
                    onClick={addStop}
                    className="w-full py-1.5 text-[10px] font-bold text-accent border border-dashed border-accent/40 rounded-lg hover:bg-accent/5 transition-all"
                >
                    + Add Color Stop
                </button>
            </div>
        </div>
    );
}

/* ─── Main Component ─── */
export function ThemeColorSettings({
    initialColors,
    onSave,
}: {
    initialColors: Partial<ColorSettings>;
    onSave: (colors: ColorSettings) => Promise<void>;
}) {
    const [colors, setColors] = useState<ColorSettings>({
        primary: "#ff6b35",
        accent: "#ff8c42",
        background: "#0f0f0f",
        surface: "#1a1a1a",
        text: "#ffffff",
        textMuted: "#888888",
        border: "#2a2a2a",
        success: "#22c55e",
        danger: "#ef4444",
        warning: "#f59e0b",
        primaryGradient: DEFAULT_GRADIENT,
        accentGradient: DEFAULT_GRADIENT,
        heroGradient: { type: "linear", angle: 180, stops: [{ color: "#0f0f0f", position: 0 }, { color: "#1a1a1a", position: 100 }] },
        cardGradient: { type: "linear", angle: 135, stops: [{ color: "#1a1a1a", position: 0 }, { color: "#2a2a2a", position: 100 }] },
        ...initialColors,
    });

    const [saving, setSaving] = useState(false);
    const [saved, setSaved] = useState(false);
    const [activeSection, setActiveSection] = useState<"solid" | "gradients" | "preview">("solid");

    const setColor = (key: keyof ColorSettings, value: string) =>
        setColors((prev) => ({ ...prev, [key]: value }));

    const setGradient = (key: keyof ColorSettings, value: GradientConfig) =>
        setColors((prev) => ({ ...prev, [key]: value }));

    const applyPreset = (preset: typeof PRESET_THEMES[0]) => {
        setColors((prev) => ({
            ...prev,
            ...preset.colors,
            primaryGradient: preset.primaryGradient,
            accentGradient: preset.accentGradient,
        }));
    };

    const handleSave = async () => {
        setSaving(true);
        try {
            await onSave(colors);
            setSaved(true);
            setTimeout(() => setSaved(false), 3000);
        } finally {
            setSaving(false);
        }
    };

    const solidColors: { key: keyof ColorSettings; label: string; desc: string }[] = [
        { key: "primary", label: "Primary Color", desc: "Main brand color — buttons, highlights" },
        { key: "accent", label: "Accent Color", desc: "Secondary highlights and hover states" },
        { key: "background", label: "Background", desc: "Main page background color" },
        { key: "surface", label: "Surface / Card", desc: "Card backgrounds and panels" },
        { key: "text", label: "Text (Main)", desc: "Primary text color" },
        { key: "textMuted", label: "Text (Muted)", desc: "Secondary / subdued text" },
        { key: "border", label: "Border Color", desc: "Lines, dividers, input borders" },
        { key: "success", label: "Success Color", desc: "Confirmations and positive states" },
        { key: "danger", label: "Danger Color", desc: "Errors and destructive actions" },
        { key: "warning", label: "Warning Color", desc: "Caution and pending states" },
    ];

    // Live CSS preview string
    const previewStyle = `
    --color-primary: ${hexToHsl(colors.primary)};
    --color-accent: ${hexToHsl(colors.accent)};
    --color-bg: ${hexToHsl(colors.background)};
    --color-surface: ${hexToHsl(colors.surface)};
    --color-text: ${hexToHsl(colors.text)};
    --color-muted: ${hexToHsl(colors.textMuted)};
    --color-border: ${hexToHsl(colors.border)};
    --color-success: ${hexToHsl(colors.success)};
    --color-danger: ${hexToHsl(colors.danger)};
    --color-warning: ${hexToHsl(colors.warning)};
  `;

    return (
        <div className="space-y-6">

            {/* Header */}
            <div className="flex items-center justify-between flex-wrap gap-4">
                <div>
                    <h2 className="text-lg font-bold text-brand">🎨 Color & Theme Controls</h2>
                    <p className="text-xs text-muted mt-1">
                        Customize your site's full color palette — solid colors, gradients, and live preview.
                    </p>
                </div>
                <button
                    onClick={handleSave}
                    disabled={saving}
                    className={`px-6 py-2.5 rounded-xl text-sm font-bold transition-all ${saved
                            ? "bg-success text-white"
                            : "bg-brand text-on-brand hover:opacity-90 shadow-lg"
                        } disabled:opacity-50`}
                >
                    {saved ? "✅ Saved!" : saving ? "Saving…" : "Save Colors"}
                </button>
            </div>

            {/* Preset Themes */}
            <div className="card p-4 md:p-5 space-y-3">
                <h3 className="text-sm font-bold text-brand">⚡ Quick Presets</h3>
                <p className="text-xs text-muted">Click any preset to instantly apply a complete theme.</p>
                <div className="flex flex-wrap gap-2">
                    {PRESET_THEMES.map((preset) => (
                        <button
                            key={preset.name}
                            onClick={() => applyPreset(preset)}
                            className="flex items-center gap-2 px-4 py-2 rounded-xl border border-border bg-glass hover:border-accent hover:bg-accent/5 text-sm font-semibold text-text transition-all group"
                        >
                            <span
                                className="w-5 h-5 rounded-full shrink-0 border border-white/20 shadow-sm"
                                style={{ background: buildGradientCSS(preset.primaryGradient) }}
                            />
                            {preset.name}
                        </button>
                    ))}
                </div>
            </div>

            {/* Section tabs */}
            <div className="flex gap-1 p-1 bg-surface border border-border rounded-xl w-fit">
                {(["solid", "gradients", "preview"] as const).map((s) => (
                    <button
                        key={s}
                        onClick={() => setActiveSection(s)}
                        className={`px-5 py-2 rounded-lg text-xs font-bold capitalize transition-all ${activeSection === s ? "bg-brand text-on-brand shadow" : "text-muted hover:text-brand"
                            }`}
                    >
                        {s === "solid" ? "🎨 Solid Colors" : s === "gradients" ? "🌈 Gradients" : "👁️ Preview"}
                    </button>
                ))}
            </div>

            {/* ─── SOLID COLORS ─── */}
            {activeSection === "solid" && (
                <div className="card p-4 md:p-6 space-y-6">
                    <h3 className="text-sm font-bold text-brand">Solid Color Palette</h3>
                    <p className="text-xs text-muted -mt-3">
                        These colors are applied as CSS variables across the entire site.
                    </p>

                    {/* Visual color palette preview */}
                    <div className="flex gap-2 flex-wrap">
                        {[
                            { color: colors.primary, label: "Primary" },
                            { color: colors.accent, label: "Accent" },
                            { color: colors.background, label: "BG" },
                            { color: colors.surface, label: "Surface" },
                            { color: colors.text, label: "Text" },
                            { color: colors.border, label: "Border" },
                            { color: colors.success, label: "Success" },
                            { color: colors.danger, label: "Danger" },
                            { color: colors.warning, label: "Warning" },
                        ].map(({ color, label }) => (
                            <div key={label} className="flex flex-col items-center gap-1">
                                <div
                                    className="w-10 h-10 rounded-xl border border-border shadow-sm"
                                    style={{ background: color }}
                                />
                                <span className="text-[9px] font-bold text-muted uppercase">{label}</span>
                            </div>
                        ))}
                    </div>

                    {/* Color pickers grid */}
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                        {solidColors.map(({ key, label, desc }) => (
                            <div key={key} className="bg-glass rounded-xl p-3 border border-border/40">
                                <ColorSwatch
                                    value={colors[key] as string}
                                    onChange={(v) => setColor(key, v)}
                                    label={label}
                                />
                                <p className="text-[10px] text-muted mt-2 ml-13">{desc}</p>
                            </div>
                        ))}
                    </div>
                </div>
            )}

            {/* ─── GRADIENTS ─── */}
            {activeSection === "gradients" && (
                <div className="card p-4 md:p-6 space-y-6">
                    <h3 className="text-sm font-bold text-brand">Gradient Controls</h3>
                    <p className="text-xs text-muted -mt-3">
                        Gradients are used for buttons, hero sections, cards, and decorative elements. Add multiple color stops and control direction.
                    </p>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                        <div className="bg-glass rounded-2xl p-4 border border-border/40">
                            <GradientEditor
                                label="Primary Gradient (Buttons, CTAs)"
                                value={colors.primaryGradient}
                                onChange={(v) => setGradient("primaryGradient", v)}
                            />
                        </div>
                        <div className="bg-glass rounded-2xl p-4 border border-border/40">
                            <GradientEditor
                                label="Accent Gradient (Highlights)"
                                value={colors.accentGradient}
                                onChange={(v) => setGradient("accentGradient", v)}
                            />
                        </div>
                        <div className="bg-glass rounded-2xl p-4 border border-border/40">
                            <GradientEditor
                                label="Hero Background Gradient"
                                value={colors.heroGradient}
                                onChange={(v) => setGradient("heroGradient", v)}
                            />
                        </div>
                        <div className="bg-glass rounded-2xl p-4 border border-border/40">
                            <GradientEditor
                                label="Card Background Gradient"
                                value={colors.cardGradient}
                                onChange={(v) => setGradient("cardGradient", v)}
                            />
                        </div>
                    </div>
                </div>
            )}

            {/* ─── LIVE PREVIEW ─── */}
            {activeSection === "preview" && (
                <div className="card p-4 md:p-6 space-y-4">
                    <h3 className="text-sm font-bold text-brand">Live Preview</h3>
                    <p className="text-xs text-muted -mt-2">See how your colors look on real UI components.</p>

                    {/* Preview box */}
                    <div
                        className="rounded-2xl overflow-hidden border border-border"
                        style={{ background: colors.background, color: colors.text }}
                    >
                        {/* Navbar */}
                        <div
                            className="flex items-center justify-between px-5 py-3 border-b"
                            style={{ borderColor: colors.border, background: colors.surface }}
                        >
                            <div className="font-bold text-sm" style={{ color: colors.text }}>Your Brand</div>
                            <div className="flex gap-2">
                                <button
                                    className="px-4 py-1.5 rounded-lg text-xs font-bold"
                                    style={{ background: buildGradientCSS(colors.primaryGradient), color: "#fff" }}
                                >
                                    Shop Now
                                </button>
                            </div>
                        </div>

                        {/* Hero section */}
                        <div
                            className="px-6 py-10 text-center"
                            style={{ background: buildGradientCSS(colors.heroGradient) }}
                        >
                            <h2 className="text-2xl font-black mb-2" style={{ color: colors.text }}>Welcome to Your Store</h2>
                            <p className="text-sm mb-4" style={{ color: colors.textMuted }}>Discover exclusive products crafted just for you</p>
                            <button
                                className="px-6 py-2.5 rounded-xl text-sm font-bold shadow-lg"
                                style={{ background: buildGradientCSS(colors.accentGradient), color: "#fff" }}
                            >
                                Explore Now →
                            </button>
                        </div>

                        {/* Cards */}
                        <div className="p-5 grid grid-cols-3 gap-3">
                            {["Product A", "Product B", "Product C"].map((name, i) => (
                                <div
                                    key={i}
                                    className="rounded-xl p-3 border text-xs"
                                    style={{
                                        background: buildGradientCSS(colors.cardGradient),
                                        borderColor: colors.border,
                                        color: colors.text,
                                    }}
                                >
                                    <div className="w-full aspect-square rounded-lg mb-2" style={{ background: colors.border }} />
                                    <p className="font-bold">{name}</p>
                                    <p style={{ color: colors.primary }}>Rs. {(i + 1) * 999}</p>
                                </div>
                            ))}
                        </div>

                        {/* Status badges */}
                        <div className="px-5 pb-5 flex flex-wrap gap-2">
                            {[
                                { label: "Success", color: colors.success },
                                { label: "Danger", color: colors.danger },
                                { label: "Warning", color: colors.warning },
                                { label: "Primary", color: colors.primary },
                                { label: "Accent", color: colors.accent },
                            ].map(({ label, color }) => (
                                <span
                                    key={label}
                                    className="px-2.5 py-1 rounded-full text-[10px] font-bold text-white"
                                    style={{ background: color }}
                                >
                                    {label}
                                </span>
                            ))}
                        </div>
                    </div>

                    {/* CSS Output */}
                    <details className="group">
                        <summary className="text-xs font-bold text-accent cursor-pointer hover:underline">
                            📋 View Generated CSS Variables
                        </summary>
                        <pre className="mt-2 p-3 bg-glass rounded-xl text-[10px] font-mono overflow-x-auto border border-border text-muted leading-relaxed">
                            {`:root {\n${solidColors.map(({ key, label }) => `  /* ${label} */\n  --color-${key.replace(/([A-Z])/g, "-$1").toLowerCase()}: ${colors[key]};`).join("\n")}\n\n  /* Gradients */\n  --gradient-primary: ${buildGradientCSS(colors.primaryGradient)};\n  --gradient-accent: ${buildGradientCSS(colors.accentGradient)};\n  --gradient-hero: ${buildGradientCSS(colors.heroGradient)};\n  --gradient-card: ${buildGradientCSS(colors.cardGradient)};\n}`}
                        </pre>
                    </details>
                </div>
            )}
        </div>
    );
}