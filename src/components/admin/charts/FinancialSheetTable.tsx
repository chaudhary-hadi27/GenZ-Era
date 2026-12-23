"use client";

import { FileSpreadsheet } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { formatPrice } from "@/lib/utils";
import { buildFinancialCsv, type FinancialSheetRow } from "@/lib/reports";

interface FinancialSheetTableProps {
  rows: FinancialSheetRow[];
  summary: {
    grossSalesPaisa: number;
    deliveryFeesPaisa: number;
    discountsPaisa: number;
  };
  days: number;
}

export function FinancialSheetTable({
  rows,
  summary,
  days,
}: FinancialSheetTableProps) {
  const totalEstimatedCostPaisa = rows.reduce(
    (s, r) => s + (r.costPriceInPaisa ?? 0) * r.totalSales,
    0
  );
  const totalEstimatedProfitPaisa = rows.reduce(
    (s, r) =>
      s +
      (r.costPriceInPaisa !== null ? (r.priceInPaisa - r.costPriceInPaisa) * r.totalSales : 0),
    0
  );

  function handleDownloadExcel() {
    const csv = buildFinancialCsv(rows);
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `genz-era-financial-sheet-${days}d.csv`;
    a.click();
    URL.revokeObjectURL(url);
  }

  return (
    <div className="card p-0 overflow-hidden">
      <div className="px-5 py-4 border-b border-border flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="font-bold text-base text-brand">
            Simple Financial &amp; Stock Sheet
          </h2>
          <p className="text-xs text-muted mt-0.5">
            Plain-number ledger of buying cost, selling price, delivery fees, profit, and stock left
          </p>
        </div>
        <Button type="button" variant="secondary" size="sm" onClick={handleDownloadExcel}>
          <FileSpreadsheet className="w-4 h-4" />
          <span>Download Excel (CSV)</span>
        </Button>
      </div>

      {/* Plain-language summary strip */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3 p-4 bg-glass border-b border-border text-xs">
        <div>
          <div className="text-muted">Total Sales ({days}d)</div>
          <div className="font-display font-bold text-base text-brand mt-0.5">
            {formatPrice(summary.grossSalesPaisa)}
          </div>
        </div>
        <div>
          <div className="text-muted">Delivery Fees ({days}d)</div>
          <div className="font-display font-bold text-base text-brand mt-0.5">
            {formatPrice(summary.deliveryFeesPaisa)}
          </div>
        </div>
        <div>
          <div className="text-muted">Product Cost (All Sold)</div>
          <div className="font-display font-bold text-base text-brand mt-0.5">
            {formatPrice(totalEstimatedCostPaisa)}
          </div>
        </div>
        <div>
          <div className="text-muted">Est. Product Profit</div>
          <div className="font-display font-bold text-base text-success mt-0.5">
            {formatPrice(totalEstimatedProfitPaisa)}
          </div>
        </div>
      </div>

      <div className="overflow-x-auto">
        <table className="data-table">
          <thead>
            <tr>
              <th>Product</th>
              <th>Buy Price (Cost)</th>
              <th>Sell Price</th>
              <th>Profit / Unit</th>
              <th>Sold</th>
              <th>Stock Left</th>
              <th>Total Revenue</th>
              <th>Est. Profit</th>
            </tr>
          </thead>
          <tbody>
            {rows.length === 0 ? (
              <tr>
                <td colSpan={8} className="text-center py-8 text-xs text-muted">
                  No products yet.
                </td>
              </tr>
            ) : (
              rows.map((r) => {
                const hasCost = r.costPriceInPaisa !== null;
                const unitProfit = hasCost ? r.priceInPaisa - (r.costPriceInPaisa ?? 0) : 0;
                const revenue = r.priceInPaisa * r.totalSales;
                const estProfit = hasCost ? unitProfit * r.totalSales : 0;

                return (
                  <tr key={r.id}>
                    <td className="font-semibold text-xs text-text">{r.name}</td>
                    <td className="text-xs text-muted">
                      {hasCost ? formatPrice(r.costPriceInPaisa!) : "—"}
                    </td>
                    <td className="text-xs font-bold text-text">{formatPrice(r.priceInPaisa)}</td>
                    <td className="text-xs font-semibold text-success">
                      {hasCost ? formatPrice(unitProfit) : "—"}
                    </td>
                    <td className="text-xs font-bold">{r.totalSales}</td>
                    <td className="text-xs text-muted">
                      {r.trackStock ? r.stock : "Unlimited"}
                    </td>
                    <td className="text-xs font-bold text-brand">{formatPrice(revenue)}</td>
                    <td className="text-xs font-bold text-success">
                      {hasCost ? formatPrice(estProfit) : "—"}
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
