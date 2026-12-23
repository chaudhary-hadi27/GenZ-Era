"use client";

import { useState, useEffect } from "react";
import dynamic from "next/dynamic";
import { useRouter } from "next/navigation";
import {
  CreditCard,
  Crown,
  Eye,
  EyeOff,
  LayoutTemplate,
  Palette,
  SlidersHorizontal,
  Store,
  type LucideIcon,
} from "lucide-react";
import type { BrandSettings } from "@/lib/db/schema";
import { uploadFile } from "@/lib/upload-client";
import { resolveMembershipPricing, type MembershipPricingTier } from "@/lib/membership";
import { Button } from "@/components/ui/Button";
import { PageHeader } from "@/components/admin/ui/PageHeader";
import { StickyFormFooter } from "@/components/admin/ui/StickyFormFooter";

const LogoCropModal = dynamic(
  () => import("@/components/admin/LogoCropModal").then((m) => m.LogoCropModal),
  { ssr: false }
);
import { StoreSettingsSection } from "./settings/StoreSettingsSection";
import { AppearanceSettingsSection } from "./settings/AppearanceSettingsSection";
import { HomepageSettingsSection } from "./settings/HomepageSettingsSection";
import { PaymentsShippingSection } from "./settings/PaymentsShippingSection";
import { MembershipSettingsSection } from "./settings/MembershipSettingsSection";
import { AdvancedSettingsSection } from "./settings/AdvancedSettingsSection";
import { SettingsLivePreview } from "./settings/SettingsLivePreview";
import type {
  HeroProductConfig,
  HeroTestimonial,
  PaymentCredential,
  SocialLink,
  TrashData,
} from "./settings/types";

type SettingsTab = "store" | "appearance" | "homepage" | "payments" | "membership" | "advanced";

const SETTINGS_TABS: Array<{ id: SettingsTab; label: string; icon: LucideIcon }> = [
  { id: "store", label: "Store", icon: Store },
  { id: "appearance", label: "Appearance", icon: Palette },
  { id: "homepage", label: "Homepage", icon: LayoutTemplate },
  { id: "payments", label: "Payments & Shipping", icon: CreditCard },
  { id: "membership", label: "Membership", icon: Crown },
  { id: "advanced", label: "Advanced", icon: SlidersHorizontal },
];

