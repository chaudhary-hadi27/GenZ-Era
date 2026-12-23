"use client";

import Image from "next/image";
import { Plus, Trash2, Upload } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { SettingsSectionCard } from "./SettingsSectionCard";
import type { SocialLink } from "./types";

const PLATFORMS = [
  { value: "instagram", label: "Instagram" },
  { value: "facebook", label: "Facebook" },
  { value: "youtube", label: "YouTube" },
  { value: "tiktok", label: "TikTok" },
  { value: "whatsapp", label: "WhatsApp" },
  { value: "twitter", label: "Twitter / X" },
];

interface StoreSettingsSectionProps {
  name: string;
  onNameChange: (v: string) => void;
  supportEmail: string;
  onSupportEmailChange: (v: string) => void;
  logoPreview: string;
  logoFile: File | null;
  uploadingLogo: boolean;
  onSelectLogo: (file: File) => void;
  socialLinks: SocialLink[];
  onAddSocial: () => void;
  onUpdateSocial: (index: number, field: keyof SocialLink, value: string) => void;
  onRemoveSocial: (index: number) => void;
  customLinks: Array<{ label: string; url: string }>;
  onAddCustomLink: () => void;
  onUpdateCustomLink: (index: number, field: "label" | "url", value: string) => void;
  onRemoveCustomLink: (index: number) => void;
}

export function StoreSettingsSection({
  name,
  onNameChange,
  supportEmail,
  onSupportEmailChange,
  logoPreview,
  logoFile,
  uploadingLogo,
  onSelectLogo,
  socialLinks,
  onAddSocial,
  onUpdateSocial,
  onRemoveSocial,
  customLinks,
  onAddCustomLink,
  onUpdateCustomLink,
  onRemoveCustomLink,
}: StoreSettingsSectionProps) {
  return (
    <div>
      <SettingsSectionCard
        title="Store Profile"
        description="Your store name, brand logo, and customer support email shown on receipts, headers, and the Contact page."
      >
        <Input
          label="Store Name"
          value={name}
          onChange={(e) => onNameChange(e.target.value)}
          placeholder="GenZ-Era"
        />
        <Input
          label="Support Email"
          type="email"
          value={supportEmail}
          onChange={(e) => onSupportEmailChange(e.target.value)}
          placeholder="support@yourstore.pk"
          hint="Used for the Email Us button on your Contact page."
        />

        <div>
          <label className="label">Store Logo</label>
          <div className="flex items-center gap-4 mt-1">
            <div className="w-16 h-16 rounded-2xl border border-border bg-glass flex items-center justify-center overflow-hidden shrink-0">
              {logoPreview || logoFile ? (
                <Image
                  src={logoFile ? URL.createObjectURL(logoFile) : logoPreview}
                  alt="Store logo"
                  width={64}
                  height={64}
                  className="w-full h-full object-contain"
                />
              ) : (
                <span className="font-display font-bold text-xl text-brand">
                  {name.charAt(0) || "S"}
                </span>
              )}
            </div>
            <div>
              <label className="btn-secondary text-xs px-3.5 py-2 cursor-pointer inline-flex items-center gap-2">
                <Upload className="w-3.5 h-3.5" />
                <span>{uploadingLogo ? "Uploading…" : "Upload Logo"}</span>
                <input
                  type="file"
                  accept="image/*"
                  className="hidden"
                  onChange={(e) => {
                    const f = e.target.files?.[0];
                    if (f) onSelectLogo(f);
                  }}
                />
              </label>
              <p className="text-[11px] text-muted mt-1.5">PNG, JPG, or WebP. Square crops cleanly.</p>
            </div>
          </div>
        </div>
      </SettingsSectionCard>

      <SettingsSectionCard
        title="Social Links"
        description="Connect your social profiles. Active links appear in the storefront footer."
      >
        <div className="flex items-center justify-between">
          <span className="text-xs font-semibold text-muted">
            {socialLinks.length} {socialLinks.length === 1 ? "profile" : "profiles"}
          </span>
          <Button type="button" variant="secondary" size="sm" onClick={onAddSocial}>
            <Plus className="w-3.5 h-3.5" />
            <span>Add Social</span>
          </Button>
        </div>

        {socialLinks.length === 0 ? (
          <p className="text-xs text-muted py-2">No social links added yet.</p>
        ) : (
          <div className="space-y-2.5">
            {socialLinks.map((s, i) => (
              <div key={i} className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2">
                <select
                  value={s.platform}
                  onChange={(e) => onUpdateSocial(i, "platform", e.target.value)}
                  className="select sm:w-36 py-2 text-xs font-semibold"
                >
                  {PLATFORMS.map((p) => (
                    <option key={p.value} value={p.value}>
                      {p.label}
                    </option>
                  ))}
                </select>
                <input
                  value={s.url}
                  onChange={(e) => onUpdateSocial(i, "url", e.target.value)}
                  placeholder="https://instagram.com/yourstore"
                  className="input flex-1 text-xs py-2"
                />
                <button
                  type="button"
                  onClick={() => onRemoveSocial(i)}
                  aria-label="Remove social link"
                  className="p-2 rounded-lg text-muted hover:text-danger hover:bg-danger/10 transition-colors self-end sm:self-auto"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            ))}
          </div>
        )}
      </SettingsSectionCard>

      <SettingsSectionCard
        title="Footer Navigation Links"
        description="Custom policy or help links displayed in your storefront footer."
      >
        <div className="flex items-center justify-between">
          <span className="text-xs font-semibold text-muted">
            {customLinks.length} {customLinks.length === 1 ? "link" : "links"}
          </span>
          <Button type="button" variant="secondary" size="sm" onClick={onAddCustomLink}>
            <Plus className="w-3.5 h-3.5" />
            <span>Add Link</span>
          </Button>
        </div>

        {customLinks.length === 0 ? (
          <p className="text-xs text-muted py-2">No custom footer links added yet.</p>
        ) : (
          <div className="space-y-2.5">
            {customLinks.map((link, idx) => (
              <div key={idx} className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2">
                <input
                  value={link.label}
                  onChange={(e) => onUpdateCustomLink(idx, "label", e.target.value)}
                  placeholder="Label (e.g. Shipping Policy)"
                  className="input flex-1 text-xs py-2"
                />
                <input
                  value={link.url}
                  onChange={(e) => onUpdateCustomLink(idx, "url", e.target.value)}
                  placeholder="/shipping or https://..."
                  className="input flex-1 text-xs py-2"
                />
                <button
                  type="button"
                  onClick={() => onRemoveCustomLink(idx)}
                  aria-label="Remove footer link"
                  className="p-2 rounded-lg text-muted hover:text-danger hover:bg-danger/10 transition-colors self-end sm:self-auto"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            ))}
          </div>
        )}
      </SettingsSectionCard>
    </div>
  );
}
