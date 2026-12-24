import React, { useCallback, useEffect, useMemo, useState } from "react";
import {
  AlertTriangle,
  Check,
  CheckCircle2,
  Clock,
  KeyRound,
  MapPin,
  ShieldAlert,
  ShieldCheck,
  X,
} from "lucide-react";
import { DashboardLayout } from "@/components/layout/DashboardLayout";
import { CurtainHeading } from "@/components/ui/curtain-heading";
import { Card, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { SegmentedControl } from "@/components/ui/segmented-control";
import { OrderDetailsModal } from "@/components/common/OrderDetailsModal";
import { EmptyState } from "@/components/common/EmptyState";
import { ErrorState } from "@/components/common/ErrorState";
import { Skeleton } from "@/components/ui/skeleton";
import { getDashboardOverview, getRestaurants } from "@/services/dashboardService";
import { useSyncQueue } from "@/hooks/useSyncQueue";
import { formatINR } from "@/utils/formatters";
import { cn } from "@/lib/utils";

const FILTER_OPTIONS = [
  { value: "All", label: "All" },
  { value: "Pending review", label: "Pending" },
  { value: "Verified", label: "Verified" },
  { value: "Rejected", label: "Rejected" },
];

const RULES = [
  {
    id: "gps",
    icon: MapPin,
    name: "Floor GPS boundary",
    detail: "Flags QR orders submitted outside 120 m of the dining room perimeter.",
    state: "Active",
  },
  {
    id: "otp",
    icon: KeyRound,
    name: "OTP verification challenge",
    detail: "Holds high-value or anomalous orders until a one-time code passes.",
    state: "Active",
  },
  {
    id: "burst",
    icon: Clock,
    name: "Repeat-attempt throttle",
    detail: "Catches three or more unconfirmed attempts from the same table inside 5 min.",
    state: "Active",
  },
  {
    id: "idem",
    icon: ShieldCheck,
    name: "Idempotency key lock",
    detail: "Applies each approve or reject action once when reconnecting offline.",
    state: "Active",
  },
];

export function FraudDetection() {
  const [restaurants, setRestaurants] = useState([]);
  const [selectedRestaurant, setSelectedRestaurant] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [data, setData] = useState(null);
  const [searchQuery, setSearchQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState("All");
  const [modalOrderId, setModalOrderId] = useState(null);
  const [toast, setToast] = useState(null);

  const notify = useCallback((message) => {
    setToast(message);
    window.setTimeout(() => setToast(null), 3000);
  }, []);

  const applyAction = useCallback((action) => {
    setData((prev) => {
      if (!prev) return prev;
      if (action.type !== "APPROVE_ORDER" && action.type !== "REJECT_ORDER") return prev;

      const isApprove = action.type === "APPROVE_ORDER";
      const target = prev.orders.find((o) => o.id === action.orderId);
      if (!target || target.fraudStatus !== "Pending review") return prev;

      const nextOrders = prev.orders.map((o) =>
        o.id === action.orderId
          ? {
              ...o,
              fraudStatus: isApprove ? "Verified" : "Rejected",
              orderStatus: isApprove ? "Preparing" : "Rejected",
              paymentStatus: isApprove ? o.paymentStatus : "Refunded",
            }
          : o
      );

      const nextFraud = {
        ...prev.fraudSummary,
        pending: Math.max(0, prev.fraudSummary.pending - 1),
        verified: isApprove ? prev.fraudSummary.verified + 1 : prev.fraudSummary.verified,
        suspicious: isApprove
          ? Math.max(0, prev.fraudSummary.suspicious - 1)
          : prev.fraudSummary.suspicious,
      };

      return { ...prev, orders: nextOrders, fraudSummary: nextFraud };
    });
  }, []);

  const sync = useSyncQueue(applyAction, notify);

  useEffect(() => {
    getRestaurants().then((list) => {
      setRestaurants(list);
      setSelectedRestaurant(list[0] || null);
    });
  }, []);

  const loadData = useCallback(async () => {
    if (!selectedRestaurant) return;
    setLoading(true);
    setError(null);
    try {
      const result = await getDashboardOverview({
        restaurantId: selectedRestaurant.id,
        range: "30d",
      });
      setData(result);
    } catch (err) {
      setError(err?.message || "Could not load fraud monitor.");
    } finally {
      setLoading(false);
    }
  }, [selectedRestaurant]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const handleApprove = (orderId) => {
    const res = sync.dispatchAction({ type: "APPROVE_ORDER", orderId });
    if (!res.queued) notify(`${orderId} approved to kitchen.`);
  };

  const handleReject = (orderId) => {
    const res = sync.dispatchAction({ type: "REJECT_ORDER", orderId });
    if (!res.queued) notify(`${orderId} rejected and refunded.`);
  };

  const pendingOrders = useMemo(
    () =>
      (data?.orders || [])
        .filter((o) => o.fraudStatus === "Pending review")
        .sort((a, b) => b.riskScore - a.riskScore),
    [data]
  );

  const filteredLog = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return (data?.orders || []).filter((o) => {
      if (statusFilter !== "All" && o.fraudStatus !== statusFilter) return false;
      if (!q) return true;
      return (
        o.id.toLowerCase().includes(q) ||
        o.customer.toLowerCase().includes(q) ||
        o.table.toLowerCase().includes(q) ||
        o.reasons.some((r) => r.toLowerCase().includes(q))
      );
    });
  }, [data, statusFilter, searchQuery]);

  const modalOrder = data?.orders?.find((o) => o.id === modalOrderId) || null;
  const criticalInventoryCount =
    data?.inventory?.filter((i) => i.status === "Critical").length ?? 0;

  return (
    <DashboardLayout
      restaurants={restaurants}
      selectedRestaurant={selectedRestaurant}
      onSelectRestaurant={setSelectedRestaurant}
      searchQuery={searchQuery}
      onSearchChange={setSearchQuery}
      notifications={data?.notifications || []}
      syncState={sync.syncState}
      pendingCount={sync.pendingCount}
      onToggleOffline={() => sync.toggleSimulatedOffline()}
      pendingFraudCount={pendingOrders.length}
      criticalInventoryCount={criticalInventoryCount}
      layoutKey={`fraud-${loading}-${selectedRestaurant?.id}-${pendingOrders.length}`}
      onLogout={() => notify("Signed out (demo session).")}
    >
      <div className="space-y-6">
        <section className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <CurtainHeading
              tag="h1"
              className="font-display text-3xl sm:text-4xl font-normal leading-[1.08] tracking-[-0.025em] text-foreground"
            >
              Fraud detection
            </CurtainHeading>
            <CurtainHeading tag="p" className="mt-1.5 text-sm text-muted">
              Review held QR orders, inspect risk signals, and manage active verification rules.
            </CurtainHeading>
          </div>
          <span className="text-xs text-dim">Demo data</span>
        </section>

        {loading && !data ? (
          <div className="space-y-5">
            <Skeleton className="h-24 w-full" />
            <Skeleton className="h-64 w-full" />
          </div>
        ) : error ? (
          <ErrorState description={error} onRetry={loadData} />
        ) : data ? (
          <>
            {/* Summary strip */}
            <section className="ds-sheet grid grid-cols-2 divide-y divide-border md:grid-cols-4 md:divide-x md:divide-y-0 overflow-hidden">
              <div className="p-5">
                <p className="text-xs text-muted">Verified orders</p>
                <p className="mt-1.5 font-display text-3xl font-normal text-foreground tabular-nums">
                  {data.fraudSummary.verified}
                </p>
              </div>
              <div className="p-5">
                <p className="text-xs text-muted">Flagged orders</p>
                <p className="mt-1.5 font-display text-3xl font-normal text-danger tabular-nums">
                  {data.fraudSummary.suspicious}
                </p>
              </div>
              <div className="p-5">
                <p className="text-xs text-muted">Pending review</p>
                <p className="mt-1.5 font-display text-3xl font-normal text-warning tabular-nums">
                  {pendingOrders.length}
                </p>
              </div>
              <div className="p-5">
                <p className="text-xs text-muted">Average risk score</p>
                <p className="mt-1.5 font-display text-3xl font-normal text-foreground tabular-nums">
                  {data.fraudSummary.avgRisk}
                  <span className="text-base text-dim">/100</span>
                </p>
              </div>
            </section>

            {/* Priority review queue & active rules */}
            <div className="grid grid-cols-1 items-start gap-5 lg:grid-cols-12">
              <Card className="lg:col-span-7 overflow-hidden">
                <CardHeader className="flex-row items-center justify-between space-y-0 border-b border-border">
                  <CardTitle>Pending review queue</CardTitle>
                  <span className="text-xs text-muted tabular-nums">
                    {pendingOrders.length} waiting
                  </span>
                </CardHeader>

                {pendingOrders.length === 0 ? (
                  <EmptyState
                    title="Queue clear"
                    description="Every flagged order has been reviewed."
                  />
                ) : (
                  <div className="divide-y divide-border">
                    {pendingOrders.map((order) => {
                      const pendingSync = sync.isOrderPendingSync(order.id);
                      const highRisk = order.riskScore >= 70;
                      return (
                        <div
                          key={order.id}
                          className="bg-lime-soft border-l-[3px] border-l-lime p-5 space-y-3"
                        >
                          <div className="flex flex-wrap items-start justify-between gap-2">
                            <div>
                              <button
                                type="button"
                                onClick={() => setModalOrderId(order.id)}
                                className="font-mono text-sm font-medium text-foreground hover:underline"
                              >
                                {order.id}
                              </button>
                              <p className="mt-0.5 text-xs text-muted tabular-nums">
                                {order.customer}, {order.table} ({formatINR(order.amount)})
                              </p>
                            </div>
                            <span
                              className={cn(
                                "inline-flex items-center gap-1 text-xs font-medium tabular-nums",
                                highRisk ? "text-danger" : "text-warning"
                              )}
                            >
                              <AlertTriangle className="h-3.5 w-3.5" aria-hidden="true" />
                              Risk {order.riskScore}/100
                            </span>
                          </div>

                          <ul className="ds-ticket-rule pt-3 space-y-1.5 text-xs text-foreground">
                            {order.reasons.map((reason) => (
                              <li key={reason} className="flex items-start gap-2">
                                <ShieldAlert
                                  className={cn(
                                    "mt-0.5 h-3.5 w-3.5 shrink-0",
                                    highRisk ? "text-danger" : "text-warning"
                                  )}
                                  aria-hidden="true"
                                />
                                <span>{reason}</span>
                              </li>
                            ))}
                          </ul>

                          {pendingSync ? (
                            <p className="inline-flex items-center gap-1.5 text-xs font-medium text-warning">
                              <Clock className="h-3.5 w-3.5" />
                              Pending sync
                            </p>
                          ) : (
                            <div className="flex flex-wrap items-center gap-2 pt-1">
                              <Button size="sm" onClick={() => handleApprove(order.id)}>
                                <Check className="h-3.5 w-3.5" />
                                Approve to kitchen
                              </Button>
                              <Button
                                size="sm"
                                variant="danger"
                                onClick={() => handleReject(order.id)}
                              >
                                <X className="h-3.5 w-3.5" />
                                Reject order
                              </Button>
                              <Button
                                size="sm"
                                variant="ghost"
                                onClick={() => setModalOrderId(order.id)}
                              >
                                View details
                              </Button>
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </div>
                )}
              </Card>

              <Card className="lg:col-span-5 overflow-hidden">
                <CardHeader className="border-b border-border">
                  <CardTitle>Verification rules</CardTitle>
                </CardHeader>
                <div className="divide-y divide-border">
                  {RULES.map((rule) => {
                    const Icon = rule.icon;
                    return (
                      <div key={rule.id} className="flex items-start gap-3 px-5 py-4">
                        <Icon className="mt-0.5 h-4 w-4 shrink-0 text-lime" aria-hidden="true" />
                        <div className="min-w-0 flex-1">
                          <div className="flex items-center justify-between gap-2">
                            <CurtainHeading
                              tag="h4"
                              className="text-xs font-medium text-foreground"
                            >
                              {rule.name}
                            </CurtainHeading>
                            <span className="text-[11px] font-medium text-lime">
                              {rule.state}
                            </span>
                          </div>
                          <CurtainHeading tag="p" className="mt-1 text-xs text-muted">
                            {rule.detail}
                          </CurtainHeading>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </Card>
            </div>

            {/* Audit log table */}
            <Card className="overflow-hidden">
              <CardHeader className="flex-row flex-wrap items-center justify-between gap-3 space-y-0 border-b border-border">
                <CardTitle>Order risk log</CardTitle>
                <SegmentedControl
                  options={FILTER_OPTIONS}
                  value={statusFilter}
                  onValueChange={setStatusFilter}
                  label="Filter risk log"
                />
              </CardHeader>
              <div className="overflow-x-auto">
                {filteredLog.length === 0 ? (
                  <EmptyState
                    title="No matching records"
                    description="Try clearing your search or switching status."
                    actionLabel="Show all"
                    onAction={() => {
                      setStatusFilter("All");
                      setSearchQuery("");
                    }}
                  />
                ) : (
                  <table className="w-full min-w-[640px] border-collapse text-left text-[13px]">
                    <thead>
                      <tr className="border-b border-border text-xs font-medium text-muted">
                        <th className="py-3 pl-5 pr-2">Order</th>
                        <th className="py-3 px-2">Guest</th>
                        <th className="py-3 px-2">Table</th>
                        <th className="py-3 px-2 text-right">Amount</th>
                        <th className="py-3 px-2 text-right">Risk</th>
                        <th className="py-3 px-2">Review status</th>
                        <th className="py-3 pl-2 pr-5 text-right">Action</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-border/75">
                      {filteredLog.map((order) => (
                        <tr key={order.id} className="hover:bg-raised/60 transition-colors">
                          <td className="py-3 pl-5 pr-2 font-mono text-xs text-foreground">
                            {order.id}
                          </td>
                          <td className="py-3 px-2 text-foreground">{order.customer}</td>
                          <td className="py-3 px-2 font-mono text-xs text-muted">
                            {order.table}
                          </td>
                          <td className="py-3 px-2 text-right tabular-nums text-foreground">
                            {formatINR(order.amount)}
                          </td>
                          <td
                            className={cn(
                              "py-3 px-2 text-right tabular-nums font-medium",
                              order.riskScore >= 70
                                ? "text-danger"
                                : order.riskScore >= 40
                                  ? "text-warning"
                                  : "text-muted"
                            )}
                          >
                            {order.riskScore}/100
                          </td>
                          <td className="py-3 px-2 text-xs">
                            {order.fraudStatus === "Verified" ? (
                              <span className="inline-flex items-center gap-1 text-lime">
                                <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                                Verified
                              </span>
                            ) : order.fraudStatus === "Rejected" ? (
                              <span className="inline-flex items-center gap-1 text-danger">
                                <X className="h-3.5 w-3.5" aria-hidden="true" />
                                Rejected
                              </span>
                            ) : (
                              <span className="inline-flex items-center gap-1 text-warning">
                                <AlertTriangle className="h-3.5 w-3.5" aria-hidden="true" />
                                Pending review
                              </span>
                            )}
                          </td>
                          <td className="py-3 pl-2 pr-5 text-right">
                            <Button
                              variant="ghost"
                              size="sm"
                              onClick={() => setModalOrderId(order.id)}
                            >
                              Inspect
                            </Button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                )}
              </div>
            </Card>
          </>
        ) : null}
      </div>

      <OrderDetailsModal
        order={modalOrder}
        open={Boolean(modalOrder)}
        onOpenChange={(open) => !open && setModalOrderId(null)}
        pendingSync={modalOrder ? sync.isOrderPendingSync(modalOrder.id) : false}
        onApprove={(id) => {
          handleApprove(id);
          setModalOrderId(null);
        }}
        onReject={(id) => {
          handleReject(id);
          setModalOrderId(null);
        }}
      />

      {toast && (
        <div
          role="status"
          aria-live="polite"
          className="fixed bottom-4 right-4 z-50 rounded-md border border-lime/45 bg-raised px-4 py-2.5 text-xs font-medium text-foreground shadow-popover"
        >
          {toast}
        </div>
      )}
    </DashboardLayout>
  );
}

export default FraudDetection;
