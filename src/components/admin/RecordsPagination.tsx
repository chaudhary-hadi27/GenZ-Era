"use client";

import { useRouter, useSearchParams } from "next/navigation";
import { Button } from "@/components/ui/Button";

interface RecordsPaginationProps {
  page: number;
  pageSize: number;
  totalCount: number;
}

export function RecordsPagination({
  page,
  pageSize,
  totalCount,
}: RecordsPaginationProps) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const totalPages = Math.max(1, Math.ceil(totalCount / pageSize));

  if (totalCount <= pageSize && page === 1) return null;

  function goToPage(nextPage: number) {
    const params = new URLSearchParams(searchParams.toString());
    params.set("page", String(nextPage));
    router.push(`?${params.toString()}`, { scroll: false });
  }

  return (
    <div className="flex items-center justify-between px-5 py-3.5 border-t border-border bg-surface text-xs">
      <span className="text-muted">
        Page <strong className="text-text">{page}</strong> of{" "}
        <strong className="text-text">{totalPages}</strong> ({totalCount} orders)
      </span>
      <div className="flex items-center gap-2">
        <Button
          type="button"
          variant="secondary"
          size="sm"
          disabled={page <= 1}
          onClick={() => goToPage(page - 1)}
        >
          ← Prev
        </Button>
        <Button
          type="button"
          variant="secondary"
          size="sm"
          disabled={page >= totalPages}
          onClick={() => goToPage(page + 1)}
        >
          Next →
        </Button>
      </div>
    </div>
  );
}
