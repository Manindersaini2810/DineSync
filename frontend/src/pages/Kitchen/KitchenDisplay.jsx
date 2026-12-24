import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  AlertTriangle,
  ArrowRight,
  CheckCircle2,
  ChefHat,
  Clock,
  Maximize2,
  Minimize2,
} from "lucide-react";
import { DashboardLayout } from "@/components/layout/DashboardLayout";
import { PopText } from "@/components/ui/curtain-heading";
import { Button } from "@/components/ui/button";
import { Card, CardHeader, CardTitle } from "@/components/ui/card";
import { HoloSurface } from "@/components/ui/holo-surface";
import { SegmentedControl } from "@/components/ui/segmented-control";
import { Skeleton } from "@/components/ui/skeleton";
import { EmptyState } from "@/components/common/EmptyState";
import { ErrorState } from "@/components/common/ErrorState";
import { useDineSync } from "@/context/DineSyncContext";
import { usePrefersReducedMotion } from "@/hooks/usePrefersReducedMotion";
import { cn } from "@/lib/utils";

const CHANNEL_OPTIONS = [
  { value: "All", label: "All" },
  { value: "Dine-in", label: "Dine-in" },
  { value: "Takeaway", label: "Takeaway" },
  { value: "Online", label: "Online" },
];

const COLUMNS = [
  {
    key: "New",
    title: "New",
    nextStatus: "Preparing",
    ctaLabel: "Start preparing",
    emptyTitle: "No new tickets",
    emptyDesc: "Fresh orders from tables, takeaway, and online appear here.",
  },
  {
    key: "Preparing",
    title: "Preparing",
    nextStatus: "Ready",
    ctaLabel: "Mark ready",
    emptyTitle: "Nothing cooking",
    emptyDesc: "Start a new ticket to move it onto the line.",
  },
  {
    key: "Ready",
    title: "Ready",
    nextStatus: "Served",
    ctaLabel: "Serve & clear",
    emptyTitle: "Pass is clear",
    emptyDesc: "Finished tickets wait here for pickup or table service.",
  },
];

function formatElapsed(createdAtIso, nowMs) {
  const start = new Date(createdAtIso).getTime();
  if (!Number.isFinite(start)) return { label: "0:00", mins: 0 };
  const totalSec = Math.max(0, Math.floor((nowMs - start) / 1000));
  const mins = Math.floor(totalSec / 60);
  const secs = totalSec % 60;
  return {
    label: `${mins}:${String(secs).padStart(2, "0")}`,
    mins,
  };
}

function KitchenSkeleton() {
  return (
    <div className="grid grid-cols-1 gap-5 lg:grid-cols-3" aria-busy="true" aria-label="Loading kitchen display">
      <Skeleton className="h-[360px] w-full" />
      <Skeleton className="h-[360px] w-full" />
      <Skeleton className="h-[360px] w-full" />
    </div>
  );
}

