"use client";

import { useState } from "react";
import { Check, Share2 } from "lucide-react";

interface CopyShareButtonProps {
  path: string;
  label?: string;
}

export function CopyShareButton({ path, label = "Copy public link" }: CopyShareButtonProps) {
  const [copied, setCopied] = useState(false);

  function handleCopy() {
    const url =
      typeof window !== "undefined" ? `${window.location.origin}${path}` : path;
    navigator.clipboard
      .writeText(url)
      .then(() => {
        setCopied(true);
        setTimeout(() => setCopied(false), 2000);
      })
      .catch(() => {});
  }

  return (
    <button
      type="button"
      onClick={handleCopy}
      title={copied ? "Link copied!" : label}
      aria-label={copied ? "Link copied" : label}
      className={`w-8 h-8 rounded-lg border flex items-center justify-center transition-colors ${
        copied
          ? "border-success/40 bg-success/10 text-success"
          : "border-border bg-surface text-muted hover:text-accent hover:border-accent/40"
      }`}
    >
      {copied ? <Check className="w-3.5 h-3.5" /> : <Share2 className="w-3.5 h-3.5" />}
    </button>
  );
}
