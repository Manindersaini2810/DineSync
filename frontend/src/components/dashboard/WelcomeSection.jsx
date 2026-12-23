import React from "react";
import { cn } from "@/lib/utils";

export function WelcomeSection({
  dateFilters = [],
  activeRange,
  onSelectRange,
  restaurantName,
  pendingReviewCount = 0,
}) {
  return (
    <section
      aria-label="Greeting and date range"
      className="ds-enter flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between"
    >
      <div>
        <h2 className="text-xl sm:text-2xl font-semibold tracking-tight text-white">
          Good Evening, Admin
        </h2>
        <p className="mt-0.5 text-xs text-[#A1A1AA]">
          {restaurantName} ·{" "}
          {pendingReviewCount > 0
            ? `${pendingReviewCount} held order${pendingReviewCount === 1 ? "" : "s"} waiting for review`
            : "Dinner service running normally"}
        </p>
      </div>

      {/* Segmented date filter */}
      <div
        role="group"
        aria-label="Date range"
        className="inline-flex w-fit items-center rounded-[6px] border border-[#303034] bg-[#171719] p-0.5"
      >
        {dateFilters.map((filter) => {
          const active = activeRange === filter.id;
          return (
            <button
              key={filter.id}
              type="button"
              onClick={() => onSelectRange(filter.id)}
              aria-pressed={active}
              className={cn(
                "rounded-[4px] px-2.5 py-1 text-xs transition-colors whitespace-nowrap",
                active
                  ? "bg-[#C6F432] text-[#0B0B0C] font-semibold"
                  : "text-[#A1A1AA] hover:text-white"
              )}
            >
              {filter.label}
            </button>
          );
        })}
      </div>
    </section>
  );
}

export default WelcomeSection;
