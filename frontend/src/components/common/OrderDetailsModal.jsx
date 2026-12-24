import React from "react";
import { AlertTriangle, Check, Clock, X } from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Separator } from "@/components/ui/separator";
import { cn } from "@/lib/utils";
import { formatINR } from "@/utils/formatters";

export function OrderDetailsModal({
  order,
  open,
  onOpenChange,
  pendingSync = false,
  onApprove,
  onReject,
  onAdvanceStatus,
}) {
  if (!order) return null;

  const isHeld = order.fraudStatus === "Pending review";
  const nextStatusMap = {
    Preparing: "Ready",
    Ready: "Served",
  };
  const nextStatus = nextStatusMap[order.orderStatus];

  const dotClass =
    order.orderStatus === "Held" || order.orderStatus === "Rejected"
      ? "bg-danger"
      : order.orderStatus === "Ready" || order.orderStatus === "Served"
        ? "bg-primary"
        : "bg-warning";

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-lg">
        <DialogHeader>
          <div className="flex flex-wrap items-center gap-2.5">
            <DialogTitle className="tabular-nums text-lg">{order.id}</DialogTitle>
            <span className="inline-flex items-center gap-1.5 text-xs text-muted">
              <span className={cn("h-1.5 w-1.5 rounded-full", dotClass)} aria-hidden="true" />
              {order.orderStatus}
            </span>
            {pendingSync && (
              <span className="inline-flex items-center gap-1 text-[11px] font-medium text-warning">
                <Clock className="h-3 w-3" />
                Pending sync
              </span>
            )}
          </div>
          <DialogDescription>
            {order.customer} / {order.phone} / {order.table} / {order.time}
          </DialogDescription>
        </DialogHeader>

        {/* Line Items */}
        <div className="rounded-md border border-border bg-background">
          <div className="divide-y divide-border/70 text-xs">
            {order.items.map((item) => (
              <div
                key={item.name}
                className="flex items-center justify-between px-3.5 py-2"
              >
                <div className="flex items-center gap-2.5">
                  <span className="w-6 text-muted tabular-nums">{item.qty}×</span>
                  <span className="text-foreground">{item.name}</span>
                </div>
                <span className="text-foreground tabular-nums">
                  {formatINR(item.price * item.qty)}
                </span>
              </div>
            ))}
          </div>
          <Separator />
          <div className="space-y-1 px-3.5 py-2.5 text-xs">
            <div className="flex justify-between text-muted">
              <span>Subtotal</span>
              <span className="tabular-nums">{formatINR(order.subtotal)}</span>
            </div>
            <div className="flex justify-between text-muted">
              <span>GST (5%)</span>
              <span className="tabular-nums">{formatINR(order.gst)}</span>
            </div>
            <div className="flex justify-between pt-1 text-sm font-semibold text-foreground">
              <span>Total ({order.paymentMethod}, {order.paymentStatus})</span>
              <span className="tabular-nums">{formatINR(order.amount)}</span>
            </div>
          </div>
        </div>

        {/* Fraud Check Summary */}
        <div className="rounded-md border border-border bg-raised/50 p-3.5 space-y-2 text-xs">
          <div className="flex items-center justify-between">
            <span className="flex items-center gap-1.5 font-medium text-foreground">
              {order.riskScore >= 70 && (
                <AlertTriangle className="h-3.5 w-3.5 text-danger" />
              )}
              Risk score:{" "}
              <span
                className={cn(
                  "tabular-nums",
                  order.riskScore >= 70
                    ? "text-danger"
                    : order.riskScore >= 40
                      ? "text-warning"
                      : "text-foreground"
                )}
              >
                {order.riskScore}/100
              </span>
            </span>
            <span className="text-muted">{order.fraudStatus}</span>
          </div>

          {order.reasons?.length > 0 ? (
            <ul className="space-y-1 pl-4 text-[11px] text-muted list-disc">
              {order.reasons.map((reason) => (
                <li key={reason}>{reason}</li>
              ))}
            </ul>
          ) : (
            <p className="text-[11px] text-muted">
              QR token valid, GPS inside floor boundary, no repeat burst detected.
            </p>
          )}

          <p className="pt-1 text-[11px] text-dim">
            Idempotency key:{" "}
            <code className="font-mono text-[10px] text-muted">
              {order.idempotencyKey}
            </code>
          </p>
        </div>

        <DialogFooter>
          {isHeld && !pendingSync && (
            <>
              <Button variant="danger" onClick={() => onReject?.(order.id)}>
                <X className="h-3.5 w-3.5" />
                Reject order
              </Button>
              <Button onClick={() => onApprove?.(order.id)}>
                <Check className="h-3.5 w-3.5" />
                Approve to kitchen
              </Button>
            </>
          )}
          {!isHeld && nextStatus && (
            <Button onClick={() => onAdvanceStatus?.(order.id, nextStatus)}>
              Mark {nextStatus.toLowerCase()}
            </Button>
          )}
          <Button variant="secondary" onClick={() => onOpenChange(false)}>
            Close
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

export default OrderDetailsModal;
