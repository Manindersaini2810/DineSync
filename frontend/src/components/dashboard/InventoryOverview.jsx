import React from "react";
import { Card, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

export function InventoryOverview({ items = [], onReorder }) {
  const alertCount = items.filter((i) => i.status !== "OK").length;

  return (
    <Card aria-label="Inventory" className="flex h-full flex-col overflow-hidden">
      <CardHeader className="flex-row items-center justify-between gap-2 space-y-0 border-b border-[#303034] px-4 py-3 sm:px-5">
        <CardTitle>Inventory</CardTitle>
        <span className="text-[11px] text-[#A1A1AA] tabular-nums">
          {alertCount} low / critical
        </span>
      </CardHeader>

      <div className="flex-1 divide-y divide-[#303034]/70">
        {items.map((item) => {
          const pct = Math.min(100, Math.round((item.qty / item.max) * 100));
          const needsReorder = item.status === "Low" || item.status === "Critical";

          return (
            <div key={item.id} className="space-y-1.5 px-4 py-2.5 sm:px-5">
              <div className="flex items-center justify-between gap-2 text-xs">
                <div className="min-w-0">
                  <p className="font-medium text-white truncate">{item.name}</p>
                  <p className="text-[11px] text-[#71717A] tabular-nums">
                    {item.qty} {item.unit} left · Reorder at {item.reorderLevel}{" "}
                    {item.unit}
                  </p>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  <span
                    className={cn(
                      "text-[11px] font-medium",
                      item.status === "Critical"
                        ? "text-[#EF4444]"
                        : item.status === "Low"
                          ? "text-[#F59E0B]"
                          : "text-[#A1A1AA]"
                    )}
                  >
                    {item.status}
                  </span>

                  {needsReorder && (
                    <Button
                      variant="secondary"
                      size="sm"
                      disabled={Boolean(item.reordered)}
                      onClick={() => onReorder?.(item)}
                      className="h-6 px-2 text-[11px]"
                    >
                      {item.reordered ? "Ordered" : "Reorder"}
                    </Button>
                  )}
                </div>
              </div>

              <div className="h-1 w-full overflow-hidden rounded-full bg-[#202023]">
                <div
                  className={cn(
                    "h-full rounded-full transition-all",
                    item.status === "Critical"
                      ? "bg-[#EF4444]"
                      : item.status === "Low"
                        ? "bg-[#F59E0B]"
                        : "bg-[#C6F432]"
                  )}
                  style={{ width: `${pct}%` }}
                />
              </div>
            </div>
          );
        })}
      </div>
    </Card>
  );
}

export default InventoryOverview;
