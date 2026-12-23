"use client";

import React from "react";
import { AlertTriangle, Inbox } from "lucide-react";
import { Button } from "@/components/ui/Button";

interface StateBoundaryProps {
  loading?: boolean;
  error?: string | null;
  empty?: boolean;
  emptyIcon?: React.ReactNode;
  emptyTitle?: string;
  emptyDescription?: string;
  onRetry?: () => void;
  action?: React.ReactNode;
  children: React.ReactNode;
}

export function StateBoundary({
  loading,
  error,
  empty,
  emptyIcon,
  emptyTitle = "Nothing here yet",
  emptyDescription,
  onRetry,
  action,
  children,
}: StateBoundaryProps) {
  if (loading) {
    return (
      <div className="card p-8 space-y-3 animate-pulse">
        <div className="h-4 bg-border/60 rounded w-1/3" />
        <div className="h-10 bg-border/40 rounded w-full" />
        <div className="h-10 bg-border/40 rounded w-full" />
        <div className="h-10 bg-border/40 rounded w-2/3" />
      </div>
    );
  }

  if (error) {
    return (
      <div className="card p-8 text-center border-danger/30 bg-danger/5">
        <AlertTriangle className="w-8 h-8 text-danger mx-auto mb-2" />
        <p className="font-bold text-danger text-sm mb-1">Could not load data</p>
        <p className="text-xs text-muted mb-4">{error}</p>
        {onRetry && (
          <Button type="button" variant="secondary" size="sm" onClick={onRetry}>
            Try Again
          </Button>
        )}
      </div>
    );
  }

  if (empty) {
    return (
      <div className="card p-10 text-center border-dashed">
        <div className="mb-3 opacity-80 flex justify-center text-muted">
          {emptyIcon ?? <Inbox className="w-9 h-9" />}
        </div>
        <p className="font-bold text-base text-brand mb-1">{emptyTitle}</p>
        {emptyDescription && <p className="text-xs text-muted mb-4 max-w-sm mx-auto">{emptyDescription}</p>}
        {action}
      </div>
    );
  }

  return <>{children}</>;
}
