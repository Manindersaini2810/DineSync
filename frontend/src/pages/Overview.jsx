import React, { useCallback, useEffect, useRef, useState } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { useGSAP } from "@gsap/react";
import { DashboardLayout } from "@/components/layout/DashboardLayout";
import { WelcomeSection } from "@/components/dashboard/WelcomeSection";
import { StatCard } from "@/components/dashboard/StatCard";
import { RevenueChart } from "@/components/dashboard/RevenueChart";
import { OrderDistribution } from "@/components/dashboard/OrderDistribution";
import { RecentOrders } from "@/components/dashboard/RecentOrders";
import { FraudOverview } from "@/components/dashboard/FraudOverview";
import { TableOverview } from "@/components/dashboard/TableOverview";
import { PopularDishes } from "@/components/dashboard/PopularDishes";
import { InventoryOverview } from "@/components/dashboard/InventoryOverview";
import { SystemHealth } from "@/components/dashboard/SystemHealth";
import { OrderDetailsModal } from "@/components/common/OrderDetailsModal";
import { ErrorState } from "@/components/common/ErrorState";
import { Skeleton } from "@/components/ui/skeleton";
import {
  getDashboardOverview,
  getDateFilters,
  getRestaurants,
} from "@/services/dashboardService";
import { useSyncQueue } from "@/hooks/useSyncQueue";
import { usePrefersReducedMotion } from "@/hooks/usePrefersReducedMotion";

gsap.registerPlugin(useGSAP, ScrollTrigger);

function OverviewSkeleton() {
  return (
    <div className="space-y-5" aria-busy="true" aria-label="Loading overview">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div className="space-y-2">
          <Skeleton className="h-7 w-56" />
          <Skeleton className="h-3.5 w-72" />
        </div>
        <Skeleton className="h-8 w-64" />
      </div>
      <Skeleton className="h-28 w-full" />
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
        <Skeleton className="h-[320px] lg:col-span-8" />
        <Skeleton className="h-[320px] lg:col-span-4" />
      </div>
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
        <Skeleton className="h-[340px] lg:col-span-8" />
        <Skeleton className="h-[340px] lg:col-span-4" />
      </div>
    </div>
  );
}

