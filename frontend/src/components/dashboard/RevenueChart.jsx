import React, { useState } from "react";
import {
  CartesianGrid,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { cn } from "@/lib/utils";
import { formatCompactINR, formatINR } from "@/utils/formatters";

const GROUPINGS = [
  { id: "daily", label: "Daily" },
  { id: "weekly", label: "Weekly" },
  { id: "monthly", label: "Monthly" },
];

function RevenueTooltip({ active, payload, label }) {
  if (!active || !payload?.length) return null;
  const current = payload.find((p) => p.dataKey === "current")?.value ?? 0;
  const previous = payload.find((p) => p.dataKey === "previous")?.value ?? 0;
  const orders = payload[0]?.payload?.orders ?? 0;

  return (
    <div className="rounded-md border border-border bg-raised p-2.5 text-xs">
      <p className="mb-1.5 font-medium text-foreground">{label}</p>
      <div className="space-y-1 tabular-nums">
        <div className="flex items-center justify-between gap-5">
          <span className="text-muted">Current</span>
          <span className="font-semibold text-foreground">{formatINR(current)}</span>
        </div>
        <div className="flex items-center justify-between gap-5">
          <span className="text-muted">Previous</span>
          <span className="text-muted">{formatINR(previous)}</span>
        </div>
        <div className="border-t border-border pt-1 text-[11px] text-muted">
          {orders} orders
        </div>
      </div>
    </div>
  );
}

export function RevenueChart({ revenueSeries }) {
  const [grouping, setGrouping] = useState("daily");
  const data = revenueSeries?.[grouping] || [];

  return (
    <Card aria-label="Revenue trend" className="flex h-full flex-col overflow-hidden">
      <CardHeader className="flex-row flex-wrap items-center justify-between gap-2 space-y-0 border-b border-border px-4 py-3 sm:px-5">
        <div className="flex flex-wrap items-baseline gap-2.5">
          <CardTitle>Revenue</CardTitle>
          <span className="text-[11px] text-muted">
            {grouping === "daily" ? "Last 7 days" : grouping === "weekly" ? "Last 4 weeks" : "Last 6 months"}
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          {/* Chart Legend */}
          <div className="hidden sm:flex items-center gap-3 text-[11px] text-muted">
            <span className="inline-flex items-center gap-1.5">
              <span className="h-0.5 w-3 bg-primary" aria-hidden="true" />
              Current
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="h-0 w-3 border-t border-dashed border-dim" aria-hidden="true" />
              Previous period
            </span>
          </div>

          <div
            role="group"
            aria-label="Revenue grouping"
            className="inline-flex rounded-md border border-border bg-background p-0.5"
          >
            {GROUPINGS.map((g) => {
              const active = grouping === g.id;
              return (
                <button
                  key={g.id}
                  type="button"
                  onClick={() => setGrouping(g.id)}
                  aria-pressed={active}
                  className={cn(
                    "rounded-sm px-2.5 py-1 text-[11px] transition-colors",
                    active
                      ? "bg-primary text-primary-foreground font-semibold"
                      : "text-muted hover:text-foreground"
                  )}
                >
                  {g.label}
                </button>
              );
            })}
          </div>
        </div>
      </CardHeader>

      <CardContent className="h-[250px] w-full flex-1 p-4 sm:p-5">
        <ResponsiveContainer width="100%" height="100%">
          <LineChart data={data} margin={{ top: 8, right: 12, left: -10, bottom: 0 }}>
            <CartesianGrid stroke="var(--grid)" strokeDasharray="3 3" vertical={false} />
            <XAxis
              dataKey="label"
              axisLine={false}
              tickLine={false}
              tick={{ fill: "var(--muted)", fontSize: 11 }}
              dy={6}
            />
            <YAxis
              axisLine={false}
              tickLine={false}
              tick={{ fill: "var(--muted)", fontSize: 11 }}
              tickFormatter={(v) => formatCompactINR(v)}
            />
            <Tooltip
              content={<RevenueTooltip />}
              cursor={{ stroke: "var(--border)", strokeWidth: 1 }}
            />
            <Line
              type="monotone"
              dataKey="previous"
              stroke="var(--chart-prev)"
              strokeWidth={1.5}
              strokeDasharray="4 4"
              dot={false}
              isAnimationActive={false}
              activeDot={{ r: 3.5, fill: "var(--dim)" }}
            />
            <Line
              type="monotone"
              dataKey="current"
              stroke="var(--primary)"
              strokeWidth={2}
              isAnimationActive={false}
              dot={{ r: 3, fill: "var(--background)", stroke: "var(--primary)", strokeWidth: 1.75 }}
              activeDot={{ r: 5, fill: "var(--primary)", stroke: "var(--background)", strokeWidth: 2 }}
            />
          </LineChart>
        </ResponsiveContainer>
      </CardContent>
    </Card>
  );
}

export default RevenueChart;
