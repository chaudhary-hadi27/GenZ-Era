import { cn } from "@/lib/utils";

interface SkeletonProps {
  className?: string;
  /** Renders a circle instead of a rounded rectangle — use for avatars/icons. */
  circle?: boolean;
}

/**
 * Single source of truth for loading placeholders.
 * Uses the shared --dur-slow / shimmer animation instead of each caller
 * hand-rolling its own animate-pulse block with slightly different sizing.
 */
export function Skeleton({ className, circle = false }: SkeletonProps) {
  return (
    <div
      className={cn(
        "animate-pulse bg-surface",
        circle ? "rounded-full" : "rounded-xl",
        className
      )}
      aria-hidden="true"
    />
  );
}

/** Common shape: a product/media card while its data is loading. */
export function SkeletonCard({ className }: { className?: string }) {
  return (
    <div className={cn("card p-3 space-y-3", className)}>
      <Skeleton className="w-full aspect-square" />
      <Skeleton className="h-4 w-3/4" />
      <Skeleton className="h-4 w-1/3" />
    </div>
  );
}

/** Common shape: a row of product cards while a section streams in. */
export function SkeletonRow({ count = 4, className }: { count?: number; className?: string }) {
  return (
    <div className={cn("grid grid-cols-2 sm:grid-cols-4 gap-4", className)}>
      {Array.from({ length: count }).map((_, i) => (
        <SkeletonCard key={i} />
      ))}
    </div>
  );
}
