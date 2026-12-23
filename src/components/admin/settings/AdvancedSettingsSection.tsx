"use client";

import { cn } from "@/lib/utils";
import { Input } from "@/components/ui/Input";
import { SettingsSectionCard } from "./SettingsSectionCard";
import { SettingsDangerTab } from "./SettingsDangerTab";
import type { TrashData } from "./types";

interface AdvancedSettingsSectionProps {
  pwaEnabled: boolean;
  onTogglePwa: () => void;
  pwaInstallDelaySec: string;
  onPwaDelayChange: (v: string) => void;
  reviewModeration: boolean;
  onToggleReviewModeration: () => void;
  loadingTrash: boolean;
  trashData: TrashData | null;
  trashActing: string | null;
  onRestoreTrash: (id: string, type: string) => void;
  onPermanentDeleteTrash: (id: string, type: string) => void;
}

export function AdvancedSettingsSection({
  pwaEnabled,
  onTogglePwa,
  pwaInstallDelaySec,
  onPwaDelayChange,
  reviewModeration,
  onToggleReviewModeration,
  loadingTrash,
  trashData,
  trashActing,
  onRestoreTrash,
  onPermanentDeleteTrash,
}: AdvancedSettingsSectionProps) {
  return (
    <div>
      <SettingsSectionCard
        title="PWA & Moderation"
        description="Configure app install prompt timing and whether customer reviews require admin approval."
      >
        <div className="flex items-center justify-between p-4 bg-glass rounded-xl border border-border">
          <div>
            <div className="text-sm font-bold text-text">PWA Install Popup</div>
            <div className="text-xs text-muted mt-0.5">
              Prompt mobile visitors to install your store app
            </div>
          </div>
          <button
            type="button"
            onClick={onTogglePwa}
            className={cn("toggle", pwaEnabled && "on")}
            aria-label="Toggle PWA popup"
          >
            <div className="toggle-knob" />
          </button>
        </div>

        {pwaEnabled && (
          <Input
            label="Install Popup Delay (seconds)"
            type="number"
            min={0}
            max={120}
            value={pwaInstallDelaySec}
            onChange={(e) => onPwaDelayChange(e.target.value)}
            hint="Delay before showing the PWA install prompt (0–120 seconds)."
          />
        )}

        <div className="flex items-center justify-between p-4 bg-glass rounded-xl border border-border">
          <div>
            <div className="text-sm font-bold text-text">Review Moderation</div>
            <div className="text-xs text-muted mt-0.5">
              When ON, new customer reviews wait for approval before appearing publicly.
            </div>
          </div>
          <button
            type="button"
            onClick={onToggleReviewModeration}
            className={cn("toggle", reviewModeration && "on")}
            aria-label="Toggle Review Moderation"
          >
            <div className="toggle-knob" />
          </button>
        </div>
      </SettingsSectionCard>

      <SettingsSectionCard
        title="Trash & Recovery"
        description="Restore soft-deleted products, categories, deals, coupons, or orders. Orders are never permanently deleted."
      >
        <SettingsDangerTab
          loadingTrash={loadingTrash}
          trashData={trashData}
          trashActing={trashActing}
          onRestore={onRestoreTrash}
          onPermanentDelete={onPermanentDeleteTrash}
        />
      </SettingsSectionCard>
    </div>
  );
}
