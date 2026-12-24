// Compact muted-surface empty state pattern inspired by 21st.dev Empty Background (id 18266, uiable) — restyled to DineSync tokens.

import React from "react";
import { Inbox } from "lucide-react";
import { Button } from "@/components/ui/button";

export function EmptyState({
  title = "Nothing matches",
  description = "Try clearing your search or changing the filter.",
  actionLabel,
  onAction,
}) {
  return (
    <div className="flex flex-col items-center justify-center bg-background/40 py-7 px-4 text-center">
      <div className="mb-2 flex h-8 w-8 items-center justify-center rounded-md border border-border bg-raised text-dim">
        <Inbox className="h-4 w-4" aria-hidden="true" />
      </div>
      <p className="text-xs font-medium text-foreground">{title}</p>
      <p className="mt-0.5 max-w-xs text-[11px] text-muted">{description}</p>
      {actionLabel && onAction && (
        <Button variant="secondary" size="sm" onClick={onAction} className="mt-3">
          {actionLabel}
        </Button>
      )}
    </div>
  );
}

export default EmptyState;