export function SettingsClient({
  initialSettings,
  initialTab,
}: {
  initialSettings: BrandSettings;
  initialTab?: string;
}) {
  const router = useRouter();
  const validTab = SETTINGS_TABS.some((t) => t.id === initialTab)
    ? (initialTab as SettingsTab)
    : "store";
  const [activeTab, setActiveTab] = useState<SettingsTab>(validTab);
  const [showPreview, setShowPreview] = useState(false);

  // Store
  const [name, setName] = useState(initialSettings.name);
  const [supportEmail, setSupportEmail] = useState(initialSettings.supportEmail ?? "");
  const [logoFile, setLogoFile] = useState<File | null>(null);
  const [logoPreview, setLogoPreview] = useState(initialSettings.logoUrl ?? "");
  const [uploadingLogo, setUploadingLogo] = useState(false);
  const [showLogoCrop, setShowLogoCrop] = useState(false);
  const [rawLogoFile, setRawLogoFile] = useState<File | null>(null);
  const [socialLinks, setSocialLinks] = useState<SocialLink[]>(
    (initialSettings.socialLinks as SocialLink[]) ?? []
  );
  const [customLinks, setCustomLinks] = useState<Array<{ label: string; url: string }>>(
    (initialSettings.customLinks as Array<{ label: string; url: string }>) ?? []
  );

  // Appearance
  const [theme, setTheme] = useState(initialSettings.theme ?? "light");
  const [primary, setPrimary] = useState(initialSettings.primaryColor);
  const [accent, setAccent] = useState(initialSettings.accentColor);
  const [fontFamily, setFontFamily] = useState(initialSettings.fontFamily || "jakarta");
  const [headerBgColor, setHeaderBgColor] = useState(initialSettings.headerBgColor ?? "#ffffff");
  const [headerTextColor, setHeaderTextColor] = useState(initialSettings.headerTextColor ?? "#020617");
  const [footerBgColor, setFooterBgColor] = useState(initialSettings.footerBgColor ?? "#ffffff");
  const [footerTextColor, setFooterTextColor] = useState(initialSettings.footerTextColor ?? "#64748b");
  const [buttonBgColor, setButtonBgColor] = useState(initialSettings.buttonBgColor ?? "#e94560");
  const [buttonTextColor, setButtonTextColor] = useState(initialSettings.buttonTextColor ?? "#ffffff");

  // Homepage
  const [heroType, setHeroType] = useState<"image" | "video">(initialSettings.heroType ?? "image");
  const [heroTitle, setHeroTitle] = useState(initialSettings.heroTitle ?? "");
  const [heroSubtitle, setHeroSubtitle] = useState(initialSettings.heroSubtitle ?? "");
  const [heroCtaText, setHeroCtaText] = useState(initialSettings.heroCtaText ?? "Shop Now");
  const [heroMediaPreview, setHeroMediaPreview] = useState(initialSettings.heroMediaUrl ?? "");
  const [heroMediaFile, setHeroMediaFile] = useState<File | null>(null);
  const [uploadingHeroMedia, setUploadingHeroMedia] = useState(false);
  const [heroProductConfig, setHeroProductConfig] = useState<HeroProductConfig>(
    (initialSettings.heroProductConfig as HeroProductConfig | null) ?? {
      scale: 1,
      x: 0,
      y: 0,
      blur: 0,
    }
  );
  const [heroTestimonialText, setHeroTestimonialText] = useState(
    (initialSettings.heroTestimonial as HeroTestimonial | null)?.text ?? ""
  );
  const [heroTestimonialAuthor, setHeroTestimonialAuthor] = useState(
    (initialSettings.heroTestimonial as HeroTestimonial | null)?.author ?? ""
  );

  // Payments & Shipping
  const [freeShipping, setFreeShipping] = useState(String(initialSettings.freeShippingThreshold));
  const [deliveryFee, setDeliveryFee] = useState(String(initialSettings.deliveryFee ?? 0));
  const [paymentCredentials, setPaymentCredentials] = useState<PaymentCredential[]>(
    (initialSettings.paymentCredentials as PaymentCredential[]) ?? []
  );
  const [whatsappNumber, setWhatsappNumber] = useState(initialSettings.whatsappNumber ?? "");
  const [whatsappGroupLink, setWhatsappGroupLink] = useState(
    initialSettings.whatsappGroupLink ?? ""
  );

  // Membership
  const [membershipPricing, setMembershipPricing] = useState<MembershipPricingTier[]>(() =>
    resolveMembershipPricing(initialSettings.membershipPricing, initialSettings.membershipFee)
  );

  // Advanced
  const [pwaEnabled, setPwaEnabled] = useState(initialSettings.pwaEnabled);
  const [pwaInstallDelaySec, setPwaInstallDelaySec] = useState(
    String(initialSettings.pwaInstallDelaySec ?? 8)
  );
  const [reviewModeration, setReviewModeration] = useState(
    initialSettings.reviewModerationEnabled !== false
  );

  // Trash
  const [trashData, setTrashData] = useState<TrashData | null>(null);
  const [loadingTrash, setLoadingTrash] = useState(false);
  const [trashActing, setTrashActing] = useState<string | null>(null);

  // Save status
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);

  useEffect(() => {
    if (activeTab === "advanced" && !trashData) {
      fetchTrash();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeTab]);

  function selectTab(tab: SettingsTab) {
    setActiveTab(tab);
    router.replace(`/admin/settings?tab=${tab}`, { scroll: false });
  }

  function fetchTrash() {
    setLoadingTrash(true);
    fetch("/api/admin/trash")
      .then((r) => r.json())
      .then((data: TrashData) => setTrashData(data))
      .finally(() => setLoadingTrash(false));
  }

  async function handleRestoreTrash(id: string, type: string) {
    if (!confirm("Restore this item?")) return;
    setTrashActing(id);
    await fetch("/api/admin/trash", {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id, type }),
    });
    fetchTrash();
    setTrashActing(null);
  }

  async function handlePermanentDeleteTrash(id: string, type: string) {
    if (!confirm("Permanently delete this item? This cannot be undone.")) return;
    setTrashActing(id);
    await fetch("/api/admin/trash", {
      method: "DELETE",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id, type }),
    });
    fetchTrash();
    setTrashActing(null);
  }

  function handleThemeChange(val: string) {
    setTheme(val);
    if (val === "light") {
      setPrimary("#0f172a");
      setAccent("#4f46e5");
    } else if (val === "dark") {
      setPrimary("#ffffff");
      setAccent("#3b82f6");
    } else if (val === "midnight") {
      setPrimary("#e2e8f0");
      setAccent("#818cf8");
    } else if (val === "warm") {
      setPrimary("#431407");
      setAccent("#ea580c");
    } else if (val === "ocean") {
      setPrimary("#c8ddf0");
      setAccent("#38bdf8");
    } else if (val === "forest") {
      setPrimary("#d4e8d0");
      setAccent("#4ade80");
    }
  }

  async function uploadLogo(file: File) {
    setUploadingLogo(true);
    try {
      const data = await uploadFile(file, "brand");
      setLogoPreview(data.url);
      return data;
    } catch {
      return null;
    } finally {
      setUploadingLogo(false);
    }
  }

  async function uploadHeroMedia(file: File) {
    setUploadingHeroMedia(true);
    try {
      const data = await uploadFile(file, file.type.startsWith("video") ? "video" : "brand");
      setHeroMediaPreview(data.url);
      return data;
    } catch {
      return null;
    } finally {
      setUploadingHeroMedia(false);
    }
  }

  async function save() {
    setSaving(true);
    setSaveError(null);
    setSaved(false);
    try {
      let logoUrl = initialSettings.logoUrl;
      let logoPublicId = initialSettings.logoPublicId;
      let heroMediaUrl: string | null = heroMediaPreview || null;
      let heroMediaPublicId = heroMediaPreview ? initialSettings.heroMediaPublicId : null;

      if (logoFile) {
        const uploaded = await uploadLogo(logoFile);
        if (uploaded) {
          logoUrl = uploaded.url;
          logoPublicId = uploaded.publicId;
        }
      }

      if (heroMediaFile) {
        const uploaded = await uploadHeroMedia(heroMediaFile);
        if (uploaded) {
          heroMediaUrl = uploaded.url;
          heroMediaPublicId = uploaded.publicId;
        }
      }

      const oneMonth = membershipPricing.find((t) => t.months === 1) ?? membershipPricing[0];

      const res = await fetch("/api/settings", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name,
          supportEmail: supportEmail.trim() || null,
          primaryColor: primary,
          accentColor: accent,
          fontFamily,
          theme,
          headerBgColor,
          headerTextColor,
          footerBgColor,
          footerTextColor,
          buttonBgColor,
          buttonTextColor,
          heroType,
          heroTitle,
          heroSubtitle,
          heroCtaText,
          heroProductConfig,
          heroTestimonial: {
            text: heroTestimonialText,
            author: heroTestimonialAuthor,
            rating: 5,
          },
          freeShippingThreshold: Math.max(0, Number(freeShipping) || 0),
          deliveryFee: Math.max(0, Number(deliveryFee) || 0),
          paymentCredentials,
          whatsappNumber,
          whatsappGroupLink,
          socialLinks,
          customLinks: customLinks.filter((l) => l.label.trim() && l.url.trim()),
          pwaEnabled,
          pwaInstallDelaySec: Math.max(0, Math.min(120, Number(pwaInstallDelaySec) || 8)),
          reviewModerationEnabled: reviewModeration,
          membershipPricing,
          membershipFee: oneMonth?.price ?? 999,
          ...(logoUrl ? { logoUrl, logoPublicId } : {}),
          heroMediaUrl: heroMediaUrl || null,
          heroMediaPublicId: heroMediaUrl ? heroMediaPublicId : null,
        }),
      });

      if (!res.ok) {
        const err = (await res.json().catch(() => ({}))) as { error?: string };
        setSaveError(err.error || "Failed to save settings");
        return;
      }

      setSaved(true);
      router.refresh();
      setTimeout(() => setSaved(false), 2500);
    } catch {
      setSaveError("Network error while saving settings");
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="p-4 md:p-6 lg:p-8 max-w-7xl mx-auto">
      {showLogoCrop && rawLogoFile && (
        <LogoCropModal
          file={rawLogoFile}
          onCrop={(croppedFile) => {
            setLogoFile(croppedFile);
            setLogoPreview(URL.createObjectURL(croppedFile));
            setShowLogoCrop(false);
          }}
          onCancel={() => setShowLogoCrop(false)}
        />
      )}

      <PageHeader
        title="Settings"
        description="Manage your store identity, appearance, payments, membership, and advanced controls"
        actions={
          <Button
            type="button"
            variant="secondary"
            size="sm"
            onClick={() => setShowPreview((p) => !p)}
          >
            {showPreview ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
            <span>{showPreview ? "Hide Preview" : "Preview Storefront"}</span>
          </Button>
        }
      />

      <div
        className={
          showPreview ? "grid lg:grid-cols-[1fr_340px] gap-8 items-start" : "space-y-6"
        }
      >
        <div className="min-w-0">
          {/* Clean Section Navigation */}
          <div className="flex gap-1.5 overflow-x-auto pb-3 border-b border-border scrollbar-none">
            {SETTINGS_TABS.map((t) => {
              const Icon = t.icon;
              const active = activeTab === t.id;
              return (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => selectTab(t.id)}
                  className={`inline-flex items-center gap-2 px-3.5 py-2 rounded-xl text-xs font-bold whitespace-nowrap transition-colors ${
                    active
                      ? "bg-brand text-white shadow-sm"
                      : "bg-glass text-muted hover:text-text border border-border/60"
                  }`}
                >
                  <Icon className="w-3.5 h-3.5" strokeWidth={1.85} />
                  <span>{t.label}</span>
                </button>
              );
            })}
          </div>

          {activeTab === "store" && (
            <StoreSettingsSection
              name={name}
              onNameChange={setName}
              supportEmail={supportEmail}
              onSupportEmailChange={setSupportEmail}
              logoPreview={logoPreview}
              logoFile={logoFile}
              uploadingLogo={uploadingLogo}
              onSelectLogo={(f) => {
                setRawLogoFile(f);
                setShowLogoCrop(true);
              }}
              socialLinks={socialLinks}
              onAddSocial={() =>
                setSocialLinks((prev) => [...prev, { platform: "instagram", url: "", label: "" }])
              }
              onUpdateSocial={(i, field, val) =>
                setSocialLinks((prev) =>
                  prev.map((s, idx) => (idx === i ? { ...s, [field]: val } : s))
                )
              }
              onRemoveSocial={(i) =>
                setSocialLinks((prev) => prev.filter((_, idx) => idx !== i))
              }
              customLinks={customLinks}
              onAddCustomLink={() =>
                setCustomLinks((prev) => [...prev, { label: "", url: "" }])
              }
              onUpdateCustomLink={(idx, field, val) =>
                setCustomLinks((prev) =>
                  prev.map((item, i) => (i === idx ? { ...item, [field]: val } : item))
                )
              }
              onRemoveCustomLink={(idx) =>
                setCustomLinks((prev) => prev.filter((_, i) => i !== idx))
              }
            />
          )}

          {activeTab === "appearance" && (
            <AppearanceSettingsSection
              theme={theme}
              onThemeChange={handleThemeChange}
              primary={primary}
              onPrimaryChange={setPrimary}
              accent={accent}
              onAccentChange={setAccent}
              fontFamily={fontFamily}
              onFontFamilyChange={setFontFamily}
              headerBgColor={headerBgColor}
              onHeaderBgColorChange={setHeaderBgColor}
              headerTextColor={headerTextColor}
              onHeaderTextColorChange={setHeaderTextColor}
              footerBgColor={footerBgColor}
              onFooterBgColorChange={setFooterBgColor}
              footerTextColor={footerTextColor}
              onFooterTextColorChange={setFooterTextColor}
              buttonBgColor={buttonBgColor}
              onButtonBgColorChange={setButtonBgColor}
              buttonTextColor={buttonTextColor}
              onButtonTextColorChange={setButtonTextColor}
            />
          )}

          {activeTab === "homepage" && (
            <HomepageSettingsSection
              primaryColor={primary}
              accentColor={accent}
              heroType={heroType}
              onHeroTypeChange={setHeroType}
              heroTitle={heroTitle}
              onHeroTitleChange={setHeroTitle}
              heroSubtitle={heroSubtitle}
              onHeroSubtitleChange={setHeroSubtitle}
              heroCtaText={heroCtaText}
              onHeroCtaTextChange={setHeroCtaText}
              heroMediaPreview={heroMediaPreview}
              heroMediaFile={heroMediaFile}
              uploadingHeroMedia={uploadingHeroMedia}
              onSelectHeroMedia={(f) => {
                setHeroMediaFile(f);
                setHeroMediaPreview(URL.createObjectURL(f));
              }}
              onRemoveHeroMedia={() => {
                setHeroMediaFile(null);
                setHeroMediaPreview("");
              }}
              heroProductConfig={heroProductConfig}
              onHeroProductConfigChange={setHeroProductConfig}
              heroTestimonialText={heroTestimonialText}
              onHeroTestimonialTextChange={setHeroTestimonialText}
              heroTestimonialAuthor={heroTestimonialAuthor}
              onHeroTestimonialAuthorChange={setHeroTestimonialAuthor}
            />
          )}

          {activeTab === "payments" && (
            <PaymentsShippingSection
              freeShipping={freeShipping}
              onFreeShippingChange={setFreeShipping}
              deliveryFee={deliveryFee}
              onDeliveryFeeChange={setDeliveryFee}
              paymentCredentials={paymentCredentials}
              onAddCredential={() =>
                setPaymentCredentials((prev) => [
                  ...prev,
                  { platform: "JazzCash", accountNumber: "", accountName: "" },
                ])
              }
              onUpdateCredential={(i, field, val) =>
                setPaymentCredentials((prev) =>
                  prev.map((item, idx) => (idx === i ? { ...item, [field]: val } : item))
                )
              }
              onRemoveCredential={(i) =>
                setPaymentCredentials((prev) => prev.filter((_, idx) => idx !== i))
              }
              whatsappNumber={whatsappNumber}
              onWhatsappNumberChange={setWhatsappNumber}
              whatsappGroupLink={whatsappGroupLink}
              onWhatsappGroupLinkChange={setWhatsappGroupLink}
            />
          )}

          {activeTab === "membership" && (
            <MembershipSettingsSection
              pricing={membershipPricing}
              onChange={setMembershipPricing}
            />
          )}

          {activeTab === "advanced" && (
            <AdvancedSettingsSection
              pwaEnabled={pwaEnabled}
              onTogglePwa={() => setPwaEnabled((v) => !v)}
              pwaInstallDelaySec={pwaInstallDelaySec}
              onPwaDelayChange={setPwaInstallDelaySec}
              reviewModeration={reviewModeration}
              onToggleReviewModeration={() => setReviewModeration((v) => !v)}
              loadingTrash={loadingTrash}
              trashData={trashData}
              trashActing={trashActing}
              onRestoreTrash={handleRestoreTrash}
              onPermanentDeleteTrash={handlePermanentDeleteTrash}
            />
          )}

          <StickyFormFooter
            saving={saving}
            saved={saved}
            error={saveError}
            saveLabel="Save Settings"
            savedLabel="Settings Saved"
            onSave={save}
          />
        </div>

        {showPreview && (
          <SettingsLivePreview
            name={name}
            primary={primary}
            accent={accent}
            logoPreview={logoPreview}
            logoFile={logoFile}
            heroType={heroType}
            heroMediaPreview={heroMediaPreview}
            heroMediaFile={heroMediaFile}
            heroProductConfig={heroProductConfig}
            heroTitle={heroTitle}
            heroSubtitle={heroSubtitle}
            heroCtaText={heroCtaText}
            socialLinks={socialLinks}
            saving={saving}
            saved={saved}
            onSave={save}
          />
        )}
      </div>
    </div>
  );
}
