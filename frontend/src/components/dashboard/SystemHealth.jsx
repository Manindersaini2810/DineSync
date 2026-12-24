import React from "react";
import { AlertTriangle, CheckCircle2, RefreshCw } from "lucide-react";
import { PopText } from "@/components/ui/curtain-heading";

function formatSyncTime(date) {
  if (!date) return "Just now";
  return new Intl.DateTimeFormat("en-IN", {
    hour: "numeric",
    minute: "2-digit",
  }).format(date);
}

/**
 * Quiet service status footer rail sitting directly on Midnight Black.
 */
export function SystemHealth({
  services = [],
  syncState = "synced",
  pendingCount = 0,
  lastSyncedAt,
}) {
  return (
    <footer
      aria-label="Service status"
      className="flex flex-col gap-3 border-t border-border pt-5 text-xs text-muted sm:flex-row sm:items-center sm:justify-between"
    >
      <div className="flex flex-wrap items-center gap-x-6 gap-y-2">
        <PopText tag="span" className="font-display text-sm font-medium text-foreground">
          Service status
        </PopText>

        {services.map((svc) => {
          const isSync = svc.id === "sync";
          const label =
            isSync && syncState === "offline"
              ? "Offline"
              : isSync && syncState === "syncing"
                ? "Syncing"
                : svc.status;
          const isWarn = isSync && (syncState === "offline" || syncState === "syncing");

          return (
            <span
              key={svc.id}
              className="inline-flex items-center gap-1.5"
            >
              {isSync && syncState === "syncing" ? (
                <RefreshCw className="h-3.5 w-3.5 animate-spin text-warning" aria-hidden="true" />
              ) : isWarn ? (
                <AlertTriangle className="h-3.5 w-3.5 text-warning" aria-hidden="true" />
              ) : (
                <CheckCircle2 className="h-3.5 w-3.5 text-lime" aria-hidden="true" />
              )}
              <span className="text-foreground">{svc.name}:</span>
              <span className={isWarn ? "text-warning font-medium" : "text-muted"}>
                {label}
              </span>
              {isSync && (
                <span className="text-dim tabular-nums">
                  (last synced {formatSyncTime(lastSyncedAt)}, {pendingCount} pending)
                </span>
              )}
            </span>
          );
        })}
      </div>

      <span className="shrink-0 text-[11px] text-dim">
        Demo data
      </span>
    </footer>
  );
}

export default SystemHealth;
