import React from "react";
import { Cell, Pie, PieChart, ResponsiveContainer, Tooltip } from "recharts";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

function DonutTooltip({ active, payload }) {
  if (!active || !payload?.length) return null;
  const item = payload[0].payload;
  return (
    <div className="rounded-md border border-border bg-raised px-2.5 py-1.5 text-xs tabular-nums">
      <p className="font-medium text-foreground">{item.name}</p>
      <p className="text-[11px] text-muted">
        {item.value}% ({item.count} orders)
      </p>
    </div>
  );
}

export function OrderDistribution({ distribution = [], totalOrders = 0 }) {
  return (
    <Card aria-label="Order distribution" className="flex h-full flex-col overflow-hidden">
      <CardHeader className="flex-row items-center justify-between gap-2 space-y-0 border-b border-border px-4 py-3 sm:px-5">
        <CardTitle>Order mix</CardTitle>
      </CardHeader>

      <CardContent className="flex flex-1 flex-col justify-between p-4 sm:p-5">
        <div className="relative my-2 h-[180px] w-full">
          <ResponsiveContainer width="100%" height="100%">
            <PieChart>
              <Pie
                data={distribution}
                cx="50%"
                cy="50%"
                innerRadius={56}
                outerRadius={78}
                paddingAngle={2}
                dataKey="value"
                stroke="none"
                isAnimationActive={false}
              >
                {distribution.map((entry) => (
                  <Cell key={entry.name} fill={entry.color} />
                ))}
              </Pie>
              <Tooltip content={<DonutTooltip />} />
            </PieChart>
          </ResponsiveContainer>

          <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center">
            <span className="text-xl font-semibold text-foreground tabular-nums">
              {totalOrders}
            </span>
            <span className="text-[11px] text-muted">orders</span>
          </div>
        </div>

        <div className="divide-y divide-border/80 border-t border-border/80 text-xs">
          {distribution.map((item) => (
            <div key={item.name} className="flex items-center justify-between py-2">
              <span className="flex items-center gap-2 text-foreground">
                <span
                  className="h-2 w-2 rounded-[2px]"
                  style={{ backgroundColor: item.color }}
                  aria-hidden="true"
                />
                {item.name}
              </span>
              <span className="tabular-nums text-muted">
                {item.count}{" "}
                <span className="ml-2 inline-block w-8 text-right font-medium text-foreground">
                  {item.value}%
                </span>
              </span>
            </div>
          ))}
        </div>
      </CardContent>
    </Card>
  );
}

export default OrderDistribution;
