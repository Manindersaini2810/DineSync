import React from "react";
import { Card } from "@/components/ui/card";
import { NumberRoll } from "@/components/ui/number-roll";
import { formatINR } from "@/utils/formatters";

// Sparkline geometry adapted from 21st.dev Stat Card (id 45564, chatcn) — restyled to DineSync tokens.
function Sparkline({ data = [] }) {
  const values = data.map((d) => d.value).filter((v) => Number.isFinite(v));
  if (values.length < 2) return null;

  const min = Math.min(...values);
  const max = Math.max(...values);
  const span = max - min || 1;

  const xy = values.map((v, i) => [
    (i / (values.length - 1)) * 92 + 4,
    27 - ((v - min) / span) * 22,
  ]);
  const linePath = xy.map(([x, y], i) => `${i === 0 ? "M" : "L"}${x},${y}`).join("");
  const [lx, ly] = xy[xy.length - 1];
  const lastPoint = data[data.length - 1];

  return (
    <div className="shrink-0 self-end text-right">
      <svg
        aria-hidden="true"
        viewBox="0 0 100 32"
        preserveAspectRatio="none"
        className="h-9 w-28 sm:w-32 overflow-visible"
      >
        <path
          d={linePath}
          fill="none"
          stroke="var(--primary)"
          strokeWidth="1.75"
          strokeLinecap="round"
          strokeLinejoin="round"
          vectorEffect="non-scaling-stroke"
        />
        <circle cx={lx} cy={ly} r="2.75" fill="var(--primary)" />
      </svg>
      {lastPoint && (
        <p className="mt-0.5 text-[10px] text-dim tabular-nums">
          {lastPoint.hour} peak {formatINR(lastPoint.value)}
        </p>
      )}
    </div>
  );
}

/**
 * Single continuous KPI strip divided by 1px hairlines
 * (layout pattern adapted from 21st.dev Stat Card id 45564 + Hairline UI NumberRoll).
 */
export function StatCard({ kpi, rangeLabel = "Today" }) {
  if (!kpi) return null;

  const totalSeats = kpi.totalTables || 20;
  const occupiedSeats = kpi.activeTables || 0;

  return (
    <Card
      aria-label="Key metrics"
      data-slot="stat-card-group"
      className="ds-enter grid grid-cols-1 divide-y divide-border md:grid-cols-12 md:divide-x md:divide-y-0 overflow-hidden"
    >
      {/* Revenue — widest slot with inline SVG sparkline */}
      <div className="flex flex-col justify-between gap-3 p-4 sm:p-5 md:col-span-5">
        <div className="flex items-start justify-between gap-4">
          <div className="min-w-0">
            <p className="text-xs text-muted">
              {rangeLabel === "Today" ? "Revenue today" : `Revenue (${rangeLabel})`}
            </p>
            <p className="mt-1.5 text-2xl sm:text-[28px] font-semibold leading-none tracking-tight text-foreground">
              <NumberRoll
                value={kpi.revenue}
                locales="en-IN"
                format={{ style: "currency", currency: "INR", maximumFractionDigits: 0 }}
              />
            </p>
            <p className="mt-1.5 text-[11px] text-muted">{kpi.revenueCompare}</p>
          </div>

          <Sparkline data={kpi.sparkline} />
        </div>
      </div>

      {/* Orders */}
      <div className="flex flex-col justify-between p-4 sm:p-5 md:col-span-2">
        <p className="text-xs text-muted">Orders</p>
        <p className="mt-1.5 text-2xl font-semibold leading-none tracking-tight text-foreground">
          <NumberRoll value={kpi.orders} locales="en-IN" />
        </p>
        <p className="mt-1.5 text-[11px] text-muted">{kpi.ordersCompare}</p>
      </div>

      {/* Active tables with 20 physical seat marks */}
      <div className="flex flex-col justify-between p-4 sm:p-5 md:col-span-3">
        <div className="flex items-baseline justify-between gap-2">
          <p className="text-xs text-muted">Active tables</p>
          <span className="text-[11px] text-muted tabular-nums">
            <NumberRoll value={occupiedSeats} duration={320} /> of {totalSeats}
          </span>
        </div>

        <div
          className="mt-2.5 grid w-fit grid-cols-10 gap-1.5"
          aria-label={`${occupiedSeats} occupied out of ${totalSeats} tables`}
        >
          {Array.from({ length: totalSeats }).map((_, index) => {
            const lit = index < occupiedSeats;
            return (
              <span
                key={index}
                className={
                  lit
                    ? "h-2.5 w-2.5 rounded-[2px] bg-primary"
                    : "h-2.5 w-2.5 rounded-[2px] border border-border bg-raised"
                }
              />
            );
          })}
        </div>

        <p className="mt-2 text-[11px] text-muted">{kpi.tablesCompare}</p>
      </div>

      {/* Average Order Value */}
      <div className="flex flex-col justify-between p-4 sm:p-5 md:col-span-2">
        <p className="text-xs text-muted">Avg order</p>
        <p className="mt-1.5 text-2xl font-semibold leading-none tracking-tight text-foreground">
          <NumberRoll
            value={kpi.aov}
            locales="en-IN"
            format={{ style: "currency", currency: "INR", maximumFractionDigits: 0 }}
          />
        </p>
        <p className="mt-1.5 text-[11px] text-muted">{kpi.aovCompare}</p>
      </div>
    </Card>
  );
}

export default StatCard;