export function KitchenDisplay() {
  const boardRef = useRef(null);
  const prefersReduced = usePrefersReducedMotion();

  const {
    store,
    loading,
    error,
    retryLoad,
    restaurants,
    selectedRestaurant,
    setSelectedRestaurant,
    globalSearch,
    setGlobalSearch,
    pendingFraudCount,
    criticalInventoryCount,
    sync,
    notify,
    updateOrderStatus,
    markNotificationRead,
    markAllNotificationsRead,
  } = useDineSync();

  const [channelFilter, setChannelFilter] = useState("All");
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [nowMs, setNowMs] = useState(() => Date.now());

  const delayMins = store?.settings?.kdsDelayThresholdMins ?? 15;

  // Live elapsed order timers (clean up interval on unmount)
  useEffect(() => {
    const id = window.setInterval(() => setNowMs(Date.now()), prefersReduced ? 5000 : 1000);
    return () => window.clearInterval(id);
  }, [prefersReduced]);

  // Track Fullscreen API state (Escape exits automatically via browser)
  useEffect(() => {
    const handleFsChange = () => {
      setIsFullscreen(Boolean(document.fullscreenElement));
    };
    document.addEventListener("fullscreenchange", handleFsChange);
    return () => document.removeEventListener("fullscreenchange", handleFsChange);
  }, []);

  const toggleFullscreen = useCallback(async () => {
    try {
      if (!document.fullscreenElement) {
        const target = boardRef.current || document.documentElement;
        await target.requestFullscreen?.();
      } else {
        await document.exitFullscreen?.();
      }
    } catch {
      notify("Fullscreen mode is unavailable in this browser.");
    }
  }, [notify]);

  const activeOrders = useMemo(() => {
    const q = globalSearch.trim().toLowerCase();
    return (store?.orders || []).filter((order) => {
      if (!["New", "Preparing", "Ready"].includes(order.orderStatus)) return false;
      if (channelFilter !== "All" && order.channel !== channelFilter) return false;
      if (!q) return true;
      return (
        order.id.toLowerCase().includes(q) ||
        order.table.toLowerCase().includes(q) ||
        order.customer.toLowerCase().includes(q) ||
        order.items.some((item) => item.name.toLowerCase().includes(q))
      );
    });
  }, [store, channelFilter, globalSearch]);

  const delayedCount = useMemo(
    () =>
      activeOrders.filter((o) => formatElapsed(o.createdAt, nowMs).mins >= delayMins).length,
    [activeOrders, nowMs, delayMins]
  );

  const grouped = useMemo(() => {
    const buckets = { New: [], Preparing: [], Ready: [] };
    activeOrders.forEach((order) => {
      if (buckets[order.orderStatus]) buckets[order.orderStatus].push(order);
    });
    // Oldest ticket first so kitchen clears delayed items first
    Object.values(buckets).forEach((list) =>
      list.sort((a, b) => new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime())
    );
    return buckets;
  }, [activeOrders]);

  const boardContent = (
    <div
      ref={boardRef}
      className={cn(
        "space-y-6",
        isFullscreen && "min-h-screen overflow-y-auto bg-background p-6 text-foreground"
      )}
    >
      <section className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <PopText
            tag="h1"
            className="font-display text-3xl sm:text-4xl font-normal leading-[1.08] tracking-[-0.025em] text-foreground"
          >
            Kitchen display
          </PopText>
          <PopText tag="p" className="mt-1.5 text-sm text-muted">
            {`${activeOrders.length} active ticket${activeOrders.length === 1 ? "" : "s"}, delay alert after ${delayMins} min.`}
          </PopText>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          {delayedCount > 0 && (
            <span className="inline-flex items-center gap-1.5 rounded-md border border-warning/45 bg-warning-soft px-2.5 py-1.5 text-xs font-medium text-warning tabular-nums">
              <AlertTriangle className="h-3.5 w-3.5" aria-hidden="true" />
              {delayedCount} delayed
            </span>
          )}

          <SegmentedControl
            options={CHANNEL_OPTIONS}
            value={channelFilter}
            onValueChange={setChannelFilter}
            label="Filter kitchen channel"
          />

          <Button
            variant="secondary"
            size="sm"
            onClick={toggleFullscreen}
            aria-label={isFullscreen ? "Exit fullscreen" : "Enter fullscreen"}
            className="h-8"
          >
            {isFullscreen ? (
              <>
                <Minimize2 className="h-3.5 w-3.5" />
                Exit fullscreen
              </>
            ) : (
              <>
                <Maximize2 className="h-3.5 w-3.5" />
                Fullscreen
              </>
            )}
          </Button>
        </div>
      </section>

      {loading && !store ? (
        <KitchenSkeleton />
      ) : error ? (
        <ErrorState description={error} onRetry={retryLoad} />
      ) : (
        <div className="grid grid-cols-1 items-start gap-5 lg:grid-cols-3">
          {COLUMNS.map((col) => {
            const tickets = grouped[col.key] || [];
            return (
              <Card
                key={col.key}
                aria-label={`${col.title} orders`}
                className="overflow-hidden"
              >
                <CardHeader className="flex-row items-center justify-between gap-2 space-y-0 border-b border-border">
                  <div className="flex items-center gap-2">
                    <ChefHat
                      className={cn(
                        "h-4 w-4 shrink-0",
                        col.key === "Ready"
                          ? "text-lime"
                          : col.key === "Preparing"
                            ? "text-warning"
                            : "text-muted"
                      )}
                      aria-hidden="true"
                    />
                    <CardTitle>{col.title}</CardTitle>
                  </div>
                  <span className="rounded-sm border border-border bg-raised px-2 py-0.5 font-mono text-[11px] tabular-nums text-foreground">
                    {tickets.length}
                  </span>
                </CardHeader>

                {tickets.length === 0 ? (
                  <EmptyState title={col.emptyTitle} description={col.emptyDesc} />
                ) : (
                  <div className="divide-y divide-border">
                    {tickets.map((order) => {
                      const elapsed = formatElapsed(order.createdAt, nowMs);
                      const isDelayed = elapsed.mins >= delayMins;
                      const pendingSync = sync.isOrderPendingSync(order.id);

                      return (
                        <HoloSurface
                          as="article"
                          key={order.id}
                          className={cn(
                            "p-4 space-y-3 transition-colors",
                            isDelayed && "border-l-[3px] border-l-danger bg-danger-soft/40"
                          )}
                        >
                          <div className="flex items-start justify-between gap-2">
                            <div className="min-w-0">
                              <div className="flex items-center gap-2">
                                <span className="font-mono text-sm font-medium text-foreground">
                                  {order.id}
                                </span>
                                <span className="rounded-sm border border-border bg-raised px-1.5 py-0.5 text-[11px] text-muted">
                                  {order.table}
                                </span>
                              </div>
                              <p className="mt-0.5 truncate text-xs text-muted">
                                {order.customer}, {order.channel}
                              </p>
                            </div>

                            <div className="flex flex-col items-end gap-1 shrink-0">
                              <span
                                className={cn(
                                  "inline-flex items-center gap-1 font-mono text-xs font-medium tabular-nums",
                                  isDelayed ? "text-danger" : "text-muted"
                                )}
                              >
                                <Clock className="h-3 w-3" aria-hidden="true" />
                                {elapsed.label}
                              </span>
                              {isDelayed && (
                                <span className="inline-flex items-center gap-1 text-[10px] font-semibold text-danger">
                                  <AlertTriangle className="h-3 w-3" aria-hidden="true" />
                                  Delayed
                                </span>
                              )}
                            </div>
                          </div>

                          <ul className="ds-ticket-rule pt-3 space-y-1.5 text-xs">
                            {order.items.map((item) => (
                              <li
                                key={`${order.id}-${item.name}`}
                                className="flex items-center justify-between gap-2"
                              >
                                <span className="text-foreground">
                                  <span className="mr-2 font-mono font-semibold text-lime">
                                    {item.qty}×
                                  </span>
                                  {item.name}
                                </span>
                              </li>
                            ))}
                          </ul>

                          <div className="pt-1">
                            {pendingSync ? (
                              <p className="inline-flex items-center gap-1.5 text-xs font-medium text-warning">
                                <Clock className="h-3.5 w-3.5" aria-hidden="true" />
                                Pending sync
                              </p>
                            ) : (
                              <Button
                                size="sm"
                                variant={col.key === "Ready" ? "default" : "secondary"}
                                onClick={() => updateOrderStatus(order.id, col.nextStatus)}
                                className="w-full justify-between"
                              >
                                <span>{col.ctaLabel}</span>
                                {col.key === "Ready" ? (
                                  <CheckCircle2 className="h-3.5 w-3.5" />
                                ) : (
                                  <ArrowRight className="h-3.5 w-3.5" />
                                )}
                              </Button>
                            )}
                          </div>
                        </HoloSurface>
                      );
                    })}
                  </div>
                )}
              </Card>
            );
          })}
        </div>
      )}
    </div>
  );

  return (
    <DashboardLayout
      restaurants={restaurants}
      selectedRestaurant={selectedRestaurant}
      onSelectRestaurant={setSelectedRestaurant}
      searchQuery={globalSearch}
      onSearchChange={setGlobalSearch}
      notifications={store?.notifications || []}
      onMarkRead={markNotificationRead}
      onMarkAllRead={markAllNotificationsRead}
      syncState={sync.syncState}
      pendingCount={sync.pendingCount}
      onToggleOffline={() => sync.toggleSimulatedOffline()}
      pendingFraudCount={pendingFraudCount}
      criticalInventoryCount={criticalInventoryCount}
      layoutKey={`kitchen-${loading}-${channelFilter}-${activeOrders.length}`}
      onLogout={() => notify("Signed out (demo session).")}
    >
      {boardContent}
    </DashboardLayout>
  );
}

export default KitchenDisplay;
