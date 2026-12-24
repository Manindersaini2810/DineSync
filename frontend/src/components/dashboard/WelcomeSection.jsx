import React from "react";
import { SegmentedControl } from "@/components/ui/segmented-control";
import { CurtainHeading } from "@/components/ui/curtain-heading";

/**
 * Resend-inspired stark editorial greeting: weight-400 serif display + clean Inter subtitle.
 */
export function WelcomeSection({
  dateFilters = [],
  activeRange,
  onSelectRange,
  restaurantName,
  pendingReviewCount = 0,
}) {
  const options = dateFilters.map((f) => ({ value: f.id, label: f.label }));

  return (
    <section
      aria-label="Greeting and date range"
      className="ds-enter flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between"
    >
      <div className="min-w-0">
        <CurtainHeading
          tag="h1"
          className="font-display text-3xl sm:text-5xl font-normal leading-[1.06] tracking-[-0.025em] text-foreground"
        >
          Good evening, Admin
        </CurtainHeading>
        <CurtainHeading
          tag="p"
          className="mt-2 text-sm text-muted"
        >
          {`${restaurantName}${
            pendingReviewCount > 0
              ? `: ${pendingReviewCount} held order${pendingReviewCount === 1 ? "" : "s"} waiting on your decision.`
              : ": dinner service is running normally."
          }`}
        </CurtainHeading>
      </div>

      <SegmentedControl
        options={options}
        value={activeRange}
        onValueChange={onSelectRange}
        label="Date range"
        tone="lime"
        size="md"
        className="w-fit shrink-0"
      />
    </section>
  );
}

export default WelcomeSection;
