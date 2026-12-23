export interface DailySalesPoint {
  date: string; // YYYY-MM-DD
  label: string; // e.g. "Dec 23"
  revenuePaisa: number;
  ordersCount: number;
}

export function zeroFillDailySeries(
  rawRows: Array<{ day: string; revenuePaisa: number; ordersCount: number }>,
  days: number,
  now = new Date()
): DailySalesPoint[] {
  const byDay = new Map<string, { revenuePaisa: number; ordersCount: number }>();
  for (const row of rawRows) {
    byDay.set(row.day, {
      revenuePaisa: Number(row.revenuePaisa || 0),
      ordersCount: Number(row.ordersCount || 0),
    });
  }

  const points: DailySalesPoint[] = [];
  for (let i = days - 1; i >= 0; i--) {
    const d = new Date(now);
    d.setUTCHours(0, 0, 0, 0);
    d.setUTCDate(d.getUTCDate() - i);
    const iso = d.toISOString().slice(0, 10);
    const label = d.toLocaleDateString("en-US", {
      month: "short",
      day: "numeric",
      timeZone: "UTC",
    });
    const hit = byDay.get(iso);
    points.push({
      date: iso,
      label,
      revenuePaisa: hit?.revenuePaisa ?? 0,
      ordersCount: hit?.ordersCount ?? 0,
    });
  }
  return points;
}

export function computePercentDelta(current: number, previous: number): number | null {
  if (previous <= 0) return current > 0 ? 100 : null;
  return Number((((current - previous) / previous) * 100).toFixed(1));
}

export function escapeCsvCell(value: string | number): string {
  const str = String(value);
  if (/[",\n\r]/.test(str)) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

export function buildSalesCsv(points: DailySalesPoint[]): string {
  const header = "date,orders,revenue_rs";
  const rows = points.map((p) =>
    [escapeCsvCell(p.date), escapeCsvCell(p.ordersCount), escapeCsvCell((p.revenuePaisa / 100).toFixed(2))].join(",")
  );
  return [header, ...rows].join("\n");
}

export interface FinancialSheetRow {
  id: string;
  name: string;
  costPriceInPaisa: number | null;
  priceInPaisa: number;
  stock: number;
  trackStock: boolean;
  totalSales: number;
}

export function buildFinancialCsv(rows: FinancialSheetRow[]): string {
  const header =
    "product,cost_rs,sell_rs,profit_per_unit_rs,units_sold,stock_left,total_revenue_rs,est_profit_rs";
  const lines = rows.map((r) => {
    const cost = r.costPriceInPaisa ?? 0;
    const profitUnit = r.costPriceInPaisa !== null ? r.priceInPaisa - cost : 0;
    const revenue = r.priceInPaisa * r.totalSales;
    const estProfit = r.costPriceInPaisa !== null ? profitUnit * r.totalSales : 0;
    return [
      escapeCsvCell(r.name),
      escapeCsvCell(r.costPriceInPaisa !== null ? (cost / 100).toFixed(2) : ""),
      escapeCsvCell((r.priceInPaisa / 100).toFixed(2)),
      escapeCsvCell(r.costPriceInPaisa !== null ? (profitUnit / 100).toFixed(2) : ""),
      escapeCsvCell(r.totalSales),
      escapeCsvCell(r.trackStock ? r.stock : "Unlimited"),
      escapeCsvCell((revenue / 100).toFixed(2)),
      escapeCsvCell(r.costPriceInPaisa !== null ? (estProfit / 100).toFixed(2) : ""),
    ].join(",");
  });
  return [header, ...lines].join("\n");
}
