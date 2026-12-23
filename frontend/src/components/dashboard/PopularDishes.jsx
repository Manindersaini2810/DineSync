import React from "react";
import { Card, CardHeader, CardTitle } from "@/components/ui/card";
import { cn } from "@/lib/utils";
import { formatINR } from "@/utils/formatters";

/**
 * Ranked list of top-selling dishes with square local thumbnails.
 */
export function PopularDishes({ dishes = [] }) {
  return (
    <Card aria-label="Popular dishes" className="flex h-full flex-col overflow-hidden">
      <CardHeader className="flex-row items-center justify-between gap-2 space-y-0 border-b border-[#303034] px-4 py-3 sm:px-5">
        <CardTitle>Popular dishes</CardTitle>
        <span className="text-[11px] text-[#A1A1AA]">Today</span>
      </CardHeader>

      <ol className="flex-1 divide-y divide-[#303034]/70">
        {dishes.map((dish, idx) => (
          <li key={dish.id} className="flex items-center gap-3 px-4 py-2.5 sm:px-5">
            <span className="w-4 text-[11px] font-medium text-[#71717A] tabular-nums">
              {idx + 1}
            </span>

            <img
              src={dish.image}
              alt={dish.name}
              className={cn(
                "h-10 w-10 shrink-0 rounded-[6px] border border-[#303034] object-cover",
                !dish.available && "opacity-40 grayscale"
              )}
            />

            <div className="min-w-0 flex-1">
              <div className="flex items-center justify-between gap-2">
                <p className="truncate text-xs font-medium text-white">{dish.name}</p>
                <span className="shrink-0 text-xs text-white tabular-nums">
                  {formatINR(dish.price)}
                </span>
              </div>
              <div className="mt-0.5 flex items-center justify-between gap-2 text-[11px]">
                <span className="text-[#A1A1AA] tabular-nums">
                  {dish.orders} orders
                </span>
                <span className="inline-flex items-center gap-1.5 text-[#A1A1AA]">
                  <span
                    className={cn(
                      "h-1.5 w-1.5 rounded-full",
                      dish.available ? "bg-[#C6F432]" : "bg-[#EF4444]"
                    )}
                    aria-hidden="true"
                  />
                  {dish.available ? "Available" : "Out"}
                </span>
              </div>
            </div>
          </li>
        ))}
      </ol>
    </Card>
  );
}

export default PopularDishes;
