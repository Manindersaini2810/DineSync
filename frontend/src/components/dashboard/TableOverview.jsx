import React, { Suspense, lazy, useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { cn } from "@/lib/utils";
import { formatINR } from "@/utils/formatters";

const FloorView3D = lazy(() => import("@/components/dashboard/FloorView3D"));
const ZONES = ["Window", "Main", "Terrace"];

export function TableOverview({ tables = [], selectedTable = null, onSelectTable }) {
  const [viewMode, setViewMode] = useState("plan");

  const occupied = tables.filter((t) => t.status === "Occupied").length;
  const available = tables.filter((t) => t.status === "Available").length;
  const reserved = tables.filter((t) => t.status === "Reserved").length;

  return (
    <Card aria-label="Dining floor" className="overflow-hidden">
      <CardHeader className="flex-row flex-wrap items-center justify-between gap-3 space-y-0 border-b border-border px-4 py-3 sm:px-5">
        <div className="flex flex-wrap items-baseline gap-3">
          <CardTitle>Dining floor</CardTitle>
          <div className="flex flex-wrap items-center gap-x-3 gap-y-0.5 text-[11px] text-muted tabular-nums">
            <span>{occupied} occupied</span>
            <span>{available} open</span>
            <span>{reserved} reserved</span>
          </div>
        </div>

        <div className="flex items-center gap-3">
          <div className="hidden sm:flex items-center gap-3 text-[11px] text-muted">
            <span className="inline-flex items-center gap-1.5">
              <span className="h-2 w-2 rounded-[2px] bg-primary" aria-hidden="true" />
              Occupied
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="h-2 w-2 rounded-[2px] bg-warning" aria-hidden="true" />
              Reserved
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="h-2 w-2 rounded-[2px] border border-chart-prev bg-border" aria-hidden="true" />
              Open
            </span>
          </div>

          <div
            role="group"
            aria-label="Floor view mode"
            className="inline-flex rounded-md border border-border bg-background p-0.5"
          >
            <button
              type="button"
              onClick={() => setViewMode("plan")}
              aria-pressed={viewMode === "plan"}
              className={cn(
                "rounded-sm px-2.5 py-1 text-[11px] transition-colors",
                viewMode === "plan"
                  ? "bg-primary text-primary-foreground font-semibold"
                  : "text-muted hover:text-foreground"
              )}
            >
              Plan
            </button>
            <button
              type="button"
              onClick={() => setViewMode("3d")}
              aria-pressed={viewMode === "3d"}
              className={cn(
                "rounded-sm px-2.5 py-1 text-[11px] transition-colors",
                viewMode === "3d"
                  ? "bg-primary text-primary-foreground font-semibold"
                  : "text-muted hover:text-foreground"
              )}
            >
              3D
            </button>
          </div>
        </div>
      </CardHeader>

      {viewMode === "plan" ? (
        <CardContent className="p-4 sm:p-5">
          <div className="space-y-3">
            {ZONES.map((zone) => {
              const zoneTables = tables.filter((t) => t.zone === zone);
              return (
                <div key={zone} className="space-y-1.5">
                  <p className="text-[11px] font-medium text-dim">
                    {zone}
                  </p>
                  <div className="grid grid-cols-4 gap-2 sm:grid-cols-5">
                    {zoneTables.map((t) => {
                      const selected = selectedTable === t.number;
                      return (
                        <button
                          key={t.id}
                          type="button"
                          onClick={() => onSelectTable?.(selected ? null : t.number)}
                          aria-pressed={selected}
                          title={`${t.number} ${t.status}, ${t.guests}/${t.seats} guests${t.bill ? `, ${formatINR(t.bill)}` : ""}`}
                          className={cn(
                            "flex min-h-[56px] flex-col items-start justify-between rounded-md border p-2 text-left transition-colors",
                            selected
                              ? "border-foreground bg-raised"
                              : "border-border bg-background hover:bg-raised"
                          )}
                        >
                          <div className="flex w-full items-center justify-between gap-1">
                            <span className="text-[11px] font-semibold text-foreground tabular-nums">
                              {t.number}
                            </span>
                            <span
                              className={cn(
                                "h-2 w-2 shrink-0 rounded-[2px]",
                                t.status === "Occupied"
                                  ? "bg-primary"
                                  : t.status === "Reserved"
                                    ? "bg-warning"
                                    : "border border-chart-prev bg-border"
                              )}
                              aria-hidden="true"
                            />
                          </div>
                          <span className="text-[10px] text-muted tabular-nums">
                            {t.status === "Occupied"
                              ? `${t.guests}/${t.seats}`
                              : t.status === "Reserved"
                                ? "Reserved"
                                : `${t.seats} seats`}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              );
            })}
          </div>
          <p className="mt-3 text-[11px] text-dim">
            Click any table to filter recent orders.
          </p>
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
