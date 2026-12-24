import React, { useRef, useState } from "react";
import { NumberRoll } from "@/components/ui/number-roll";
import { CardMotionContext, PopText } from "@/components/ui/curtain-heading";
import { formatINR } from "@/utils/formatters";

// Sparkline geometry adapted from 21st.dev Stat Card (id 45564, chatcn) — restyled with Resend hairline restraint.
function ServiceCurve({ data = [] }) {
  const values = data.map((d) => d.value).filter((v) => Number.isFinite(v));
  if (values.length < 2) return null;

  const min = 0;
  const max = Math.max(...values) * 1.1;
  const span = max - min || 1;
  const w = 320;
  const h = 58;

  const pts = values.map((v, i) => [
    (i / (values.length - 1)) * (w - 8) + 4,
    h - 8 - ((v - min) / span) * (h - 16),
  ]);
  const linePath = pts.map(([x, y], i) => `${i === 0 ? "M" : "L"}${x.toFixed(1)},${y.toFixed(1)}`).join(" ");
  const peakIdx = values.indexOf(Math.max(...values));
  const [px, py] = pts[peakIdx];
  const peakPoint = data[peakIdx];
  const firstLabel = data[0]?.hour;
  const lastLabel = data[data.length - 1]?.hour;

  return (
    <div className="mt-5">
      <svg
        aria-hidden="true"
        viewBox={`0 0 ${w} ${h}`}
        className="h-14 w-full overflow-visible"
        preserveAspectRatio="none"
      >
        <line
          x1="4"
          y1={h - 8}
          x2={w - 4}
          y2={h - 8}
          stroke="var(--border)"
          strokeWidth="1"
          vectorEffect="non-scaling-stroke"
        />
        <path
          d={linePath}
          fill="none"
          stroke="var(--lime)"
          strokeWidth="1.75"
          strokeLinecap="round"
          strokeLinejoin="round"
          vectorEffect="non-scaling-stroke"
        />
        <circle cx={px} cy={py} r="3" fill="var(--lime)" stroke="var(--card)" strokeWidth="1.5" />
      </svg>
      <div className="mt-1.5 flex items-center justify-between text-[11px] text-dim tabular-nums">
        <span>{firstLabel}</span>
        {peakPoint && (
          <PopText tag="span" className="text-muted">
            {`Peak ${peakPoint.hour} (${formatINR(peakPoint.value)})`}
          </PopText>
        )}
        <span>{lastLabel}</span>
      </div>
    </div>
  );
}

/**
 * Stark obsidian service summary divided by whisper-thin hairlines.
 * Replays Pop Scale letter overshoot smoothly on pointer enter.
 */
export function StatCard({ kpi, rangeLabel = "Today" }) {
  const [replayTick, setReplayTick] = useState(0);
  const lastTriggerRef = useRef(0);

  if (!kpi) return null;

  const totalSeats = kpi.totalTables || 20;
  const occupiedSeats = kpi.activeTables || 0;

  const handlePointerEnter = () => {
    const now = performance.now();
    if (now - lastTriggerRef.current > 650) {
      lastTriggerRef.current = now;
      setReplayTick((t) => t + 1);
    }
  };

  return (
    <CardMotionContext.Provider value={replayTick}>
      <section
        aria-label="Service summary"
        data-slot="stat-card-group"
        onPointerEnter={handlePointerEnter}
        className="ds-sheet ds-enter grid grid-cols-1 divide-y divide-border md:grid-cols-12 md:divide-x md:divide-y-0 overflow-hidden"
      >
        {/* Left: Hero revenue & hourly rush curve */}
        <div className="flex flex-col justify-between p-5 sm:p-6 md:col-span-7">
          <div className="flex flex-wrap items-baseline justify-between gap-2">
            <div>
              <PopText tag="p" className="text-xs text-muted">
                {rangeLabel === "Today" ? "Sales today" : `Sales (${rangeLabel})`}
              </PopText>
              <p className="mt-1.5 font-display text-4xl sm:text-5xl font-normal leading-none tracking-[-0.025em] text-foreground tabular-nums">
                <NumberRoll
                  value={kpi.revenue}
                  locales="en-IN"
                  format={{ style: "currency", currency: "INR", maximumFractionDigits: 0 }}
                />
              </p>
            </div>
            <PopText tag="p" className="text-xs text-lime">
              {kpi.revenueCompare}
            </PopText>
          </div>

          <ServiceCurve data={kpi.sparkline} />
        </div>

        {/* Right: 3-row hairline shift ledger */}
        <div className="flex flex-col justify-between divide-y divide-border md:col-span-5">
          <div className="flex items-center justify-between gap-4 px-5 py-4 sm:px-6">
            <div>
              <PopText tag="p" className="text-xs text-foreground">Orders</PopText>
              <PopText tag="p" className="mt-0.5 text-[11px] text-dim">
                {kpi.ordersCompare}
              </PopText>
            </div>
            <p className="font-display text-3xl font-normal leading-none text-foreground tabular-nums">
              <NumberRoll value={kpi.orders} locales="en-IN" />
            </p>
          </div>

          <div className="flex items-center justify-between gap-4 px-5 py-4 sm:px-6">
            <div className="min-w-0">
              <PopText tag="p" className="text-xs text-foreground">Dining floor</PopText>
              <PopText tag="p" className="mt-0.5 text-[11px] text-dim">
                {kpi.tablesCompare}
              </PopText>
              <div
                className="mt-2 grid w-fit grid-cols-10 gap-1"
                aria-label={`${occupiedSeats} occupied out of ${totalSeats} tables`}
              >
                {Array.from({ length: totalSeats }).map((_, index) => (
                  <span
                    key={index}
                    className={
                      index < occupiedSeats
                        ? "h-2 w-2 rounded-[2px] bg-lime"
                        : "h-2 w-2 rounded-[2px] border border-border bg-raised"
                    }
                  />
                ))}
              </div>
            </div>
            <p className="shrink-0 font-display text-3xl font-normal leading-none text-foreground tabular-nums">
              <NumberRoll value={occupiedSeats} duration={320} />
              <span className="text-base text-dim">/{totalSeats}</span>
            </p>
          </div>

          <div className="flex items-center justify-between gap-4 px-5 py-4 sm:px-6">
            <div>
              <PopText tag="p" className="text-xs text-foreground">Average check</PopText>
              <PopText tag="p" className="mt-0.5 text-[11px] text-dim">
                {kpi.aovCompare}
              </PopText>
            </div>
            <p className="font-display text-3xl font-normal leading-none text-foreground tabular-nums">
              <NumberRoll
                value={kpi.aov}
                locales="en-IN"
                format={{ style: "currency", currency: "INR", maximumFractionDigits: 0 }}
              />
            </p>
          </div>
        </div>
      </section>
    </CardMotionContext.Provider>
  );
}

export default StatCard;
