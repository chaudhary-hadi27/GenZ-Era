"use client";

import { Download } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { buildSalesCsv, type DailySalesPoint } from "@/lib/reports";

export function ExportReportButton({
  points,
  days,
}: {
  points: DailySalesPoint[];
  days: number;
}) {
  function handleExport() {
    const csv = buildSalesCsv(points);
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `genz-era-sales-${days}d.csv`;
    a.click();
    URL.revokeObjectURL(url);
  }

  return (
    <Button type="button" variant="secondary" size="sm" onClick={handleExport}>
      <Download className="w-4 h-4" strokeWidth={1.75} />
      <span>Export CSV</span>
    </Button>
  );
}
