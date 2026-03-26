import { cn, formatDate } from "@/lib/utils";

interface OrderStatusTimelineProps {
  status: string;
  createdAt: string | Date;
  shippedAt?: string | Date | null;
  deliveredAt?: string | Date | null;
  className?: string;
}

const steps = [
  { id: "pending", label: "Pending" },
  { id: "confirmed", label: "Confirmed" },
  { id: "processing", label: "Processing" },
  { id: "shipped", label: "Shipped" },
  { id: "delivered", label: "Delivered" },
];

export function OrderStatusTimeline({
  status,
  createdAt,
  shippedAt,
  deliveredAt,
  className,
}: OrderStatusTimelineProps) {
  if (status === "cancelled") {
    return (
      <div className={cn("p-4 bg-red-50 text-red-600 rounded-xl border border-red-200 flex items-center gap-3", className)}>
        <span className="text-xl">❌</span>
        <div>
          <h4 className="font-bold text-sm">Order Cancelled</h4>
          <p className="text-xs">This order has been cancelled and will not be processed.</p>
        </div>
      </div>
    );
  }

  const currentIndex = steps.findIndex((s) => s.id === status);
  const activeIndex = currentIndex === -1 ? 0 : currentIndex;

  return (
    <div className={cn("relative", className)}>
      <div className="absolute top-4 left-4 right-4 h-1 bg-surface rounded-full overflow-hidden">
        <div 
          className="h-full bg-accent transition-all duration-500 ease-out"
          style={{ width: `${(activeIndex / (steps.length - 1)) * 100}%` }}
        />
      </div>

      <div className="relative flex justify-between">
        {steps.map((step, index) => {
          const isCompleted = index <= activeIndex;
          const isCurrent = index === activeIndex;

          let dateStr = "";
          if (step.id === "pending" || step.id === "confirmed" || step.id === "processing") {
            if (isCompleted) dateStr = formatDate(createdAt);
          } else if (step.id === "shipped" && shippedAt && isCompleted) {
            dateStr = formatDate(shippedAt);
          } else if (step.id === "delivered" && deliveredAt && isCompleted) {
            dateStr = formatDate(deliveredAt);
          }

          return (
            <div key={step.id} className="flex flex-col items-center flex-1 z-10">
              <div 
                className={cn(
                  "w-8 h-8 rounded-full flex items-center justify-center text-sm font-bold transition-colors shadow-sm",
                  isCompleted ? "bg-accent text-on-accent" : "bg-glass text-muted border border-border"
                )}
              >
                {isCompleted ? "✓" : index + 1}
              </div>
              <div className="mt-2 text-center">
                <p className={cn(
                  "text-xs font-bold leading-none mb-1",
                  isCurrent ? "text-accent" : isCompleted ? "text-main" : "text-muted"
                )}>
                  {step.label}
                </p>
                {dateStr && (
                  <p className="text-[10px] text-muted">{dateStr.split(",")[0]}</p>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
