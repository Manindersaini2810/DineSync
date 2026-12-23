import React from "react";
import { Cell, Pie, PieChart, ResponsiveContainer, Tooltip } from "recharts";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

function DonutTooltip({ active, payload }) {
  if (!active || !payload?.length) return null;
  const item = payload[0].payload;
  return (
    <div className="rounded-[6px] border border-[#303034] bg-[#202023] px-2.5 py-1.5 text-xs shadow-xl tabular-nums">
      <p className="font-medium text-white">{item.name}</p>
      <p className="text-[11px] text-[#A1A1AA]">
        {item.value}% · {item.count} orders
      </p>
    </div>
  );
}

export function OrderDistribution({ distribution = [], totalOrders = 0 }) {
  return (
    <Card aria-label="Order distribution" className="flex h-full flex-col overflow-hidden">
      <CardHeader className="flex-row items-center justify-between gap-2 space-y-0 border-b border-[#303034] px-4 py-3 sm:px-5">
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
            >
              {distribution.map((entry) => (
                <Cell key={entry.name} fill={entry.color} />
              ))}
            </Pie>
            <Tooltip content={<DonutTooltip />} />
          </PieChart>
        </ResponsiveContainer>

        <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center">
          <span className="text-xl font-semibold text-white tabular-nums">
            {totalOrders}
          </span>
          <span className="text-[11px] text-[#A1A1AA]">orders</span>
        </div>
      </div>

      <div className="divide-y divide-[#303034]/80 border-t border-[#303034]/80 text-xs">
        {distribution.map((item) => (
          <div key={item.name} className="flex items-center justify-between py-2">
            <span className="flex items-center gap-2 text-white">
              <span
                className="h-2 w-2 rounded-[2px]"
                style={{ backgroundColor: item.color }}
                aria-hidden="true"
              />
              {item.name}
            </span>
            <span className="tabular-nums text-[#A1A1AA]">
              {item.count}{" "}
              <span className="ml-2 inline-block w-8 text-right font-medium text-white">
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
