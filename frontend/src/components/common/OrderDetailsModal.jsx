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

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-lg">
        <DialogHeader>
          <div className="flex flex-wrap items-center gap-2.5">
            <DialogTitle className="tabular-nums text-lg">{order.id}</DialogTitle>
            <span className="inline-flex items-center gap-1.5 text-xs text-[#A1A1AA]">
              <span
                className="h-1.5 w-1.5 rounded-full"
                style={{
                  backgroundColor:
                    order.orderStatus === "Held"
                      ? "#EF4444"
                      : order.orderStatus === "Rejected"
                        ? "#EF4444"
                        : order.orderStatus === "Ready" || order.orderStatus === "Served"
                          ? "#C6F432"
                          : "#F59E0B",
                }}
              />
              {order.orderStatus}
            </span>
            {pendingSync && (
              <span className="inline-flex items-center gap-1 text-[11px] font-medium text-[#F59E0B]">
                <Clock className="h-3 w-3" />
                Pending sync
              </span>
            )}
          </div>
          <DialogDescription>
            {order.customer} · {order.phone} · {order.table} · {order.time}
          </DialogDescription>
        </DialogHeader>

        {/* Line Items */}
        <div className="rounded-[6px] border border-[#303034] bg-[#0B0B0C]/60">
          <div className="divide-y divide-[#303034]/70 text-xs">
            {order.items.map((item) => (
              <div
                key={item.name}
                className="flex items-center justify-between px-3.5 py-2"
              >
                <div className="flex items-center gap-2.5">
                  <span className="w-6 text-[#A1A1AA] tabular-nums">{item.qty}×</span>
                  <span className="text-white">{item.name}</span>
                </div>
                <span className="text-white tabular-nums">
                  {formatINR(item.price * item.qty)}
                </span>
              </div>
            ))}
          </div>
          <Separator />
          <div className="space-y-1 px-3.5 py-2.5 text-xs">
            <div className="flex justify-between text-[#A1A1AA]">
              <span>Subtotal</span>
              <span className="tabular-nums">{formatINR(order.subtotal)}</span>
            </div>
            <div className="flex justify-between text-[#A1A1AA]">
              <span>GST (5%)</span>
              <span className="tabular-nums">{formatINR(order.gst)}</span>
            </div>
            <div className="flex justify-between pt-1 text-sm font-semibold text-white">
              <span>Total · {order.paymentMethod} ({order.paymentStatus})</span>
              <span className="tabular-nums">{formatINR(order.amount)}</span>
            </div>
          </div>
        </div>

        {/* Fraud Check Summary */}
        <div className="rounded-[6px] border border-[#303034] bg-[#202023]/40 p-3.5 space-y-2 text-xs">
          <div className="flex items-center justify-between">
            <span className="flex items-center gap-1.5 font-medium text-white">
              {order.riskScore >= 70 && (
                <AlertTriangle className="h-3.5 w-3.5 text-[#EF4444]" />
              )}
              Risk score:{" "}
              <span
                className="tabular-nums"
                style={{
                  color:
                    order.riskScore >= 70
                      ? "#EF4444"
                      : order.riskScore >= 40
                        ? "#F59E0B"
                        : "#FFFFFF",
                }}
              >
                {order.riskScore}/100
              </span>
            </span>
            <span className="text-[#A1A1AA]">{order.fraudStatus}</span>
          </div>

          {order.reasons?.length > 0 ? (
            <ul className="space-y-1 pl-4 text-[11px] text-[#A1A1AA] list-disc">
              {order.reasons.map((reason) => (
                <li key={reason}>{reason}</li>
              ))}
            </ul>
          ) : (
            <p className="text-[11px] text-[#A1A1AA]">
              QR token valid, GPS inside floor boundary, no repeat burst detected.
            </p>
          )}

          <p className="pt-1 font-mono text-[10px] text-[#71717A]">
            Idempotency key: {order.idempotencyKey}
          </p>
        </div>

        <DialogFooter>
          {isHeld && !pendingSync && (
            <>
              <Button
                variant="danger"
                onClick={() => onReject?.(order.id)}
              >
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
