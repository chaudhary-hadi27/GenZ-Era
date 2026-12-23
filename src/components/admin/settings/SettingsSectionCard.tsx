import React from "react";

interface SettingsSectionCardProps {
  title: string;
  description: string;
  children: React.ReactNode;
}

export function SettingsSectionCard({
  title,
  description,
  children,
}: SettingsSectionCardProps) {
  return (
    <div className="grid lg:grid-cols-[260px_1fr] gap-4 lg:gap-8 py-6 border-b border-border/70 last:border-b-0">
      <div className="space-y-1">
        <h2 className="font-display font-bold text-sm text-brand">{title}</h2>
        <p className="text-xs text-muted leading-relaxed">{description}</p>
      </div>
      <div className="card space-y-4">{children}</div>
    </div>
  );
}
