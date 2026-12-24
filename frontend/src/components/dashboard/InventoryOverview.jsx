import React from "react";
import { AlertCircle, AlertTriangle } from "lucide-react";
import { Card, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { PopText } from "@/components/ui/curtain-heading";
import { cn } from "@/lib/utils";

export function InventoryOverview({ items = [], onReorder }) {
  const alertCount = items.filter((i) => i.status !== "OK").length;

  return (
    <Card aria-label="Inventory" className="flex h-full flex-col overflow-hidden">
      <CardHeader className="flex-row items-center justify-between gap-2 space-y-0 border-b border-border">
        <CardTitle>Prep sheet stock</CardTitle>
        <span className="text-xs text-muted tabular-nums">
          {alertCount} need reorder
        </span>
      </CardHeader>

      <div className="flex-1 divide-y divide-border/80">
        {items.map((item) => {
          const pct = Math.min(100, Math.round((item.qty / item.max) * 100));
          const reorderPct = Math.min(100, Math.round((item.reorderLevel / item.max) * 100));
          const needsReorder = item.status === "Low" || item.status === "Critical";

          return (
            <div key={item.id} className="space-y-2 px-5 py-3.5">
              <div className="flex items-center justify-between gap-3">
                <div className="min-w-0">
                  <PopText tag="p" className="font-medium text-[13px] text-foreground truncate">
                    {item.name}
                  </PopText>
                  <PopText tag="p" className="text-[11px] text-muted tabular-nums">
                    {`${item.qty} ${item.unit} left, reorder at ${item.reorderLevel} ${item.unit}`}
                  </PopText>
                </div>

                <div className="flex items-center gap-2.5 shrink-0">
                  <span
                    className={cn(
                      "inline-flex items-center gap-1 text-[11px] font-medium",
                      item.status === "Critical"
                        ? "text-danger"
                        : item.status === "Low"
                          ? "text-warning"
                          : "text-muted"
                    )}
                  >
                    {item.status === "Critical" && (
                      <AlertCircle className="h-3 w-3 shrink-0" aria-hidden="true" />
                    )}
                    {item.status === "Low" && (
                      <AlertTriangle className="h-3 w-3 shrink-0" aria-hidden="true" />
                    )}
                    {item.status}
                  </span>

                  {needsReorder && (
                    <Button
                      variant={item.reordered ? "secondary" : "default"}
                      size="sm"
                      disabled={Boolean(item.reordered)}
                      onClick={() => onReorder?.(item)}
                      className="h-7 px-2.5 text-[11px]"
                    >
                      {item.reordered ? "Ordered" : "Reorder"}
                    </Button>
                  )}
                </div>
              </div>

              {/* Stock bar with physical reorder-threshold tick */}
              <div className="relative h-2 w-full overflow-hidden rounded-full bg-raised">
                <div
                  className={cn(
                    "h-full rounded-full",
                    item.status === "Critical"
                      ? "bg-danger"
                      : item.status === "Low"
                        ? "bg-warning"
                        : "bg-lime"
                  )}
                  style={{ width: `${pct}%` }}
                />
                <span
                  aria-hidden="true"
                  title={`Reorder threshold: ${item.reorderLevel} ${item.unit}`}
                  className="absolute inset-y-0 w-0.5 bg-foreground/60"
                  style={{ left: `${reorderPct}%` }}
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