export function Overview() {
  const scopeRef = useRef(null);
  const prefersReduced = usePrefersReducedMotion();

  const [restaurants, setRestaurants] = useState([]);
  const [dateFilters, setDateFilters] = useState([]);
  const [selectedRestaurant, setSelectedRestaurant] = useState(null);
  const [activeRange, setActiveRange] = useState("today");

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [data, setData] = useState(null);

  const [searchQuery, setSearchQuery] = useState("");
  const [selectedTable, setSelectedTable] = useState(null);
  const [modalOrderId, setModalOrderId] = useState(null);
  const [highlightId, setHighlightId] = useState(null);
  const [toast, setToast] = useState(null);
  const toastTimerRef = useRef(null);

  const notify = useCallback((message) => {
    setToast(message);
    window.clearTimeout(toastTimerRef.current);
    toastTimerRef.current = window.setTimeout(() => setToast(null), 3200);
  }, []);

  useEffect(() => () => window.clearTimeout(toastTimerRef.current), []);

  // Apply queued or immediate actions once (idempotent!)
  const applyAction = useCallback((action) => {
    setData((prev) => {
      if (!prev) return prev;

      if (action.type === "APPROVE_ORDER" || action.type === "REJECT_ORDER") {
        const isApprove = action.type === "APPROVE_ORDER";
        const target = prev.orders.find((o) => o.id === action.orderId);
        if (!target || target.fraudStatus !== "Pending review") return prev;

        const nextOrders = prev.orders.map((o) =>
          o.id === action.orderId
            ? {
                ...o,
                fraudStatus: isApprove ? "Approved" : "Rejected",
                orderStatus: isApprove ? "Preparing" : "Rejected",
                paymentStatus: isApprove ? o.paymentStatus : "Refunded",
              }
            : o
        );

        const nextFraud = {
          ...prev.fraudSummary,
          pending: Math.max(0, prev.fraudSummary.pending - 1),
          verified: isApprove
            ? prev.fraudSummary.verified + 1
            : prev.fraudSummary.verified,
          suspicious: isApprove
            ? Math.max(0, prev.fraudSummary.suspicious - 1)
            : prev.fraudSummary.suspicious,
        };

        const newAlert = {
          id: `n-${action.idempotencyKey}`,
          title: isApprove
            ? `${action.orderId} approved`
            : `${action.orderId} rejected`,
          body: isApprove
            ? "Released to kitchen display."
            : "Cancelled and queued for refund.",
          time: "now",
          severity: isApprove ? "info" : "warning",
          read: false,
        };

        return {
          ...prev,
          orders: nextOrders,
          fraudSummary: nextFraud,
          notifications: [newAlert, ...prev.notifications],
        };
      }

      if (action.type === "UPDATE_STATUS") {
        return {
          ...prev,
          orders: prev.orders.map((o) =>
            o.id === action.orderId ? { ...o, orderStatus: action.status } : o
          ),
        };
      }

      return prev;
    });

    if (action.type === "REJECT_ORDER") {
      setHighlightId(action.orderId);
    }
  }, []);

  const sync = useSyncQueue(applyAction, notify);

  // Initial bootstrap: restaurants & date filters
  useEffect(() => {
    let active = true;
    Promise.all([getRestaurants(), getDateFilters()]).then(([rests, filters]) => {
      if (!active) return;
      setRestaurants(rests);
      setDateFilters(filters);
      setSelectedRestaurant(rests[0] || null);
    });
    return () => {
      active = false;
    };
  }, []);

  // Load overview data whenever restaurant or date range changes
  const loadOverview = useCallback(async () => {
    if (!selectedRestaurant) return;
    setLoading(true);
    setError(null);
    try {
      const result = await getDashboardOverview({
        restaurantId: selectedRestaurant.id,
        range: activeRange,
      });
      setData(result);
    } catch (err) {
      setError(err?.message || "Failed to load dashboard.");
    } finally {
      setLoading(false);
    }
  }, [selectedRestaurant, activeRange]);

  useEffect(() => {
    loadOverview();
  }, [loadOverview]);

  // GSAP short staggered entrance + ScrollTrigger one-time reveal below the fold
  useGSAP(
    () => {
      if (loading || !data || prefersReduced) return;

      gsap.from(".ds-enter", {
        y: 12,
        opacity: 0,
        duration: 0.36,
        stagger: 0.05,
        ease: "power2.out",
        clearProps: "transform,opacity",
      });

      gsap.utils.toArray(".ds-reveal").forEach((el) => {
        gsap.from(el, {
          y: 16,
          opacity: 0,
          duration: 0.42,
          ease: "power2.out",
          clearProps: "transform,opacity",
          scrollTrigger: {
            trigger: el,
            start: "top 90%",
            once: true,
          },
        });
      });
    },
    { scope: scopeRef, dependencies: [loading, activeRange, selectedRestaurant?.id, prefersReduced] }
  );

  const handleApprove = (orderId) => {
    const res = sync.dispatchAction({ type: "APPROVE_ORDER", orderId });
    if (!res.queued) {
      notify(`${orderId} approved to kitchen.`);
    }
  };

  const handleReject = (orderId) => {
    const res = sync.dispatchAction({ type: "REJECT_ORDER", orderId });
    if (!res.queued) {
      notify(`${orderId} rejected.`);
    }
  };

  const handleUpdateStatus = (orderId, status) => {
    const res = sync.dispatchAction({ type: "UPDATE_STATUS", orderId, status });
    if (!res.queued) {
      notify(`${orderId} marked ${status.toLowerCase()}.`);
    }
  };

  const handleMarkRead = (id) => {
    setData((prev) =>
      prev
        ? {
            ...prev,
            notifications: prev.notifications.map((n) =>
              n.id === id ? { ...n, read: true } : n
            ),
          }
        : prev
    );
  };

  const handleMarkAllRead = () => {
    setData((prev) =>
      prev
        ? {
            ...prev,
            notifications: prev.notifications.map((n) => ({ ...n, read: true })),
          }
        : prev
    );
  };

  const handleReorder = (item) => {
    setData((prev) =>
      prev
        ? {
            ...prev,
            inventory: prev.inventory.map((entry) =>
              entry.id === item.id ? { ...entry, reordered: true } : entry
            ),
            notifications: [
              {
                id: `n-reorder-${item.id}-${Date.now()}`,
                title: `Reorder sent for ${item.name}`,
                body: `Current stock ${item.qty} ${item.unit} (reorder level ${item.reorderLevel} ${item.unit}).`,
                time: "now",
                severity: "info",
                read: false,
              },
              ...prev.notifications,
            ],
          }
        : prev
    );
    notify(`Reorder request placed for ${item.name}.`);
  };

  const pendingFraudCount =
    data?.orders?.filter((o) => o.fraudStatus === "Pending review").length ?? 0;
  const criticalInventoryCount =
    data?.inventory?.filter((i) => i.status === "Critical").length ?? 0;
  const activeRangeLabel =
    dateFilters.find((f) => f.id === activeRange)?.label || "Today";
  const modalOrder =
    data?.orders?.find((o) => o.id === modalOrderId) || null;

  return (
    <DashboardLayout
      restaurants={restaurants}
      selectedRestaurant={selectedRestaurant}
      onSelectRestaurant={(rest) => {
        setSelectedRestaurant(rest);
        setSelectedTable(null);
      }}
      searchQuery={searchQuery}
      onSearchChange={setSearchQuery}
      notifications={data?.notifications || []}
      onMarkRead={handleMarkRead}
      onMarkAllRead={handleMarkAllRead}
      syncState={sync.syncState}
      pendingCount={sync.pendingCount}
      onToggleOffline={() => {
        sync.toggleSimulatedOffline();
        notify(
          sync.simulatedOffline
            ? "Reconnecting and syncing queue."
            : "Offline mode enabled — actions will queue as Pending sync."
        );
      }}
      pendingFraudCount={pendingFraudCount}
      criticalInventoryCount={criticalInventoryCount}
      layoutKey={`${loading}-${activeRange}-${selectedRestaurant?.id}-${pendingFraudCount}`}
      onLogout={() => notify("Signed out (demo session).")}
    >
      <div ref={scopeRef} className="space-y-5">
        {loading && !data ? (
          <OverviewSkeleton />
        ) : error ? (
          <ErrorState description={error} onRetry={loadOverview} />
        ) : data ? (
          <>
            {/* 1. Greeting & date filter */}
            <WelcomeSection
              dateFilters={dateFilters}
              activeRange={activeRange}
              onSelectRange={(range) => {
                setActiveRange(range);
                setSelectedTable(null);
              }}
              restaurantName={`${data.restaurant.name} · ${data.restaurant.branch}`}
              pendingReviewCount={pendingFraudCount}
            />

            {/* 2. Continuous KPI strip */}
            <StatCard kpi={data.kpi} rangeLabel={activeRangeLabel} />

            {/* 3. Revenue (8) & Order Distribution (4) */}
            <div className="ds-enter grid grid-cols-1 gap-4 lg:grid-cols-12">
              <div className="lg:col-span-8 min-w-0">
                <RevenueChart revenueSeries={data.revenueSeries} />
              </div>
              <div className="lg:col-span-4 min-w-0">
                <OrderDistribution
                  distribution={data.distribution}
                  totalOrders={data.kpi.orders}
                />
              </div>
            </div>

            {/* 4. Recent Orders (8) & Fraud Queue (4) — do NOT stretch to match */}
            <div className="ds-reveal grid grid-cols-1 items-start gap-4 lg:grid-cols-12">
              <div className="lg:col-span-8 min-w-0">
                <RecentOrders
                  orders={data.orders}
                  globalSearch={searchQuery}
                  onClearGlobalSearch={() => setSearchQuery("")}
                  tableFilter={selectedTable}
                  onClearTableFilter={() => setSelectedTable(null)}
                  isOrderPendingSync={sync.isOrderPendingSync}
                  onViewOrder={(order) => setModalOrderId(order.id)}
                  onUpdateStatus={handleUpdateStatus}
                  onApprove={handleApprove}
                  onReject={handleReject}
                />
              </div>
              <div className="lg:col-span-4 min-w-0">
                <FraudOverview
                  summary={data.fraudSummary}
                  orders={data.orders}
                  isOrderPendingSync={sync.isOrderPendingSync}
                  highlightId={highlightId}
                  onApprove={handleApprove}
                  onReject={handleReject}
                  onViewOrder={(order) => setModalOrderId(order.id)}
                />
              </div>
            </div>

            {/* 5. Unified Dining Floor (Plan / 3D toggle) */}
            <div className="ds-reveal">
              <TableOverview
                tables={data.tables}
                selectedTable={selectedTable}
                onSelectTable={setSelectedTable}
              />
            </div>

            {/* 6. Popular Dishes (5), Inventory (4), Service Status (3) */}
            <div className="ds-reveal grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-12">
              <div className="lg:col-span-5 min-w-0">
                <PopularDishes dishes={data.dishes} />
              </div>
              <div className="lg:col-span-4 min-w-0">
                <InventoryOverview items={data.inventory} onReorder={handleReorder} />
              </div>
              <div className="md:col-span-2 lg:col-span-3 min-w-0">
                <SystemHealth
                  services={data.services}
                  syncState={sync.syncState}
                  pendingCount={sync.pendingCount}
                  lastSyncedAt={sync.lastSyncedAt}
                />
              </div>
            </div>
          </>
        ) : null}
      </div>

      {/* Order Details Modal */}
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
        onAdvanceStatus={(id, status) => {
          handleUpdateStatus(id, status);
          setModalOrderId(null);
        }}
      />

      {/* Minimal status toast */}
      {toast && (
        <div
          role="status"
          aria-live="polite"
          className="fixed bottom-4 right-4 z-50 rounded-[6px] border border-[#303034] bg-[#202023] px-3.5 py-2 text-xs text-white shadow-xl"
        >
          {toast}
        </div>
      )}
    </DashboardLayout>
  );
}

export default Overview;
