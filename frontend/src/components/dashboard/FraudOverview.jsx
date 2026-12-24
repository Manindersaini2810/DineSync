import React, { useState } from "react";
import { Link } from "react-router-dom";
import { AlertTriangle, Check, ChevronDown, Clock, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardHeader, CardTitle } from "@/components/ui/card";
import { EmptyState } from "@/components/common/EmptyState";
import { formatINR } from "@/utils/formatters";
import { cn } from "@/lib/utils";

/**
 * Priority fraud review queue.
 * Shows at most 2 cases; only the first is expanded by default.
 */
export function FraudOverview({
  summary,
  orders = [],
  isOrderPendingSync,
  highlightId,
  onApprove,
  onReject,
  onViewOrder,
}) {
  const queue = orders
    .filter((o) => o.fraudStatus === "Pending review")
    .sort((a, b) => b.riskScore - a.riskScore)
    .slice(0, 2);

  const [expandedId, setExpandedId] = useState(null);

  return (
    <Card aria-label="Fraud review queue" className="overflow-hidden">
      <CardHeader className="flex-row items-center justify-between gap-2 space-y-0 border-b border-border px-4 py-3 sm:px-5">
        <CardTitle>Fraud review</CardTitle>
        <Link
          to="/fraud"
          className="text-[11px] font-medium text-muted hover:text-foreground transition-colors"
        >
          View all
        </Link>
      </CardHeader>

      {/* Compact summary row */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border/70 px-4 py-2 text-[11px] tabular-nums sm:px-5">
        <div className="flex items-center gap-3 text-muted">
          <span>
            <strong className="font-semibold text-foreground">{summary?.verified ?? 82}</strong>{" "}
            verified
          </span>
          <span>
            <strong className="font-semibold text-danger">{summary?.suspicious ?? 4}</strong>{" "}
            suspicious
          </span>
        </div>
        <span className="text-muted">Avg risk {summary?.avgRisk ?? 18}/100</span>
      </div>

      {/* Up to 2 fraud cases */}
      <div className="divide-y divide-border/80">
        {queue.length === 0 ? (
          <EmptyState
            title="Review queue clear"
            description="No held orders waiting for review."
          />
        ) : (
          queue.map((order, idx) => {
            const pendingSync = isOrderPendingSync?.(order.id);
            const highRisk = order.riskScore >= 70;
            const isExpanded = expandedId ? expandedId === order.id : idx === 0;

            if (!isExpanded) {
              return (
                <button
                  key={order.id}
                  type="button"
                  onClick={() => setExpandedId(order.id)}
                  className={cn(
                    "flex w-full items-center justify-between gap-2 px-4 py-3 text-left text-xs transition-colors hover:bg-raised/60 sm:px-5",
                    highlightId === order.id && "ds-alert-flash"
                  )}
                >
                  <div className="flex min-w-0 items-center gap-2">
                    <span className="font-semibold text-foreground tabular-nums shrink-0">
                      {order.id}
                    </span>
                    <span className="truncate text-muted">
                      {order.table}: {order.reasons?.[0] || "Needs review"}
                    </span>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <span
                      className={cn(
                        "font-semibold tabular-nums",
                        highRisk ? "text-danger" : "text-warning"
                      )}
                    >
                      {order.riskScore}/100
                    </span>
                    <ChevronDown className="h-3.5 w-3.5 text-dim" />
                  </div>
                </button>
              );
            }

            return (
              <div
                key={order.id}
                className={cn(
                  "px-4 py-3.5 space-y-2.5 sm:px-5",
                  highlightId === order.id && "ds-alert-flash"
                )}
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => onViewOrder?.(order)}
                        className="text-sm font-semibold text-foreground hover:underline tabular-nums"
                      >
                        {order.id}
                      </button>
                      <span className="text-[11px] text-muted tabular-nums">
                        {order.table} ({formatINR(order.amount)})
                      </span>
                    </div>
                    <p className="mt-0.5 text-[11px] text-muted">
                      {order.customer} at {order.time}
                    </p>
                  </div>

                  <span
                    className={cn(
                      "inline-flex items-center gap-1 text-xs font-semibold tabular-nums shrink-0",
                      highRisk ? "text-danger" : "text-warning"
                    )}
                  >
                    <AlertTriangle className="h-3.5 w-3.5" />
                    {order.riskScore}/100
                  </span>
                </div>

                {order.reasons?.length > 0 && (
                  <ul className="space-y-1 text-[11px] text-muted">
                    {order.reasons.map((reason) => (
                      <li key={reason} className="flex items-start gap-2">
                        <span
                          className={cn(
                            "mt-1.5 h-1 w-1 shrink-0 rounded-full",
                            highRisk ? "bg-danger" : "bg-warning"
                          )}
                          aria-hidden="true"
                        />
                        <span>{reason}</span>
                      </li>
                    ))}
                  </ul>
                )}

                {pendingSync ? (
                  <div className="flex items-center gap-1.5 pt-0.5 text-[11px] font-medium text-warning">
                    <Clock className="h-3.5 w-3.5" />
                    Pending sync
                  </div>
                ) : (
                  <div className="flex items-center gap-2 pt-0.5">
                    <Button size="sm" onClick={() => onApprove?.(order.id)}>
                      <Check className="h-3 w-3" />
                      Approve
                    </Button>
                    <Button
                      size="sm"
                      variant="danger"
                      onClick={() => onReject?.(order.id)}
                    >
                      <X className="h-3 w-3" />
                      Reject
                    </Button>
                  </div>
                )}
              </div>
            );
          })
        )}
      </div>
    </Card>
  );
}

export default FraudOverview;
