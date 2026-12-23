"use client";

import { Check } from "lucide-react";
import { cn } from "@/lib/utils";
import { SettingsSectionCard } from "./SettingsSectionCard";

const THEME_OPTIONS = [
  { value: "light", label: "Light", desc: "Clean & Bright", bg: "#ffffff", text: "#020617" },
  { value: "dark", label: "Dark", desc: "Sleek & Modern", bg: "#020617", text: "#f1f5f9" },
  { value: "midnight", label: "Midnight", desc: "Deep & Focused", bg: "#0a0a1a", text: "#e2e8f0" },
  { value: "warm", label: "Warm", desc: "Soft & Natural", bg: "#faf5f0", text: "#3d2c1f" },
  { value: "ocean", label: "Ocean", desc: "Calm & Cool", bg: "#0c1926", text: "#c8ddf0" },
  { value: "forest", label: "Forest", desc: "Earthy & Grounded", bg: "#0f1a12", text: "#d4e8d0" },
];

const FONT_OPTIONS = [
  { value: "jakarta", label: "Plus Jakarta Sans", style: "var(--font-jakarta), system-ui" },
  { value: "syne", label: "Syne", style: "var(--font-syne), system-ui" },
  { value: "inter", label: "Inter", style: "var(--font-inter), system-ui" },
  { value: "roboto", label: "Roboto", style: "var(--font-roboto), system-ui" },
  { value: "poppins", label: "Poppins", style: "var(--font-poppins), system-ui" },
  { value: "outfit", label: "Outfit", style: "var(--font-outfit), system-ui" },
];

const PRIMARY_PRESETS = ["#0f0f1a", "#1a1a2e", "#0f4c81", "#1a3c34", "#3d0066", "#1e1e1e"];
const ACCENT_PRESETS = ["#e94560", "#ff6b35", "#f59e0b", "#10b981", "#6366f1", "#ec4899", "#0ea5e9"];

interface AppearanceSettingsSectionProps {
  theme: string;
  onThemeChange: (v: string) => void;
  primary: string;
  onPrimaryChange: (v: string) => void;
  accent: string;
  onAccentChange: (v: string) => void;
  fontFamily: string;
  onFontFamilyChange: (v: string) => void;
  headerBgColor: string;
  onHeaderBgColorChange: (v: string) => void;
  headerTextColor: string;
  onHeaderTextColorChange: (v: string) => void;
  footerBgColor: string;
  onFooterBgColorChange: (v: string) => void;
  footerTextColor: string;
  onFooterTextColorChange: (v: string) => void;
  buttonBgColor: string;
  onButtonBgColorChange: (v: string) => void;
  buttonTextColor: string;
  onButtonTextColorChange: (v: string) => void;
}

