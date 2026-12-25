"use client";

import { useState } from "react";
import { formatPrice } from "@/lib/utils";
import type { DailySalesPoint } from "@/lib/reports";

interface SalesTrendChartProps {
  data: DailySalesPoint[];
  title?: string;
}

export function SalesTrendChart({ data, title = "Sales Overview" }: SalesTrendChartProps) {
  const [metric, setMetric] = useState<"revenue" | "orders">("revenue");
  const [hoveredIdx, setHoveredIdx] = useState<number | null>(null);

  const values = data.map((d) => (metric === "revenue" ? d.revenuePaisa : d.ordersCount));
  const maxVal = Math.max(1, ...values);
  const totalRevenue = data.reduce((s, d) => s + d.revenuePaisa, 0);
  const totalOrders = data.reduce((s, d) => s + d.ordersCount, 0);

  const width = 640;
  const height = 200;
  const padX = 16;
  const padY = 18;
  const chartW = width - padX * 2;
  const chartH = height - padY * 2;

  const coords = data.map((d, i) => {
    const val = metric === "revenue" ? d.revenuePaisa : d.ordersCount;
    const x = data.length <= 1 ? padX + chartW / 2 : padX + (i / (data.length - 1)) * chartW;
    const y = padY + chartH - (val / maxVal) * chartH;
    return { x, y, val, point: d };
  });

  const linePath = coords
    .map((c, i) => `${i === 0 ? "M" : "L"} ${c.x.toFixed(1)} ${c.y.toFixed(1)}`)
    .join(" ");

  const areaPath =
    coords.length > 0
      ? `${linePath} L ${coords[coords.length - 1].x.toFixed(1)} ${(padY + chartH).toFixed(1)} L ${coords[0].x.toFixed(1)} ${(padY + chartH).toFixed(1)} Z`
      : "";

  const hovered = hoveredIdx !== null ? coords[hoveredIdx] : null;

  return (
    <div className="card space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="font-bold text-base text-brand">{title}</h2>
          <p className="text-xs text-muted mt-0.5">
            {metric === "revenue"
              ? `${formatPrice(totalRevenue)} across ${totalOrders} orders`
              : `${totalOrders} orders in selected period`}
          </p>
        </div>

        <div className="inline-flex rounded-xl border border-border bg-glass p-1 text-xs font-semibold">
          <button
            type="button"
            onClick={() => setMetric("revenue")}
            className={`px-3 py-1 rounded-lg transition-colors ${
              metric === "revenue" ? "bg-brand text-white" : "text-muted hover:text-text"
            }`}
          >
            Revenue
          </button>
          <button
            type="button"
            onClick={() => setMetric("orders")}
            className={`px-3 py-1 rounded-lg transition-colors ${
              metric === "orders" ? "bg-brand text-white" : "text-muted hover:text-text"
            }`}
          >
            Orders
          </button>
        </div>
      </div>

      {data.length === 0 ? (
        <div className="h-48 flex items-center justify-center text-xs text-muted border border-dashed border-border rounded-xl">
          No sales data in this period yet.
        </div>
      ) : (
        <div className="relative">
          <svg
            viewBox={`0 0 ${width} ${height}`}
            className="w-full h-48 overflow-visible"
            role="img"
            aria-label={title}
          >
            <defs>
              <linearGradient id="salesAreaGrad" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="var(--accent)" stopOpacity="0.28" />
                <stop offset="100%" stopColor="var(--accent)" stopOpacity="0.02" />
              </linearGradient>
            </defs>

            {/* Horizontal grid lines */}
            {[0, 0.25, 0.5, 0.75, 1].map((t) => {
              const y = padY + chartH * (1 - t);
              return (
                <line
                  key={t}
                  x1={padX}
                  x2={width - padX}
                  y1={y}
                  y2={y}
                  stroke="currentColor"
                  className="text-border"
                  strokeDasharray="3 3"
                  strokeWidth={1}
                />
              );
            })}

            <path d={areaPath} fill="url(#salesAreaGrad)" />
            <path
              d={linePath}
              fill="none"
              stroke="var(--accent)"
              strokeWidth={2.5}
              strokeLinecap="round"
              strokeLinejoin="round"
            />

            {/* Smooth vertical crosshair guide */}
            {hovered && (
              <line
                x1={hovered.x}
                x2={hovered.x}
                y1={padY}
                y2={padY + chartH}
                stroke="var(--accent)"
                strokeOpacity={0.35}
                strokeDasharray="3 3"
                strokeWidth={1.5}
                className="transition-all duration-150 ubuntu-smooth"
              />
            )}

            {coords.map((c, idx) => (
              <g key={c.point.date}>
                <circle
                  cx={c.x}
                  cy={c.y}
                  r={hoveredIdx === idx ? 5.5 : 3}
                  fill={hoveredIdx === idx ? "var(--brand)" : "var(--accent)"}
                  stroke="var(--surface)"
                  strokeWidth={1.5}
                  className="transition-all duration-200 ubuntu-smooth"
                />
                <rect
                  x={c.x - Math.max(8, chartW / Math.max(2, data.length * 2))}
                  y={0}
                  width={Math.max(16, chartW / Math.max(1, data.length))}
                  height={height}
                  fill="transparent"
                  className="cursor-pointer"
                  onMouseEnter={() => setHoveredIdx(idx)}
                  onTouchStart={() => setHoveredIdx(idx)}
                  onMouseLeave={() => setHoveredIdx(null)}
                />
              </g>
            ))}
          </svg>

          {/* Fixed-height smooth info bar so hovering never causes layout jump */}
          <div className="mt-2 min-h-[38px] relative flex items-center">
            <div
              className={`w-full flex items-center justify-between text-xs px-3 py-2 rounded-xl bg-glass border border-border transition-all duration-200 ubuntu-smooth ${
                hovered
                  ? "opacity-100 translate-y-0"
                  : "opacity-0 -translate-y-1 pointer-events-none absolute inset-0"
              }`}
            >
              {hovered && (
                <>
                  <span className="font-semibold text-brand">{hovered.point.label}</span>
                  <span className="font-bold text-text">
                    {formatPrice(hovered.point.revenuePaisa)} · {hovered.point.ordersCount}{" "}
                    {hovered.point.ordersCount === 1 ? "order" : "orders"}
                  </span>
                </>
              )}
            </div>

            {data.length > 1 && (
              <div
                className={`w-full flex justify-between text-[11px] text-muted px-2 transition-all duration-200 ubuntu-smooth ${
                  hovered ? "opacity-0 pointer-events-none" : "opacity-100"
                }`}
              >
                <span>{data[0].label}</span>
                <span>{data[Math.floor(data.length / 2)].label}</span>
                <span>{data[data.length - 1].label}</span>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
