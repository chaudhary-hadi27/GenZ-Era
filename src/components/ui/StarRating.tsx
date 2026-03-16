import { cn } from "@/lib/utils";

interface StarRatingProps {
  rating: number;      // 0–5
  count?: number;
  size?: "sm" | "md" | "lg";
  showCount?: boolean;
  className?: string;
}

const sizeMap = { sm: "text-xs", md: "text-sm", lg: "text-base" };

export function StarRating({
  rating,
  count,
  size = "sm",
  showCount = true,
  className,
}: StarRatingProps) {
  const filled = Math.floor(rating);
  const hasHalf = rating - filled >= 0.5;

  return (
    <div className={cn("inline-flex items-center gap-1.5", className)}>
      <span className={cn("stars leading-none", sizeMap[size])}>
        {Array.from({ length: 5 }, (_, i) => {
          if (i < filled) return "★";
          if (i === filled && hasHalf) return "½";
          return "☆";
        }).join("")}
      </span>
      {showCount && count !== undefined && (
        <span className={cn("text-muted", sizeMap[size])}>
          ({count.toLocaleString()})
        </span>
      )}
    </div>
  );
}