export function AppearanceSettingsSection({
  theme,
  onThemeChange,
  primary,
  onPrimaryChange,
  accent,
  onAccentChange,
  fontFamily,
  onFontFamilyChange,
  headerBgColor,
  onHeaderBgColorChange,
  headerTextColor,
  onHeaderTextColorChange,
  footerBgColor,
  onFooterBgColorChange,
  footerTextColor,
  onFooterTextColorChange,
  buttonBgColor,
  onButtonBgColorChange,
  buttonTextColor,
  onButtonTextColorChange,
}: AppearanceSettingsSectionProps) {
  const colorFields = [
    { label: "Header Background", val: headerBgColor, set: onHeaderBgColorChange },
    { label: "Header Text", val: headerTextColor, set: onHeaderTextColorChange },
    { label: "Footer Background", val: footerBgColor, set: onFooterBgColorChange },
    { label: "Footer Text", val: footerTextColor, set: onFooterTextColorChange },
    { label: "Button Background", val: buttonBgColor, set: onButtonBgColorChange },
    { label: "Button Text", val: buttonTextColor, set: onButtonTextColorChange },
  ];

  return (
    <div>
      <SettingsSectionCard
        title="Storefront Theme"
        description="Choose a base palette. Selecting a theme updates primary and accent defaults automatically."
      >
        <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
          {THEME_OPTIONS.map((t) => {
            const active = theme === t.value;
            return (
              <button
                key={t.value}
                type="button"
                onClick={() => onThemeChange(t.value)}
                className={cn(
                  "p-3 rounded-xl border text-left transition-all flex items-center justify-between gap-2",
                  active ? "border-accent ring-2 ring-accent/20 bg-accent/5" : "border-border bg-glass hover:border-accent/40"
                )}
              >
                <div>
                  <div className="text-xs font-bold text-text">{t.label}</div>
                  <div className="text-[11px] text-muted">{t.desc}</div>
                </div>
                <div
                  className="w-6 h-6 rounded-lg border border-border/60 flex items-center justify-center shrink-0"
                  style={{ background: t.bg, color: t.text }}
                >
                  {active && <Check className="w-3.5 h-3.5" />}
                </div>
              </button>
            );
          })}
        </div>
      </SettingsSectionCard>

      <SettingsSectionCard
        title="Brand Colors"
        description="Primary and accent colors used across buttons, badges, and highlights."
      >
        <div className="space-y-4">
          <div>
            <label className="label">Primary Color</label>
            <div className="flex items-center gap-2 flex-wrap mt-1">
              {PRIMARY_PRESETS.map((c) => (
                <button
                  key={c}
                  type="button"
                  onClick={() => onPrimaryChange(c)}
                  className={cn(
                    "w-7 h-7 rounded-lg border-2 transition-transform",
                    primary === c ? "border-accent scale-110" : "border-transparent"
                  )}
                  style={{ background: c }}
                  aria-label={`Primary color ${c}`}
                />
              ))}
              <input
                type="color"
                value={primary}
                onChange={(e) => onPrimaryChange(e.target.value)}
                className="w-8 h-8 rounded-lg border border-border cursor-pointer"
              />
            </div>
          </div>

          <div>
            <label className="label">Accent Color</label>
            <div className="flex items-center gap-2 flex-wrap mt-1">
              {ACCENT_PRESETS.map((c) => (
                <button
                  key={c}
                  type="button"
                  onClick={() => onAccentChange(c)}
                  className={cn(
                    "w-7 h-7 rounded-lg border-2 transition-transform",
                    accent === c ? "border-brand scale-110" : "border-transparent"
                  )}
                  style={{ background: c }}
                  aria-label={`Accent color ${c}`}
                />
              ))}
              <input
                type="color"
                value={accent}
                onChange={(e) => onAccentChange(e.target.value)}
                className="w-8 h-8 rounded-lg border border-border cursor-pointer"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 pt-2 border-t border-border">
            {colorFields.map((f) => (
              <label key={f.label} className="flex items-center gap-2.5 text-xs font-medium text-text">
                <input
                  type="color"
                  value={f.val}
                  onChange={(e) => f.set(e.target.value)}
                  className="w-7 h-7 rounded-lg border border-border cursor-pointer shrink-0"
                />
                <span className="truncate">{f.label}</span>
              </label>
            ))}
          </div>
        </div>
      </SettingsSectionCard>

      <SettingsSectionCard
        title="Typography"
        description="Select the primary font loaded on your public storefront."
      >
        <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
          {FONT_OPTIONS.map((f) => (
            <button
              key={f.value}
              type="button"
              onClick={() => onFontFamilyChange(f.value)}
              className={cn(
                "p-3 rounded-xl border text-left transition-all",
                fontFamily === f.value
                  ? "border-accent bg-accent/5 ring-2 ring-accent/20"
                  : "border-border bg-glass hover:border-accent/40"
              )}
            >
              <div className="text-xs font-bold text-text">{f.label}</div>
              <div className="text-sm text-muted mt-1" style={{ fontFamily: f.style }}>
                Aa · GenZ-Era
              </div>
            </button>
          ))}
        </div>
      </SettingsSectionCard>
    </div>
  );
}
