"use client";

import { RotateCcw, Trash2, Upload } from "lucide-react";
import { Input, Textarea } from "@/components/ui/Input";
import { Button } from "@/components/ui/Button";
import { HeroBanner } from "@/components/public/HeroBanner";
import { SettingsSectionCard } from "./SettingsSectionCard";
import type { HeroProductConfig } from "./types";

interface HomepageSettingsSectionProps {
  primaryColor: string;
  accentColor: string;
  heroType: "image" | "video";
  onHeroTypeChange: (v: "image" | "video") => void;
  heroTitle: string;
  onHeroTitleChange: (v: string) => void;
  heroSubtitle: string;
  onHeroSubtitleChange: (v: string) => void;
  heroCtaText: string;
  onHeroCtaTextChange: (v: string) => void;
  heroMediaPreview: string;
  heroMediaFile: File | null;
  uploadingHeroMedia: boolean;
  onSelectHeroMedia: (file: File) => void;
  onRemoveHeroMedia: () => void;
  heroProductConfig: HeroProductConfig;
  onHeroProductConfigChange: (cfg: HeroProductConfig) => void;
  heroTestimonialText: string;
  onHeroTestimonialTextChange: (v: string) => void;
  heroTestimonialAuthor: string;
  onHeroTestimonialAuthorChange: (v: string) => void;
}

