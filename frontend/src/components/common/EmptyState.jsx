// Compact muted-surface empty state pattern inspired by 21st.dev Empty Background (id 18266, uiable) — restyled to DineSync tokens.

import React from "react";
import { Inbox } from "lucide-react";
import { Button } from "@/components/ui/button";
import { CurtainHeading } from "@/components/ui/curtain-heading";

export function EmptyState({
  title = "Nothing matches",
  description = "Try clearing your search or changing the filter.",
  actionLabel,
  onAction,
}) {
  return (
    <div className="flex flex-col items-center justify-center bg-raised/50 py-7 px-4 text-center">
      <div className="mb-2 flex h-8 w-8 items-center justify-center rounded-md border border-border bg-card text-lime">
        <Inbox className="h-4 w-4" aria-hidden="true" />
      </div>
      <CurtainHeading tag="h4" center className="text-xs font-medium text-foreground">
        {title}
      </CurtainHeading>
      <CurtainHeading tag="p" center className="mt-0.5 max-w-xs text-[11px] text-muted">
        {description}
      </CurtainHeading>
      {actionLabel && onAction && (
        <Button variant="secondary" size="sm" onClick={onAction} className="mt-3">
          {actionLabel}
        </Button>
      )}
    </div>
  );
}

export default EmptyState;
