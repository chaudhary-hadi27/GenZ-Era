"use client";

import { useState } from "react";
import Image from "next/image";
import { Monitor, Smartphone } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { HeroBanner } from "@/components/public/HeroBanner";
import type { HeroProductConfig, SocialLink } from "./types";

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
  const [device, setDevice] = useState<"mobile" | "desktop">("mobile");
  const resolvedMediaUrl = heroMediaFile ? URL.createObjectURL(heroMediaFile) : heroMediaPreview;

  return (
    <div className="lg:sticky lg:top-20 h-fit self-start space-y-4">
      <div className="card p-0 overflow-hidden shadow-xl border-border bg-surface">
        <div className="px-4 py-3 border-b border-border flex justify-between items-center gap-2">
          <h2 className="font-bold text-xs text-brand uppercase tracking-wider">
            Production Preview
          </h2>
          <div className="inline-flex rounded-lg border border-border bg-glass p-0.5">
            <button
              type="button"
              onClick={() => setDevice("mobile")}
              className={`p-1.5 rounded-md transition-colors ${
                device === "mobile" ? "bg-brand text-white" : "text-muted hover:text-text"
              }`}
              title="Mobile preview"
            >
              <Smartphone className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              onClick={() => setDevice("desktop")}
              className={`p-1.5 rounded-md transition-colors ${
                device === "desktop" ? "bg-brand text-white" : "text-muted hover:text-text"
              }`}
              title="Desktop preview"
            >
              <Monitor className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>

        <div
          className="flex flex-col mx-auto bg-surface overflow-hidden border-x border-b border-border"
          style={{
            height: "480px",
            width: "100%",
            maxWidth: device === "mobile" ? "320px" : "100%",
          }}
        >
          <div className="flex items-center justify-between px-4 py-2.5 bg-surface border-b border-border shrink-0">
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
              <span className="font-display font-bold text-brand text-xs">{name || "Store"}</span>
            </div>
            <span className="text-[10px] text-muted font-medium">
              {socialLinks.length} links
            </span>
          </div>

          <div className="overflow-y-auto flex-1">
            <HeroBanner
              heroType={heroType}
              heroMediaUrl={resolvedMediaUrl}
              heroTitle={heroTitle}
              heroSubtitle={heroSubtitle}
              heroCtaText={heroCtaText}
              primaryColor={primary}
              accentColor={accent}
              config={heroProductConfig}
              isPreview
              previewDevice={device}
            />

            <div className="p-4 grid grid-cols-2 gap-3">
              {[1, 2].map((n) => (
                <div
                  key={n}
                  className="bg-surface rounded-xl border border-border overflow-hidden p-2.5 space-y-1.5"
                >
                  <div className="h-16 rounded-lg bg-glass" />
                  <div className="text-[10px] font-semibold text-brand truncate">Sample Product</div>
                  <div className="text-[11px] font-extrabold text-brand">Rs. 4,500</div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>

      <Button
        onClick={onSave}
        loading={saving}
        disabled={saved}
        variant="primary"
        fullWidth
      >
        {saved ? "Settings Saved" : "Save Settings"}
      </Button>
    </div>
  );
}
