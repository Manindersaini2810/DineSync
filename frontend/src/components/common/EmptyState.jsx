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
    <div className="flex flex-col items-center justify-center py-6 px-4 text-center">
      <Inbox className="h-4 w-4 text-[#71717A] mb-1.5" aria-hidden="true" />
      <p className="text-xs font-medium text-white">{title}</p>
      <p className="mt-0.5 max-w-xs text-[11px] text-[#A1A1AA]">{description}</p>
      {actionLabel && onAction && (
        <Button variant="secondary" size="sm" onClick={onAction} className="mt-2.5">
          {actionLabel}
        </Button>
      )}
    </div>
  );
}

export default EmptyState;
