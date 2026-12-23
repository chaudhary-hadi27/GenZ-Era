import { describe, expect, it } from "vitest";
import {
  buildFinancialCsv,
  buildSalesCsv,
  computePercentDelta,
  zeroFillDailySeries,
} from "@/lib/reports";

describe("sales report helpers", () => {
  it("zero-fills missing days in daily sales series", () => {
    const now = new Date("2026-12-23T12:00:00Z");
    const points = zeroFillDailySeries(
      [
        { day: "2026-12-21", revenuePaisa: 150000, ordersCount: 2 },
        { day: "2026-12-23", revenuePaisa: 300000, ordersCount: 4 },
      ],
      3,
      now
    );

    expect(points).toHaveLength(3);
    expect(points[0]).toMatchObject({ date: "2026-12-21", revenuePaisa: 150000, ordersCount: 2 });
    expect(points[1]).toMatchObject({ date: "2026-12-22", revenuePaisa: 0, ordersCount: 0 });
    expect(points[2]).toMatchObject({ date: "2026-12-23", revenuePaisa: 300000, ordersCount: 4 });
  });

  it("computes real period-over-period percentage deltas", () => {
    expect(computePercentDelta(150, 100)).toBe(50);
    expect(computePercentDelta(50, 100)).toBe(-50);
    expect(computePercentDelta(0, 0)).toBeNull();
    expect(computePercentDelta(100, 0)).toBe(100);
  });

  it("builds valid CSV output for sales export", () => {
    const csv = buildSalesCsv([
      { date: "2026-12-22", label: "Dec 22", revenuePaisa: 0, ordersCount: 0 },
      { date: "2026-12-23", label: "Dec 23", revenuePaisa: 250050, ordersCount: 3 },
    ]);

    expect(csv).toBe(
      "date,orders,revenue_rs\n2026-12-22,0,0.00\n2026-12-23,3,2500.50"
    );
  });

  it("builds financial CSV with cost, profit, and unlimited stock", () => {
    const csv = buildFinancialCsv([
      {
        id: "p1",
        name: "Hoodie",
        costPriceInPaisa: 100000,
        priceInPaisa: 250000,
        stock: 0,
        trackStock: false,
        totalSales: 4,
      },
    ]);

    expect(csv).toContain(
      "product,cost_rs,sell_rs,profit_per_unit_rs,units_sold,stock_left,total_revenue_rs,est_profit_rs"
    );
    expect(csv).toContain("Hoodie,1000.00,2500.00,1500.00,4,Unlimited,10000.00,6000.00");
  });
});
