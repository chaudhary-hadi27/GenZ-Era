import Link from "next/link";
import type { LucideIcon } from "lucide-react";
import { ArrowDownRight, ArrowUpRight } from "lucide-react";

type MetricTone = "default" | "accent" | "success" | "warning" | "danger";

interface MetricCardProps {
  label: string;
  value: string | number;
  icon: LucideIcon;
  delta?: number | null;
  deltaLabel?: string;
  subtitle?: string;
  href?: string;
  active?: boolean;
  tone?: MetricTone;
}

const TONE_BADGE: Record<MetricTone, string> = {
  default: "bg-accent/10 text-accent",
  accent: "bg-accent/10 text-accent",
  success: "bg-success/10 text-success",
  warning: "bg-amber-500/10 text-amber-600",
  danger: "bg-danger/10 text-danger",
};

const TONE_VALUE: Record<MetricTone, string> = {
  default: "text-brand",
  accent: "text-accent",
  success: "text-success",
  warning: "text-amber-600",
  danger: "text-danger",
};

export function MetricCard({
  label,
  value,
  icon: Icon,
  delta,
  deltaLabel = "vs prev period",
  subtitle,
  href,
  active = false,
  tone = "default",
}: MetricCardProps) {
  const content = (
    <>
      <div className="flex items-center justify-between gap-2">
        <span className="text-xs text-muted font-medium truncate">{label}</span>
        <span
          className={`w-8 h-8 rounded-lg flex items-center justify-center shrink-0 ${TONE_BADGE[tone]}`}
        >
          <Icon className="w-4 h-4" strokeWidth={1.75} />
        </span>
      </div>
      <div className={`font-display font-bold text-2xl ${TONE_VALUE[tone]}`}>{value}</div>
      {subtitle && <div className="text-xs text-muted font-medium">{subtitle}</div>}
      {delta !== undefined && delta !== null && (
        <div
          className={`inline-flex items-center gap-1 text-[11px] font-semibold ${
            delta >= 0 ? "text-success" : "text-danger"
          }`}
        >
          {delta >= 0 ? (
            <ArrowUpRight className="w-3.5 h-3.5" />
          ) : (
            <ArrowDownRight className="w-3.5 h-3.5" />
          )}
          <span>
            {delta > 0 ? `+${delta}%` : `${delta}%`} {deltaLabel}
          </span>
        </div>
      )}
    </>
  );

  const cardClass = `card-sm flex flex-col justify-between gap-2 transition-all ${
    href ? "hover:border-accent/60 hover:-translate-y-0.5 cursor-pointer" : ""
  } ${active ? "border-accent ring-1 ring-accent/30 bg-accent/5" : ""}`;

  if (href) {
    return (
      <Link href={href} className={cardClass}>
        {content}
      </Link>
    );
  }

  return <div className={cardClass}>{content}</div>;
}
