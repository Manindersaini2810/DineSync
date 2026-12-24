import React, { Suspense, lazy, useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { HoloSurface } from "@/components/ui/holo-surface";
import { SegmentedControl } from "@/components/ui/segmented-control";
import { Skeleton } from "@/components/ui/skeleton";
import { cn } from "@/lib/utils";
import { formatINR } from "@/utils/formatters";
import { PopText } from "@/components/ui/curtain-heading";

const FloorView3D = lazy(() => import("@/components/dashboard/FloorView3D"));
const ZONES = ["Window", "Main", "Terrace"];

const VIEW_OPTIONS = [
  { value: "plan", label: "Plan" },
  { value: "3d", label: "3D view" },
];

function SeatDots({ seats, occupiedCount, isOccupied, isReserved, selected }) {
  const half = Math.ceil(seats / 2);
  const renderDot = (idx) => {
    const filled = isOccupied && idx < occupiedCount;
    return (
      <span
        key={idx}
        aria-hidden="true"
        className={cn(
          "h-1.5 w-3 rounded-[2px]",
          selected
            ? filled
              ? "bg-lime"
              : "bg-lime/25"
            : isOccupied
              ? filled
                ? "bg-lime"
                : "bg-lime/25"
              : isReserved
                ? "bg-warning/60"
                : "bg-border-strong"
        )}
      />
    );
  };

  return {
    top: Array.from({ length: half }).map((_, i) => renderDot(i)),
    bottom: Array.from({ length: seats - half }).map((_, i) => renderDot(half + i)),
  };
}

/**
 * Resend-style calm obsidian floor plan: occupied tables use crisp hairline lime borders
 * and dots instead of screaming solid blocks, letting the 3D toggle and live bills pop cleanly.
 */
export function TableOverview({ tables = [], selectedTable = null, onSelectTable }) {
  const [viewMode, setViewMode] = useState("plan");

  const occupied = tables.filter((t) => t.status === "Occupied").length;
  const available = tables.filter((t) => t.status === "Available").length;
  const reserved = tables.filter((t) => t.status === "Reserved").length;

  return (
    <Card aria-label="Dining floor" className="overflow-hidden">
      <CardHeader className="flex-row flex-wrap items-center justify-between gap-3 space-y-0 border-b border-border">
        <div className="flex flex-wrap items-baseline gap-3">
          <CardTitle>Dining floor</CardTitle>
          <div className="flex flex-wrap items-center gap-x-3 gap-y-0.5 text-xs text-muted tabular-nums">
            <span>{occupied} occupied</span>
            <span>{available} open</span>
            <span>{reserved} reserved</span>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-4">
          <div className="hidden sm:flex items-center gap-3 text-xs text-muted">
            <span className="inline-flex items-center gap-1.5">
              <span className="h-2.5 w-2.5 rounded-[2px] border border-lime-ring bg-lime-soft" aria-hidden="true" />
              Occupied
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="ds-reserved-stripe h-2.5 w-2.5 rounded-[2px] border border-warning/60" aria-hidden="true" />
              Reserved
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="h-2.5 w-2.5 rounded-[2px] border border-border bg-table-open" aria-hidden="true" />
              Open
            </span>
          </div>

          <SegmentedControl
            options={VIEW_OPTIONS}
            value={viewMode}
            onValueChange={setViewMode}
            label="Floor view mode"
          />
        </div>
      </CardHeader>

      {viewMode === "plan" ? (
        <CardContent className="p-5 space-y-5">
          {ZONES.map((zone) => {
            const zoneTables = tables.filter((t) => t.zone === zone);
            return (
              <div key={zone} className="space-y-2.5">
                <div className="flex items-center gap-3">
                  <p className="text-xs text-dim shrink-0">{zone}</p>
                  <div className="h-px flex-1 bg-border" aria-hidden="true" />
                </div>

                <div className="flex flex-wrap gap-3">
                  {zoneTables.map((t) => {
                    const selected = selectedTable === t.number;
                    const isReserved = t.status === "Reserved";
                    const isOccupied = t.status === "Occupied";
                    const dots = SeatDots({
                      seats: t.seats,
                      occupiedCount: t.guests,
                      isOccupied,
                      isReserved,
                      selected,
                    });

                    const widthClass =
                      t.seats >= 6
                        ? "w-full sm:w-[216px]"
                        : t.seats <= 2
                          ? "w-[calc(50%-6px)] sm:w-[132px]"
                          : "w-[calc(50%-6px)] sm:w-[168px]";

                    return (
                      <HoloSurface
                        as="button"
                        key={t.id}
                        type="button"
                        onClick={() => onSelectTable?.(selected ? null : t.number)}
                        aria-pressed={selected}
                        title={`${t.number} ${t.status}, ${t.guests}/${t.seats} guests${t.bill ? `, ${formatINR(t.bill)}` : ""}`}
                        className={cn(
                          "group flex flex-col items-stretch justify-between rounded-lg border px-3 py-2 text-left transition-colors",
                          widthClass,
                          "min-h-[82px]",
                          selected
                            ? "border-lime bg-lime-soft text-foreground"
                            : isOccupied
                              ? "border-lime-ring bg-raised text-foreground hover:border-lime"
                              : isReserved
                                ? "ds-reserved-stripe border-warning/45 text-foreground hover:border-warning"
                                : "border-border bg-table-open text-foreground hover:border-border-strong hover:bg-raised"
                        )}
                      >
                        <div className="flex justify-center gap-1.5">{dots.top}</div>

                        <div
                          className={cn(
                            "my-1.5 flex items-baseline justify-between gap-2 rounded-sm px-1.5 py-0.5",
                            isReserved && !selected && "bg-card/90"
                          )}
                        >
                          <span className="font-mono text-xs font-medium leading-none tabular-nums text-foreground">
                            {t.number}
                          </span>
                          <span
                            className={cn(
                              "text-[11px] tabular-nums",
                              isOccupied
                                ? "text-lime font-medium"
                                : isReserved
                                  ? "text-warning font-medium"
                                  : "text-dim"
                            )}
                          >
                            {isOccupied
                              ? formatINR(t.bill)
                              : isReserved
                                ? "Reserved"
                                : "Open"}
                          </span>
                        </div>

                        <div className="flex items-center justify-between gap-2">
                          <span
                            className={cn(
                              "text-[10px] tabular-nums rounded-sm px-1",
                              isReserved && !selected && "bg-card/90 text-warning",
                              !isReserved && "text-dim"
                            )}
                          >
                            {isOccupied ? `${t.guests}/${t.seats} seated` : `${t.seats} seats`}
                          </span>
                          <div className="flex gap-1">{dots.bottom}</div>
                        </div>
                      </HoloSurface>
                    );
                  })}
                </div>
              </div>
            );
          })}

          <PopText tag="p" className="pt-1 text-xs text-dim">
            Select any table to filter live orders above.
          </PopText>
        </CardContent>
      ) : (
        <Suspense
          fallback={<Skeleton className="h-[346px] w-full rounded-none" aria-label="Loading 3D view" />}
        >
          <FloorView3D
            embedded
            tables={tables}
            selectedTable={selectedTable}
            onSelectTable={onSelectTable}
          />
        </Suspense>
      )}
    </Card>
  );
}

export default TableOverview;
