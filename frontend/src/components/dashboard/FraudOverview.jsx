import React, { useState } from "react";
import { Link } from "react-router-dom";
import { AlertTriangle, Check, ChevronDown, Clock, ShieldCheck, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardHeader, CardTitle } from "@/components/ui/card";
import { EmptyState } from "@/components/common/EmptyState";
import { PopText } from "@/components/ui/curtain-heading";
import { formatINR } from "@/utils/formatters";
import { cn } from "@/lib/utils";

/**
 * Security check ticket slip — feels like a real pass/review ticket rather than a generic widget.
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
      <CardHeader className="flex-row items-center justify-between gap-2 space-y-0 border-b border-border">
        <div className="flex items-center gap-2">
          <CardTitle>Held for review</CardTitle>
        </div>
        <Link
          to="/fraud"
          className="text-xs font-medium text-lime hover:underline"
        >
          View all
        </Link>
      </CardHeader>

      {/* Quiet shift tally */}
      <div className="grid grid-cols-3 divide-x divide-border border-b border-border text-center text-xs tabular-nums">
        <div className="py-3 px-2">
          <p className="font-display text-xl font-normal leading-none text-foreground">
            {summary?.verified ?? 82}
          </p>
          <p className="mt-1 text-[11px] text-dim">Verified</p>
        </div>
        <div className="py-3 px-2">
          <p className="font-display text-xl font-normal leading-none text-danger">
            {summary?.suspicious ?? 4}
          </p>
          <p className="mt-1 text-[11px] text-dim">Flagged</p>
        </div>
        <div className="py-3 px-2">
          <p className="font-display text-xl font-normal leading-none text-foreground">
            {summary?.avgRisk ?? 18}
          </p>
          <p className="mt-1 text-[11px] text-dim">Avg risk</p>
        </div>
      </div>

      {/* Ticket stack */}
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
                    "flex w-full items-center justify-between gap-2 px-5 py-3 text-left text-xs transition-colors hover:bg-raised/70",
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
                    <span className="inline-flex items-center gap-1 font-semibold tabular-nums">
                      <AlertTriangle
                        className={cn(
                          "h-3 w-3 shrink-0",
                          highRisk ? "text-danger" : "text-warning"
                        )}
                        aria-hidden="true"
                      />
                      <span className={highRisk ? "text-danger" : "text-warning"}>
                        {order.riskScore}/100
                      </span>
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
                  "bg-lime-soft border-l-[3px] border-l-lime px-5 py-4 space-y-3",
                  highlightId === order.id && "ds-alert-flash"
                )}
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <button
                      type="button"
                      onClick={() => onViewOrder?.(order)}
                      className="font-mono text-sm font-medium leading-none text-foreground hover:underline tabular-nums"
                    >
                      {order.id}
                    </button>
                    <p className="mt-1 text-xs text-muted tabular-nums">
                      {order.customer}, {order.table} ({formatINR(order.amount)})
                    </p>
                  </div>

                  <span
                    className={cn(
                      "inline-flex items-center gap-1 text-xs font-semibold tabular-nums shrink-0",
                      highRisk ? "text-danger" : "text-warning"
                    )}
                  >
                    <AlertTriangle className="h-3.5 w-3.5" aria-hidden="true" />
                    {order.riskScore}/100
                  </span>
                </div>

                {order.reasons?.length > 0 && (
                  <ul className="ds-ticket-rule pt-3 space-y-1.5 text-xs text-foreground">
                    {order.reasons.map((reason) => (
                      <li key={reason} className="flex items-start gap-2">
                        <span
                          className={cn(
                            "mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full",
                            highRisk ? "bg-danger" : "bg-warning"
                          )}
                          aria-hidden="true"
                        />
                        <span>{reason}</span>
                      </li>
                    ))}
                  </ul>
                )}

                <div className="ds-ticket-rule pt-3">
                  {pendingSync ? (
                    <div className="flex items-center gap-1.5 text-xs font-medium text-warning">
                      <Clock className="h-3.5 w-3.5" aria-hidden="true" />
                      Pending sync
                    </div>
                  ) : (
                    <div className="flex items-center gap-2">
                      <Button size="sm" onClick={() => onApprove?.(order.id)} className="flex-1 h-8">
                        <Check className="h-3.5 w-3.5" />
                        Approve
                      </Button>
                      <Button
                        size="sm"
                        variant="danger"
                        onClick={() => onReject?.(order.id)}
                        className="flex-1 h-8"
                      >
                        <X className="h-3.5 w-3.5" />
                        Reject
                      </Button>
                    </div>
                  )}
                </div>
              </div>
            );
          })
        )}
      </div>

      {queue.length > 0 && (
        <div className="flex items-center gap-1.5 border-t border-border bg-raised/50 px-5 py-2 text-[11px] text-muted">
          <ShieldCheck className="h-3.5 w-3.5 shrink-0 text-lime" aria-hidden="true" />
          <PopText tag="span">Held orders stay off the kitchen screen until reviewed.</PopText>
        </div>
      )}
    </Card>
  );
}

export default FraudOverview;
