import React, { useRef, useState } from "react";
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
import { useDineSync } from "@/context/DineSyncContext";
import { usePrefersReducedMotion } from "@/hooks/usePrefersReducedMotion";

gsap.registerPlugin(useGSAP, ScrollTrigger);

function OverviewSkeleton() {
  return (
    <div className="space-y-6" aria-busy="true" aria-label="Loading overview">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div className="space-y-2">
          <Skeleton className="h-9 w-64" />
          <Skeleton className="h-4 w-80" />
        </div>
        <Skeleton className="h-9 w-72" />
      </div>
      <Skeleton className="h-44 w-full" />
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
        <Skeleton className="h-[340px] lg:col-span-8" />
        <Skeleton className="h-[300px] lg:col-span-4" />
      </div>
    </div>
  );
}

export function Overview() {
  const scopeRef = useRef(null);
  const prefersReduced = usePrefersReducedMotion();

  const {
    loading,
    error,
    retryLoad,
    restaurants,
    dateFilters,
    selectedRestaurant,
    setSelectedRestaurant,
    activeRange,
    setActiveRange,
    globalSearch,
    setGlobalSearch,
    highlightId,
    pendingFraudCount,
    criticalInventoryCount,
    derivedOverview: data,
    sync,
    notify,
    approveOrder,
    rejectOrder,
    updateOrderStatus,
    reorderInventoryItem,
    markNotificationRead,
    markAllNotificationsRead,
  } = useDineSync();

  const [selectedTable, setSelectedTable] = useState(null);
  const [modalOrderId, setModalOrderId] = useState(null);

  const enteredRef = useRef(false);
  useGSAP(
    () => {
      if (loading || !data || prefersReduced || enteredRef.current) return;
      enteredRef.current = true;

      gsap.fromTo(
        ".ds-enter",
        { y: 10 },
        {
          y: 0,
          duration: 0.3,
          stagger: 0.05,
          ease: "power2.out",
          clearProps: "transform",
        }
      );
    },
    { scope: scopeRef, dependencies: [loading, Boolean(data), prefersReduced] }
  );

  const activeRangeLabel =
    dateFilters.find((f) => f.id === activeRange)?.label || "Today";
  const modalOrder = data?.orders?.find((o) => o.id === modalOrderId) || null;

  return (
    <DashboardLayout
      restaurants={restaurants}
      selectedRestaurant={selectedRestaurant}
      onSelectRestaurant={(rest) => {
        setSelectedRestaurant(rest);
        setSelectedTable(null);
      }}
      searchQuery={globalSearch}
      onSearchChange={setGlobalSearch}
      notifications={data?.notifications || []}
      onMarkRead={markNotificationRead}
      onMarkAllRead={markAllNotificationsRead}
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
      <div ref={scopeRef} className="space-y-6">
        {loading && !data ? (
          <OverviewSkeleton />
        ) : error ? (
          <ErrorState description={error} onRetry={retryLoad} />
        ) : data ? (
          <>
            <WelcomeSection
              dateFilters={dateFilters}
              activeRange={activeRange}
              onSelectRange={(range) => {
                setActiveRange(range);
                setSelectedTable(null);
              }}
              restaurantName={`${data.restaurant.name}, ${data.restaurant.branch}`}
              pendingReviewCount={pendingFraudCount}
            />

            <StatCard kpi={data.kpi} rangeLabel={activeRangeLabel} />

            <div className="ds-enter grid grid-cols-1 items-start gap-5 lg:grid-cols-12">
              <div className="lg:col-span-8 min-w-0">
                <RecentOrders
                  orders={data.orders}
                  globalSearch={globalSearch}
                  onClearGlobalSearch={() => setGlobalSearch("")}
                  tableFilter={selectedTable}
                  onClearTableFilter={() => setSelectedTable(null)}
                  isOrderPendingSync={sync.isOrderPendingSync}
                  onViewOrder={(order) => setModalOrderId(order.id)}
                  onUpdateStatus={updateOrderStatus}
                  onApprove={approveOrder}
                  onReject={rejectOrder}
                />
              </div>
              <div className="lg:col-span-4 min-w-0">
                <FraudOverview
                  summary={data.fraudSummary}
                  orders={data.orders}
                  isOrderPendingSync={sync.isOrderPendingSync}
                  highlightId={highlightId}
                  onApprove={approveOrder}
                  onReject={rejectOrder}
                  onViewOrder={(order) => setModalOrderId(order.id)}
                />
              </div>
            </div>

            <div className="ds-reveal">
              <TableOverview
                tables={data.tables}
                selectedTable={selectedTable}
                onSelectTable={setSelectedTable}
              />
            </div>

            <div className="ds-reveal grid grid-cols-1 gap-5 lg:grid-cols-12">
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

            <div className="ds-reveal grid grid-cols-1 gap-5 lg:grid-cols-12">
              <div className="lg:col-span-6 min-w-0">
                <PopularDishes dishes={data.dishes} />
              </div>
              <div className="lg:col-span-6 min-w-0">
                <InventoryOverview items={data.inventory} onReorder={reorderInventoryItem} />
              </div>
            </div>

            <SystemHealth
              services={data.services}
              syncState={sync.syncState}
              pendingCount={sync.pendingCount}
              lastSyncedAt={sync.lastSyncedAt}
            />
          </>
        ) : null}
      </div>

      <OrderDetailsModal
        order={modalOrder}
        open={Boolean(modalOrder)}
        onOpenChange={(open) => !open && setModalOrderId(null)}
        pendingSync={modalOrder ? sync.isOrderPendingSync(modalOrder.id) : false}
        onApprove={(id) => {
          approveOrder(id);
          setModalOrderId(null);
        }}
        onReject={(id) => {
          rejectOrder(id);
          setModalOrderId(null);
        }}
        onAdvanceStatus={(id, status) => {
          updateOrderStatus(id, status);
          setModalOrderId(null);
        }}
      />
    </DashboardLayout>
  );
}

export default Overview;
