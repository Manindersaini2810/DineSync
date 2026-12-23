import React from "react";
import { Card, CardHeader, CardTitle } from "@/components/ui/card";

function formatSyncTime(date) {
  if (!date) return "Just now";
  return new Intl.DateTimeFormat("en-IN", {
    hour: "numeric",
    minute: "2-digit",
  }).format(date);
}

export function SystemHealth({
  services = [],
  syncState = "synced",
  pendingCount = 0,
  lastSyncedAt,
}) {
  return (
    <Card aria-label="Service status" className="flex h-full flex-col overflow-hidden">
      <CardHeader className="flex-row items-center justify-between gap-2 space-y-0 border-b border-[#303034] px-4 py-3 sm:px-5">
        <CardTitle>Service status</CardTitle>
        <span className="text-[11px] text-[#A1A1AA]">Demo data</span>
      </CardHeader>

      <ul className="flex-1 divide-y divide-[#303034]/70 text-xs">
        {services.map((svc) => {
          const isSync = svc.id === "sync";
          const label =
            isSync && syncState === "offline"
              ? "Offline"
              : isSync && syncState === "syncing"
                ? "Syncing"
                : svc.status;

          const dotColor =
            isSync && (syncState === "offline" || syncState === "syncing")
              ? "#F59E0B"
              : "#C6F432";

          return (
            <li
              key={svc.id}
              className="flex items-center justify-between gap-3 px-4 py-2.5 sm:px-5"
            >
              <div className="min-w-0">
                <p className="font-medium text-white truncate">{svc.name}</p>
                {isSync && (
                  <p className="text-[11px] text-[#A1A1AA] tabular-nums">
                    Last synced {formatSyncTime(lastSyncedAt)} · {pendingCount} pending
                  </p>
                )}
              </div>

              <span className="inline-flex shrink-0 items-center gap-1.5 text-[11px] text-[#A1A1AA]">
                <span
                  className="h-1.5 w-1.5 rounded-full"
                  style={{ backgroundColor: dotColor }}
                  aria-hidden="true"
                />
                {label}
              </span>
            </li>
          );
        })}
      </ul>
    </Card>
  );
}

export default SystemHealth;
