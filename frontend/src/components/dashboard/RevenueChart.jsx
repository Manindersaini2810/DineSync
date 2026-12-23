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
    <div className="rounded-[6px] border border-[#303034] bg-[#202023] p-2.5 text-xs shadow-xl">
      <p className="mb-1.5 font-medium text-white">{label}</p>
      <div className="space-y-1 tabular-nums">
        <div className="flex items-center justify-between gap-5">
          <span className="text-[#A1A1AA]">Current</span>
          <span className="font-semibold text-white">{formatINR(current)}</span>
        </div>
        <div className="flex items-center justify-between gap-5">
          <span className="text-[#A1A1AA]">Previous</span>
          <span className="text-[#A1A1AA]">{formatINR(previous)}</span>
        </div>
        <div className="border-t border-[#303034] pt-1 text-[11px] text-[#A1A1AA]">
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
      <CardHeader className="flex-row flex-wrap items-center justify-between gap-2 space-y-0 border-b border-[#303034] px-4 py-3 sm:px-5">
        <div className="flex flex-wrap items-baseline gap-2.5">
          <CardTitle>Revenue</CardTitle>
          <span className="text-[11px] text-[#A1A1AA]">
            {grouping === "daily" ? "Last 7 days" : grouping === "weekly" ? "Last 4 weeks" : "Last 6 months"}
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          {/* Chart Legend */}
          <div className="hidden sm:flex items-center gap-3 text-[11px] text-[#A1A1AA]">
            <span className="inline-flex items-center gap-1.5">
              <span className="h-0.5 w-3 bg-[#C6F432]" aria-hidden="true" />
              Current
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="h-0 w-3 border-t border-dashed border-[#71717A]" aria-hidden="true" />
              Previous period
            </span>
          </div>

          <div
            role="group"
            aria-label="Revenue grouping"
            className="inline-flex rounded-[6px] border border-[#303034] bg-[#0B0B0C] p-0.5"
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
                    "rounded-[4px] px-2.5 py-1 text-[11px] transition-colors",
                    active
                      ? "bg-[#C6F432] text-[#0B0B0C] font-semibold"
                      : "text-[#A1A1AA] hover:text-white"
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
            <CartesianGrid stroke="#252529" strokeDasharray="3 3" vertical={false} />
            <XAxis
              dataKey="label"
              axisLine={false}
              tickLine={false}
              tick={{ fill: "#A1A1AA", fontSize: 11 }}
              dy={6}
            />
            <YAxis
              axisLine={false}
              tickLine={false}
              tick={{ fill: "#A1A1AA", fontSize: 11 }}
              tickFormatter={(v) => formatCompactINR(v)}
            />
            <Tooltip
              content={<RevenueTooltip />}
              cursor={{ stroke: "#303034", strokeWidth: 1 }}
            />
            <Line
              type="monotone"
              dataKey="previous"
              stroke="#52525B"
              strokeWidth={1.5}
              strokeDasharray="4 4"
              dot={false}
              activeDot={{ r: 3.5, fill: "#71717A" }}
            />
            <Line
              type="monotone"
              dataKey="current"
              stroke="#C6F432"
              strokeWidth={2}
              dot={{ r: 3, fill: "#0B0B0C", stroke: "#C6F432", strokeWidth: 1.75 }}
              activeDot={{ r: 5, fill: "#C6F432", stroke: "#0B0B0C", strokeWidth: 2 }}
            />
          </LineChart>
        </ResponsiveContainer>
      </CardContent>
    </Card>
  );
}

export default RevenueChart;
