"use client";

import { AlertTriangle, CheckCircle2, Save } from "lucide-react";
import { Button } from "@/components/ui/Button";

interface StickyFormFooterProps {
  saving?: boolean;
  saved?: boolean;
  error?: string | null;
  saveLabel?: string;
  savedLabel?: string;
  onSave?: () => void;
  onCancel?: () => void;
  type?: "button" | "submit";
}

export function StickyFormFooter({
  saving,
  saved,
  error,
  saveLabel = "Save Changes",
  savedLabel = "Saved",
  onSave,
  onCancel,
  type = "button",
}: StickyFormFooterProps) {
  return (
    <div className="sticky bottom-0 z-20 mt-6 bg-surface/95 backdrop-blur-sm border-t border-border py-3 px-4 -mx-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
      <div className="text-xs min-h-[1rem]">
        {error && (
          <span className="inline-flex items-center gap-1.5 text-danger font-semibold">
            <AlertTriangle className="w-3.5 h-3.5" />
            {error}
          </span>
        )}
        {!error && saved && (
          <span className="inline-flex items-center gap-1.5 text-success font-semibold">
            <CheckCircle2 className="w-3.5 h-3.5" />
            {savedLabel}
          </span>
        )}
      </div>
      <div className="flex items-center gap-2 justify-end">
        {onCancel && (
          <Button type="button" variant="secondary" size="sm" onClick={onCancel}>
            Cancel
          </Button>
        )}
        <Button
          type={type}
          variant="primary"
          size="sm"
          loading={saving}
          onClick={type === "button" ? onSave : undefined}
        >
          {saved ? (
            <>
              <CheckCircle2 className="w-4 h-4" />
              <span>{savedLabel}</span>
            </>
          ) : (
            <>
              <Save className="w-4 h-4" />
              <span>{saveLabel}</span>
            </>
          )}
        </Button>
      </div>
    </div>
  );
}