export function HomepageSettingsSection({
  primaryColor,
  accentColor,
  heroType,
  onHeroTypeChange,
  heroTitle,
  onHeroTitleChange,
  heroSubtitle,
  onHeroSubtitleChange,
  heroCtaText,
  onHeroCtaTextChange,
  heroMediaPreview,
  heroMediaFile,
  uploadingHeroMedia,
  onSelectHeroMedia,
  onRemoveHeroMedia,
  heroProductConfig,
  onHeroProductConfigChange,
  heroTestimonialText,
  onHeroTestimonialTextChange,
  heroTestimonialAuthor,
  onHeroTestimonialAuthorChange,
}: HomepageSettingsSectionProps) {
  const activeMediaUrl = heroMediaFile ? URL.createObjectURL(heroMediaFile) : heroMediaPreview;

  return (
    <div>
      <SettingsSectionCard
        title="Exact Hero Preview"
        description="This preview uses the exact production HeroBanner component so you see how your video or photo will look live."
      >
        <div className="rounded-xl overflow-hidden border border-border">
          <HeroBanner
            heroType={heroType}
            heroMediaUrl={activeMediaUrl}
            heroTitle={heroTitle}
            heroSubtitle={heroSubtitle}
            heroCtaText={heroCtaText}
            primaryColor={primaryColor}
            accentColor={accentColor}
            config={heroProductConfig}
            isPreview
            previewDevice="desktop"
          />
        </div>
      </SettingsSectionCard>

      <SettingsSectionCard
        title="Hero Copy & CTA"
        description="The headline, subheading, and primary button shown above the fold on your homepage."
      >
        <Input
          label="Hero Headline"
          value={heroTitle}
          onChange={(e) => onHeroTitleChange(e.target.value)}
          placeholder="Discover Premium Products"
        />
        <Textarea
          label="Hero Subtitle"
          value={heroSubtitle}
          onChange={(e) => onHeroSubtitleChange(e.target.value)}
          placeholder="Curated essentials delivered fast across Pakistan."
          rows={2}
        />
        <Input
          label="Primary Button Text"
          value={heroCtaText}
          onChange={(e) => onHeroCtaTextChange(e.target.value)}
          placeholder="Shop Now"
        />
      </SettingsSectionCard>

      <SettingsSectionCard
        title="Hero Media & Framing"
        description="Choose Photo or Video, upload media, and fine-tune focal point, zoom, blur, and dark overlay."
      >
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="inline-flex rounded-xl border border-border bg-glass p-1">
            {(["image", "video"] as const).map((t) => (
              <button
                key={t}
                type="button"
                onClick={() => onHeroTypeChange(t)}
                className={`px-3.5 py-1.5 rounded-lg text-xs font-bold capitalize transition-colors ${
                  heroType === t ? "bg-brand text-white" : "text-muted hover:text-text"
                }`}
              >
                {t === "image" ? "Photo" : "Video"}
              </button>
            ))}
          </div>

          <div className="flex items-center gap-2">
            <label className="btn-secondary text-xs px-3.5 py-2 cursor-pointer inline-flex items-center gap-2">
              <Upload className="w-3.5 h-3.5" />
              <span>{uploadingHeroMedia ? "Uploading…" : `Upload ${heroType === "video" ? "Video" : "Photo"}`}</span>
              <input
                type="file"
                accept={heroType === "video" ? "video/mp4,video/webm,video/quicktime" : "image/*"}
                className="hidden"
                onChange={(e) => {
                  const f = e.target.files?.[0];
                  if (f) onSelectHeroMedia(f);
                }}
              />
            </label>
            {activeMediaUrl && (
              <Button type="button" variant="ghost" size="sm" onClick={onRemoveHeroMedia}>
                <Trash2 className="w-3.5 h-3.5 text-danger" />
                <span>Remove</span>
              </Button>
            )}
          </div>
        </div>

        <div className="grid sm:grid-cols-2 gap-3 pt-2 border-t border-border">
          <Input
            label={`Horizontal Focus (${heroProductConfig.x}%)`}
            type="range"
            min="-100"
            max="100"
            step="5"
            value={String(heroProductConfig.x)}
            onChange={(e) =>
              onHeroProductConfigChange({ ...heroProductConfig, x: Number(e.target.value) })
            }
          />
          <Input
            label={`Vertical Focus (${heroProductConfig.y}%)`}
            type="range"
            min="-100"
            max="100"
            step="5"
            value={String(heroProductConfig.y)}
            onChange={(e) =>
              onHeroProductConfigChange({ ...heroProductConfig, y: Number(e.target.value) })
            }
          />
          <Input
            label={`Zoom (${heroProductConfig.scale.toFixed(1)}x)`}
            type="range"
            min="1"
            max="2"
            step="0.1"
            value={String(heroProductConfig.scale)}
            onChange={(e) =>
              onHeroProductConfigChange({ ...heroProductConfig, scale: Number(e.target.value) })
            }
          />
          <Input
            label={`Overlay Darkness (${heroProductConfig.overlayOpacity ?? 15}%)`}
            type="range"
            min="0"
            max="80"
            step="5"
            value={String(heroProductConfig.overlayOpacity ?? 15)}
            onChange={(e) =>
              onHeroProductConfigChange({
                ...heroProductConfig,
                overlayOpacity: Number(e.target.value),
              })
            }
          />
          <Input
            label={`Blur (${heroProductConfig.blur ?? 0}px)`}
            type="range"
            min="0"
            max="12"
            step="1"
            value={String(heroProductConfig.blur ?? 0)}
            onChange={(e) =>
              onHeroProductConfigChange({ ...heroProductConfig, blur: Number(e.target.value) })
            }
          />
          <div className="flex items-end pb-1">
            <Button
              type="button"
              variant="secondary"
              size="sm"
              onClick={() =>
                onHeroProductConfigChange({ scale: 1, x: 0, y: 0, blur: 0, overlayOpacity: 15 })
              }
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>Reset Framing</span>
            </Button>
          </div>
        </div>
      </SettingsSectionCard>

      <SettingsSectionCard
        title="Featured Testimonial"
        description="Social proof quote displayed in the hero section."
      >
        <Textarea
          label="Quote"
          value={heroTestimonialText}
          onChange={(e) => onHeroTestimonialTextChange(e.target.value)}
          rows={2}
        />
        <Input
          label="Author"
          value={heroTestimonialAuthor}
          onChange={(e) => onHeroTestimonialAuthorChange(e.target.value)}
          placeholder="Fatima, Karachi"
        />
      </SettingsSectionCard>
    </div>
  );
}
