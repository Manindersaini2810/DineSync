import React from "react";
import { Card, CardHeader, CardTitle } from "@/components/ui/card";
import { PopText } from "@/components/ui/curtain-heading";
import { cn } from "@/lib/utils";
import { formatINR } from "@/utils/formatters";

export function PopularDishes({ dishes = [] }) {
  const maxOrders = Math.max(1, ...dishes.map((d) => d.orders || 0));

  return (
    <Card aria-label="Popular dishes" className="flex h-full flex-col overflow-hidden">
      <CardHeader className="flex-row items-center justify-between gap-2 space-y-0 border-b border-border">
        <CardTitle>Most ordered today</CardTitle>
        <span className="text-xs text-muted">Top {dishes.length}</span>
      </CardHeader>

      <ol className="flex-1 divide-y divide-border/80">
        {dishes.map((dish, idx) => {
          const share = Math.round((dish.orders / maxOrders) * 100);
          return (
            <li key={dish.id} className="group flex items-center gap-3.5 px-5 py-3 transition-colors duration-150 hover:bg-hover-surface/70">
              <span className="w-5 font-display text-base font-medium text-muted tabular-nums transition-colors duration-150 group-hover:text-lime">
                {idx + 1}.
              </span>

              <img
                src={dish.image}
                alt={dish.name}
                width={48}
                height={48}
                className={cn(
                  "h-12 w-12 shrink-0 rounded-md border border-border object-cover transition-colors duration-150 group-hover:border-lime-ring",
                  !dish.available && "opacity-45 grayscale"
                )}
              />

              <div className="min-w-0 flex-1 space-y-1.5">
                <div className="flex items-baseline justify-between gap-3">
                  <PopText tag="p" className="truncate text-[13px] font-semibold text-foreground">
                    {dish.name}
                  </PopText>
                  <span className="shrink-0 text-xs font-semibold text-foreground tabular-nums">
                    {formatINR(dish.price)}
                  </span>
                </div>

                <div className="flex items-center gap-3">
                  <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-raised">
                    <div
                      className={cn(
                        "h-full rounded-full",
                        dish.available ? "bg-lime" : "bg-dim"
                      )}
                      style={{ width: `${share}%` }}
                    />
                  </div>
                  <span className="shrink-0 text-[11px] text-muted tabular-nums w-16 text-right">
                    {dish.orders} sold
                  </span>
                  <span
                    className={cn(
                      "shrink-0 w-14 text-right text-[11px] font-medium",
                      dish.available ? "text-lime" : "text-danger"
                    )}
                  >
                    {dish.available ? "In stock" : "86'd"}
                  </span>
                </div>
              </div>
            </li>
          );
        })}
      </ol>
    </Card>
  );
}

export default PopularDishes;
