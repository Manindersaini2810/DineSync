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
import { SegmentedControl } from "@/components/ui/segmented-control";
import { formatCompactINR, formatINR } from "@/utils/formatters";

const GROUPINGS = [
  { value: "daily", label: "Daily" },
  { value: "weekly", label: "Weekly" },
  { value: "monthly", label: "Monthly" },
];

function RevenueTooltip({ active, payload, label }) {
  if (!active || !payload?.length) return null;
  const current = payload.find((p) => p.dataKey === "current")?.value ?? 0;
  const previous = payload.find((p) => p.dataKey === "previous")?.value ?? 0;
  const orders = payload[0]?.payload?.orders ?? 0;

  return (
    <div className="rounded-md border border-border-strong bg-raised p-3 text-xs shadow-popover">
      <p className="mb-1.5 font-display text-sm font-medium text-foreground">{label}</p>
      <div className="space-y-1 tabular-nums">
        <div className="flex items-center justify-between gap-6">
          <span className="text-muted">Current</span>
          <span className="font-semibold text-foreground">{formatINR(current)}</span>
        </div>
        <div className="flex items-center justify-between gap-6">
          <span className="text-muted">Previous period</span>
          <span className="text-muted">{formatINR(previous)}</span>
        </div>
        <div className="border-t border-border pt-1.5 text-[11px] text-muted">
          {orders} orders
        </div>
      </div>
    </div>
  );
}

export function RevenueChart({ revenueSeries }) {
  const [grouping, setGrouping] = useState("daily");
  const data = revenueSeries?.[grouping] || [];
  const total = data.reduce((s, d) => s + (d.current || 0), 0);

  return (
    <Card aria-label="Revenue trend" className="flex h-full flex-col overflow-hidden">
      <CardHeader className="flex-row flex-wrap items-center justify-between gap-3 space-y-0 border-b border-border">
        <div className="flex flex-wrap items-baseline gap-3">
          <CardTitle>Sales trend</CardTitle>
          <span className="font-display text-base font-medium text-foreground tabular-nums">
            {formatINR(total)}
          </span>
          <span className="text-xs text-muted">
            {grouping === "daily" ? "Last 7 days" : grouping === "weekly" ? "Last 4 weeks" : "Last 6 months"}
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <div className="hidden sm:flex items-center gap-3 text-xs text-muted">
            <span className="inline-flex items-center gap-1.5">
              <span className="h-0.5 w-3.5 bg-lime" aria-hidden="true" />
              Current
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="h-0 w-3.5 border-t border-dashed border-dim" aria-hidden="true" />
              Previous period
            </span>
          </div>

          <SegmentedControl
            options={GROUPINGS}
            value={grouping}
            onValueChange={setGrouping}
            label="Revenue grouping"
          />
        </div>
      </CardHeader>

      <CardContent className="h-[256px] w-full flex-1 p-5">
        <ResponsiveContainer width="100%" height="100%">
          <LineChart data={data} margin={{ top: 10, right: 12, left: -8, bottom: 0 }}>
            <CartesianGrid stroke="var(--grid)" strokeDasharray="3 3" vertical={false} />
            <XAxis
              dataKey="label"
              axisLine={false}
              tickLine={false}
              tick={{ fill: "var(--muted)", fontSize: 12 }}
              dy={8}
            />
            <YAxis
              axisLine={false}
              tickLine={false}
              tick={{ fill: "var(--muted)", fontSize: 11 }}
              tickFormatter={(v) => formatCompactINR(v)}
            />
            <Tooltip
              content={<RevenueTooltip />}
              cursor={{ stroke: "var(--border-strong)", strokeWidth: 1 }}
            />
            <Line
              type="monotone"
              dataKey="previous"
              stroke="var(--chart-prev)"
              strokeWidth={1.5}
              strokeDasharray="4 4"
              dot={false}
              isAnimationActive={false}
              activeDot={{ r: 3.5, fill: "var(--chart-prev)" }}
            />
            <Line
              type="monotone"
              dataKey="current"
              stroke="var(--lime)"
              strokeWidth={1.75}
              isAnimationActive={false}
              dot={{ r: 3, fill: "var(--card)", stroke: "var(--lime)", strokeWidth: 1.75 }}
              activeDot={{ r: 5, fill: "var(--lime)", stroke: "var(--card)", strokeWidth: 2 }}
            />
          </LineChart>
        </ResponsiveContainer>
      </CardContent>
    </Card>
  );
}

export default RevenueChart;
