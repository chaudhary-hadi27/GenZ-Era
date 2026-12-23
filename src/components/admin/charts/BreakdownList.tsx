import { formatPrice } from "@/lib/utils";

interface BreakdownItem {
  label: string;
  valuePaisa: number;
  sublabel?: string;
}

export function BreakdownList({
  title,
  items,
  emptyText = "No data yet.",
}: {
  title: string;
  items: BreakdownItem[];
  emptyText?: string;
}) {
  const max = Math.max(1, ...items.map((i) => i.valuePaisa));

  return (
    <div className="card space-y-4">
      <h2 className="font-bold text-base text-brand">{title}</h2>
      {items.length === 0 ? (
        <p className="text-xs text-muted">{emptyText}</p>
      ) : (
        <div className="space-y-3">
          {items.map((item) => {
            const pct = Math.max(4, Math.round((item.valuePaisa / max) * 100));
            return (
              <div key={item.label} className="space-y-1.5">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-semibold text-text capitalize">
                    {item.label.replace(/_/g, " ")}
                  </span>
                  <span className="font-bold text-brand">
                    {formatPrice(item.valuePaisa)}
                    {item.sublabel && (
                      <span className="text-muted font-normal ml-1.5">({item.sublabel})</span>
                    )}
                  </span>
                </div>
                <div className="h-2 rounded-full bg-glass border border-border/60 overflow-hidden">
                  <div
                    className="h-full rounded-full bg-accent transition-all"
                    style={{ width: `${pct}%` }}
                  />
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
