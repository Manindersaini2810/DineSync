import React, { useRef } from "react";
import gsap from "gsap";
import { useGSAP } from "@gsap/react";
import { Line, LineChart, ResponsiveContainer, Tooltip } from "recharts";
import { formatINR } from "@/utils/formatters";
import { Card } from "@/components/ui/card";
import { usePrefersReducedMotion } from "@/hooks/usePrefersReducedMotion";

gsap.registerPlugin(useGSAP);

function AnimatedNumber({ value, formatter }) {
  const spanRef = useRef(null);
  const prevRef = useRef(0);
  const prefersReduced = usePrefersReducedMotion();

  useGSAP(
    () => {
      if (!spanRef.current) return;
      if (prefersReduced) {
        spanRef.current.textContent = formatter(value);
        prevRef.current = value;
        return;
      }

      const obj = { n: prevRef.current };
      gsap.to(obj, {
        n: value,
        duration: 0.45,
        ease: "power2.out",
        onUpdate: () => {
          if (spanRef.current) {
            spanRef.current.textContent = formatter(Math.round(obj.n));
          }
        },
        onComplete: () => {
          prevRef.current = value;
        },
      });
    },
    { dependencies: [value, prefersReduced] }
  );

  return (
    <span ref={spanRef} className="tabular-nums">
      {formatter(value)}
    </span>
  );
}

function SparklineTooltip({ active, payload }) {
  if (!active || !payload?.length) return null;
  const pt = payload[0].payload;
  return (
    <div className="rounded-[6px] border border-[#303034] bg-[#202023] px-2 py-1 text-[11px] text-white shadow-lg tabular-nums">
      {pt.hour}: {formatINR(pt.value)}
    </div>
  );
}

/**
 * Single continuous KPI strip separated by thin 1px dividers.
 * Revenue is the widest slot with an inline hourly sparkline;
 * Active tables renders 20 physical seat marks (12 lit for today).
 */
export function StatCard({ kpi, rangeLabel = "Today" }) {
  if (!kpi) return null;

  const totalSeats = kpi.totalTables || 20;
  const occupiedSeats = kpi.activeTables || 0;

  return (
    <Card
      aria-label="Key metrics"
      className="ds-enter grid grid-cols-1 divide-y divide-[#303034] md:grid-cols-12 md:divide-x md:divide-y-0"
    >
      {/* Revenue — widest slot with inline hourly sparkline */}
      <div className="flex flex-col justify-between gap-3 p-4 sm:p-5 md:col-span-5">
        <div className="flex items-start justify-between gap-4">
          <div className="min-w-0">
            <p className="text-xs text-[#A1A1AA]">
              {rangeLabel === "Today" ? "Revenue today" : `Revenue (${rangeLabel})`}
            </p>
            <p className="mt-1 text-2xl sm:text-[28px] font-semibold leading-none tracking-tight text-white">
              <AnimatedNumber value={kpi.revenue} formatter={formatINR} />
            </p>
            <p className="mt-1.5 text-[11px] text-[#A1A1AA]">{kpi.revenueCompare}</p>
          </div>

          <div className="h-12 w-28 sm:w-36 shrink-0 self-end">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={kpi.sparkline}>
                <Tooltip content={<SparklineTooltip />} cursor={false} />
                <Line
                  type="monotone"
                  dataKey="value"
                  stroke="#C6F432"
                  strokeWidth={1.75}
                  dot={false}
                  isAnimationActive={false}
                />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* Orders */}
      <div className="flex flex-col justify-between p-4 sm:p-5 md:col-span-2">
        <p className="text-xs text-[#A1A1AA]">Orders</p>
        <p className="mt-1 text-2xl font-semibold leading-none tracking-tight text-white">
          <AnimatedNumber value={kpi.orders} formatter={(v) => String(v)} />
        </p>
        <p className="mt-1.5 text-[11px] text-[#A1A1AA]">{kpi.ordersCompare}</p>
      </div>

      {/* Active tables with 20 small seat marks */}
      <div className="flex flex-col justify-between p-4 sm:p-5 md:col-span-3">
        <div className="flex items-baseline justify-between gap-2">
          <p className="text-xs text-[#A1A1AA]">Active tables</p>
          <span className="text-[11px] text-[#A1A1AA] tabular-nums">
            {occupiedSeats} of {totalSeats}
          </span>
        </div>

        <div
          className="mt-2.5 grid grid-cols-10 gap-1.5 w-fit"
          aria-label={`${occupiedSeats} occupied out of ${totalSeats} tables`}
        >
          {Array.from({ length: totalSeats }).map((_, index) => {
            const lit = index < occupiedSeats;
            return (
              <span
                key={index}
                className={
                  lit
                    ? "h-2.5 w-2.5 rounded-[2px] bg-[#C6F432]"
                    : "h-2.5 w-2.5 rounded-[2px] border border-[#303034] bg-[#202023]"
                }
              />
            );
          })}
        </div>

        <p className="mt-2 text-[11px] text-[#A1A1AA]">{kpi.tablesCompare}</p>
      </div>

      {/* Average Order Value */}
      <div className="flex flex-col justify-between p-4 sm:p-5 md:col-span-2">
        <p className="text-xs text-[#A1A1AA]">Avg order</p>
        <p className="mt-1 text-2xl font-semibold leading-none tracking-tight text-white">
          <AnimatedNumber value={kpi.aov} formatter={formatINR} />
        </p>
        <p className="mt-1.5 text-[11px] text-[#A1A1AA]">{kpi.aovCompare}</p>
      </div>
    </Card>
  );
}

export default StatCard;
