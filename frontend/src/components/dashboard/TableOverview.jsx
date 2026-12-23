import React, { Suspense, lazy, useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { cn } from "@/lib/utils";
import { formatINR } from "@/utils/formatters";

const FloorView3D = lazy(() => import("@/components/dashboard/FloorView3D"));
const ZONES = ["Window", "Main", "Terrace"];

/**
 * Merged Dining Floor card with Plan / 3D toggle (Plan by default).
 * Clicking any table in either view toggles filtering on Recent Orders.
 */
export function TableOverview({ tables = [], selectedTable = null, onSelectTable }) {
  const [viewMode, setViewMode] = useState("plan"); // "plan" | "3d"

  const occupied = tables.filter((t) => t.status === "Occupied").length;
  const available = tables.filter((t) => t.status === "Available").length;
  const reserved = tables.filter((t) => t.status === "Reserved").length;

  return (
    <Card aria-label="Dining floor" className="overflow-hidden">
      <CardHeader className="flex-row flex-wrap items-center justify-between gap-3 space-y-0 border-b border-[#303034] px-4 py-3 sm:px-5">
        <div className="flex flex-wrap items-baseline gap-2.5">
          <CardTitle>Dining floor</CardTitle>
          <span className="text-[11px] text-[#A1A1AA] tabular-nums">
            {occupied} occupied · {available} open · {reserved} reserved
          </span>
        </div>

        <div className="flex items-center gap-3">
          {/* Status legend */}
          <div className="hidden sm:flex items-center gap-3 text-[11px] text-[#A1A1AA]">
            <span className="inline-flex items-center gap-1.5">
              <span className="h-2 w-2 rounded-[2px] bg-[#C6F432]" />
              Occupied
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="h-2 w-2 rounded-[2px] bg-[#F59E0B]" />
              Reserved
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="h-2 w-2 rounded-[2px] border border-[#52525B] bg-[#303034]" />
              Open
            </span>
          </div>

          {/* Plan / 3D toggle */}
          <div
            role="group"
            aria-label="Floor view mode"
            className="inline-flex rounded-[6px] border border-[#303034] bg-[#0B0B0C] p-0.5"
          >
            <button
              type="button"
              onClick={() => setViewMode("plan")}
              aria-pressed={viewMode === "plan"}
              className={cn(
                "rounded-[4px] px-2.5 py-1 text-[11px] transition-colors",
                viewMode === "plan"
                  ? "bg-[#C6F432] text-[#0B0B0C] font-semibold"
                  : "text-[#A1A1AA] hover:text-white"
              )}
            >
              Plan
            </button>
            <button
              type="button"
              onClick={() => setViewMode("3d")}
              aria-pressed={viewMode === "3d"}
              className={cn(
                "rounded-[4px] px-2.5 py-1 text-[11px] transition-colors",
                viewMode === "3d"
                  ? "bg-[#C6F432] text-[#0B0B0C] font-semibold"
                  : "text-[#A1A1AA] hover:text-white"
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
                  <p className="text-[10px] font-medium uppercase tracking-wider text-[#71717A]">
                    {zone}
                  </p>
                  <div className="grid grid-cols-2 gap-2 sm:grid-cols-5">
                    {zoneTables.map((t) => {
                      const selected = selectedTable === t.number;
                      return (
                        <button
                          key={t.id}
                          type="button"
                          onClick={() => onSelectTable?.(selected ? null : t.number)}
                          aria-pressed={selected}
                          title={`${t.number} · ${t.status} · ${t.guests}/${t.seats} guests${t.bill ? ` · ${formatINR(t.bill)}` : ""}`}
                          className={cn(
                            "flex min-h-[58px] flex-col items-start justify-between rounded-[6px] border p-2 text-left transition-colors",
                            selected
                              ? "border-white bg-[#202023]"
                              : "border-[#303034] bg-[#0B0B0C] hover:bg-[#202023]"
                          )}
                        >
                          <div className="flex w-full items-center justify-between gap-1">
                            <span className="text-[11px] font-semibold text-white tabular-nums">
                              {t.number}
                            </span>
                            <span
                              className={cn(
                                "h-2 w-2 shrink-0 rounded-[2px]",
                                t.status === "Occupied"
                                  ? "bg-[#C6F432]"
                                  : t.status === "Reserved"
                                    ? "bg-[#F59E0B]"
                                    : "border border-[#52525B] bg-[#303034]"
                              )}
                              aria-hidden="true"
                            />
                          </div>
                          <span className="text-[10px] text-[#A1A1AA] tabular-nums">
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
          <p className="mt-3 text-[11px] text-[#71717A]">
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
