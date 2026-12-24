import React, { Suspense, lazy, useEffect, useMemo, useState } from "react";
import QRCode from "qrcode";
import {
  Download,
  Pencil,
  Plus,
  QrCode,
  Trash2,
} from "lucide-react";
import { DashboardLayout } from "@/components/layout/DashboardLayout";
import { PopText } from "@/components/ui/curtain-heading";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { HoloSurface } from "@/components/ui/holo-surface";
import { Input } from "@/components/ui/input";
import { SegmentedControl } from "@/components/ui/segmented-control";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Skeleton } from "@/components/ui/skeleton";
import { EmptyState } from "@/components/common/EmptyState";
import { ErrorState } from "@/components/common/ErrorState";
import { OrderDetailsModal } from "@/components/common/OrderDetailsModal";
import { useDineSync } from "@/context/DineSyncContext";
import { formatINR } from "@/utils/formatters";
import { cn } from "@/lib/utils";

const FloorView3D = lazy(() => import("@/components/dashboard/FloorView3D"));

const ZONES = ["Window", "Main", "Terrace"];
const VIEW_OPTIONS = [
  { value: "plan", label: "Plan" },
  { value: "3d", label: "3D view" },
];
const STATUS_OPTIONS = ["Available", "Occupied", "Reserved"];

const EMPTY_FORM = {
  id: null,
  number: "",
  zone: "Main",
  seats: "4",
  status: "Available",
};

function TablesSkeleton() {
  return (
    <div className="grid grid-cols-1 gap-5 lg:grid-cols-12" aria-busy="true">
      <Skeleton className="h-[380px] lg:col-span-8" />
      <Skeleton className="h-[380px] lg:col-span-4" />
    </div>
  );
}

function downloadBlob(href, filename) {
  const link = document.createElement("a");
  link.href = href;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
}

export function Tables() {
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
    addTable,
    updateTable,
    deleteTable,
    setTableStatus,
    approveOrder,
    rejectOrder,
    updateOrderStatus,
    markNotificationRead,
    markAllNotificationsRead,
  } = useDineSync();

  const [viewMode, setViewMode] = useState("plan");
  const [selectedTableId, setSelectedTableId] = useState(null);
  const [formOpen, setFormOpen] = useState(false);
  const [form, setForm] = useState(EMPTY_FORM);
  const [formErrors, setFormErrors] = useState({});
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [modalOrderId, setModalOrderId] = useState(null);

  // Real QR Code dialog state
  const [qrOpen, setQrOpen] = useState(false);
  const [qrDataUrl, setQrDataUrl] = useState("");
  const [qrSvg, setQrSvg] = useState("");
  const [qrError, setQrError] = useState("");

  const tables = store?.tables || [];
  const orders = store?.orders || [];

  const selectedTable = useMemo(
    () => tables.find((t) => t.id === selectedTableId || t.number === selectedTableId) || tables[0] || null,
    [tables, selectedTableId]
  );

  const activeOrdersForSelected = useMemo(() => {
    if (!selectedTable) return [];
    return orders.filter(
      (o) =>
        o.table === selectedTable.number &&
        !["Served", "Rejected"].includes(o.orderStatus)
    );
  }, [orders, selectedTable]);

  const counts = useMemo(
    () => ({
      occupied: tables.filter((t) => t.status === "Occupied").length,
      available: tables.filter((t) => t.status === "Available").length,
      reserved: tables.filter((t) => t.status === "Reserved").length,
    }),
    [tables]
  );

  const qrUrl = selectedTable
    ? `https://dinesync.app/order/${selectedRestaurant?.id || "urban-spoon"}/${selectedTable.number}?src=qr`
    : "";

  useEffect(() => {
    if (!qrOpen || !qrUrl) return undefined;
    let active = true;
    setQrError("");
    Promise.all([
      QRCode.toDataURL(qrUrl, {
        width: 360,
        margin: 2,
        color: { dark: "#0B0B0C", light: "#FFFFFF" },
      }),
      QRCode.toString(qrUrl, {
        type: "svg",
        margin: 2,
        color: { dark: "#0B0B0C", light: "#FFFFFF" },
      }),
    ])
      .then(([pngUrl, svgText]) => {
        if (!active) return;
        setQrDataUrl(pngUrl);
        setQrSvg(svgText);
      })
      .catch(() => {
        if (!active) return;
        setQrError("Could not generate QR code.");
      });
    return () => {
      active = false;
    };
  }, [qrOpen, qrUrl]);

  const openAdd = () => {
    setForm(EMPTY_FORM);
    setFormErrors({});
    setFormOpen(true);
  };

  const openEdit = (table) => {
    setForm({
      id: table.id,
      number: table.number,
      zone: table.zone,
      seats: String(table.seats),
      status: table.status,
    });
    setFormErrors({});
    setFormOpen(true);
  };

  const handleSave = (e) => {
    e.preventDefault();
    const errs = {};
    const num = form.number.trim().toUpperCase();
    const seats = Number(form.seats);

    if (!num) errs.number = "Table number is required (e.g. T-21).";
    if (!form.id && tables.some((t) => t.number === num)) {
      errs.number = `Table ${num} already exists.`;
    }
    if (!Number.isFinite(seats) || seats < 1 || seats > 16) {
      errs.seats = "Seats must be between 1 and 16.";
    }
    if (Object.keys(errs).length > 0) {
      setFormErrors(errs);
      return;
    }

    if (form.id) {
      updateTable(form.id, {
        number: num,
        zone: form.zone,
        seats: Math.round(seats),
        status: form.status,
      });
    } else {
      addTable({
        number: num,
        zone: form.zone,
        seats: Math.round(seats),
        status: form.status,
      });
      setSelectedTableId(num);
    }
    setFormOpen(false);
  };

  const handleDownloadPng = () => {
    if (!qrDataUrl || !selectedTable) return;
    downloadBlob(qrDataUrl, `dinesync-${selectedTable.number.toLowerCase()}-qr.png`);
  };

  const handleDownloadSvg = () => {
    if (!qrSvg || !selectedTable) return;
    const blob = new Blob([qrSvg], { type: "image/svg+xml;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    downloadBlob(url, `dinesync-${selectedTable.number.toLowerCase()}-qr.svg`);
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
  };

  const modalOrder = orders.find((o) => o.id === modalOrderId) || null;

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
      layoutKey={`tables-${loading}-${viewMode}-${tables.length}`}
      onLogout={() => notify("Signed out (demo session).")}
    >
      <div className="space-y-6">
        <section className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <PopText
              tag="h1"
              className="font-display text-3xl sm:text-4xl font-normal leading-[1.08] tracking-[-0.025em] text-foreground"
            >
              Tables
            </PopText>
            <PopText tag="p" className="mt-1.5 text-sm text-muted">
              {`${tables.length} tables (${counts.occupied} occupied, ${counts.available} open, ${counts.reserved} reserved).`}
            </PopText>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <SegmentedControl
              options={VIEW_OPTIONS}
              value={viewMode}
              onValueChange={setViewMode}
              label="Table view mode"
            />
            <Button size="sm" onClick={openAdd}>
              <Plus className="h-3.5 w-3.5" />
              Add table
            </Button>
          </div>
        </section>

        {loading && !store ? (
          <TablesSkeleton />
        ) : error ? (
          <ErrorState description={error} onRetry={retryLoad} />
        ) : tables.length === 0 ? (
          <Card>
            <EmptyState
              title="No tables configured"
              description="Add your first dining table to generate QR codes and track occupancy."
              actionLabel="Add table"
              onAction={openAdd}
            />
          </Card>
        ) : (
          <div className="grid grid-cols-1 items-start gap-5 lg:grid-cols-12">
            {/* Floor plan (2D / 3D) */}
            <Card className="lg:col-span-8 overflow-hidden">
              <CardHeader className="flex-row flex-wrap items-center justify-between gap-3 space-y-0 border-b border-border">
                <CardTitle>Floor plan</CardTitle>
                <div className="flex items-center gap-3 text-xs text-muted">
                  <span className="inline-flex items-center gap-1.5">
                    <span className="h-2.5 w-2.5 rounded-[2px] border border-lime-ring bg-lime-soft" />
                    Occupied
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <span className="ds-reserved-stripe h-2.5 w-2.5 rounded-[2px] border border-warning/60" />
                    Reserved
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <span className="h-2.5 w-2.5 rounded-[2px] border border-border bg-table-open" />
                    Open
                  </span>
                </div>
              </CardHeader>

              {viewMode === "plan" ? (
                <CardContent className="p-5 space-y-5">
                  {ZONES.map((zone) => {
                    const zoneTables = tables.filter((t) => t.zone === zone);
                    if (zoneTables.length === 0) return null;
                    return (
                      <div key={zone} className="space-y-2.5">
                        <div className="flex items-center gap-3">
                          <p className="text-xs text-dim shrink-0">{zone}</p>
                          <div className="h-px flex-1 bg-border" />
                        </div>

                        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-5">
                          {zoneTables.map((t) => {
                            const selected = selectedTable?.id === t.id;
                            const isOccupied = t.status === "Occupied";
                            const isReserved = t.status === "Reserved";
                            return (
                              <HoloSurface
                                as="button"
                                key={t.id}
                                type="button"
                                onClick={() => setSelectedTableId(t.id)}
                                aria-pressed={selected}
                                className={cn(
                                  "flex min-h-[78px] flex-col justify-between rounded-lg border p-3 text-left transition-colors",
                                  selected
                                    ? "border-lime bg-lime-soft text-foreground"
                                    : isOccupied
                                      ? "border-lime-ring bg-raised text-foreground hover:border-lime"
                                      : isReserved
                                        ? "ds-reserved-stripe border-warning/45 text-foreground hover:border-warning"
                                        : "border-border bg-table-open text-foreground hover:border-border-strong"
                                )}
                              >
                                <div className="flex items-center justify-between gap-1">
                                  <span
                                    className={cn(
                                      "font-mono text-xs font-medium",
                                      isReserved && !selected && "rounded-sm bg-card/90 px-1"
                                    )}
                                  >
                                    {t.number}
                                  </span>
                                  <span
                                    className={cn(
                                      "text-[10px] font-medium",
                                      isOccupied
                                        ? "text-lime"
                                        : isReserved
                                          ? "rounded-sm bg-card/90 px-1 text-warning"
                                          : "text-dim"
                                    )}
                                  >
                                    {isOccupied
                                      ? formatINR(t.bill || 0)
                                      : isReserved
                                        ? "Reserved"
                                        : "Open"}
                                  </span>
                                </div>
                                <span
                                  className={cn(
                                    "text-[11px] text-dim tabular-nums",
                                    isReserved && !selected && "w-fit rounded-sm bg-card/90 px-1 text-warning"
                                  )}
                                >
                                  {isOccupied
                                    ? `${t.guests}/${t.seats} seated`
                                    : `${t.seats} seats`}
                                </span>
                              </HoloSurface>
                            );
                          })}
                        </div>
                      </div>
                    );
                  })}
                </CardContent>
              ) : (
                <Suspense fallback={<Skeleton className="h-[346px] w-full rounded-none" />}>
                  <FloorView3D
                    embedded
                    tables={tables}
                    selectedTable={selectedTable?.number}
                    onSelectTable={(num) => num && setSelectedTableId(num)}
                  />
                </Suspense>
              )}
            </Card>

            {/* Selected Table Inspector */}
            <Card className="lg:col-span-4 overflow-hidden">
              <CardHeader className="flex-row items-center justify-between space-y-0 border-b border-border">
                <CardTitle>
                  {selectedTable ? `Table ${selectedTable.number}` : "Select a table"}
                </CardTitle>
                {selectedTable && (
                  <div className="flex items-center gap-1">
                    <Button
                      variant="ghost"
                      size="icon"
                      onClick={() => openEdit(selectedTable)}
                      aria-label={`Edit ${selectedTable.number}`}
                      className="h-7 w-7"
                    >
                      <Pencil className="h-3.5 w-3.5" />
                    </Button>
                    <Button
                      variant="ghost"
                      size="icon"
                      onClick={() => setDeleteTarget(selectedTable)}
                      aria-label={`Delete ${selectedTable.number}`}
                      className="h-7 w-7 text-danger hover:text-danger"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </Button>
                  </div>
                )}
              </CardHeader>

              {!selectedTable ? (
                <EmptyState
                  title="No table selected"
                  description="Pick a table on the floor plan to edit status or generate its QR code."
                />
              ) : (
                <div className="divide-y divide-border text-xs">
                  <div className="p-5 space-y-3">
                    <div className="flex justify-between">
                      <span className="text-muted">Zone</span>
                      <span className="font-medium text-foreground">{selectedTable.zone}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-muted">Capacity</span>
                      <span className="font-medium text-foreground tabular-nums">
                        {selectedTable.seats} seats
                      </span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-muted">Current bill</span>
                      <span className="font-mono font-medium text-foreground tabular-nums">
                        {formatINR(selectedTable.bill || 0)}
                      </span>
                    </div>
                  </div>

                  <div className="p-5 space-y-2.5">
                    <p className="font-medium text-foreground">Set status</p>
                    <div className="grid grid-cols-3 gap-2">
                      {STATUS_OPTIONS.map((status) => {
                        const active = selectedTable.status === status;
                        return (
                          <button
                            key={status}
                            type="button"
                            onClick={() => setTableStatus(selectedTable.id, status)}
                            aria-pressed={active}
                            className={cn(
                              "rounded-md border px-2 py-1.5 text-[11px] transition-colors",
                              active
                                ? "border-lime bg-lime text-on-lime font-semibold"
                                : "border-border bg-raised text-muted hover:text-foreground"
                            )}
                          >
                            {status}
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  <div className="p-5 space-y-2.5">
                    <p className="font-medium text-foreground">Active orders</p>
                    {activeOrdersForSelected.length === 0 ? (
                      <p className="text-muted">No open orders at this table.</p>
                    ) : (
                      <div className="space-y-2">
                        {activeOrdersForSelected.map((ord) => (
                          <button
                            key={ord.id}
                            type="button"
                            onClick={() => setModalOrderId(ord.id)}
                            className="flex w-full items-center justify-between rounded-md border border-border bg-raised px-3 py-2 text-left hover:border-border-strong transition-colors"
                          >
                            <div>
                              <p className="font-mono font-medium text-foreground">{ord.id}</p>
                              <p className="text-[11px] text-muted">{ord.orderStatus}</p>
                            </div>
                            <span className="font-mono font-medium text-foreground tabular-nums">
                              {formatINR(ord.amount)}
                            </span>
                          </button>
                        ))}
                      </div>
                    )}
                  </div>

                  <div className="p-5">
                    <Button className="w-full" onClick={() => setQrOpen(true)}>
                      <QrCode className="h-4 w-4" />
                      Generate table QR code
                    </Button>
                  </div>
                </div>
              )}
            </Card>
          </div>
        )}
      </div>

      {/* Add / Edit Table Modal */}
      <Dialog open={formOpen} onOpenChange={setFormOpen}>
        <DialogContent className="max-w-sm">
          <DialogHeader>
            <DialogTitle>{form.id ? "Edit table" : "Add table"}</DialogTitle>
            <DialogDescription>
              Updates appear immediately on Overview and the 3D floor view.
            </DialogDescription>
          </DialogHeader>

          <form onSubmit={handleSave} className="space-y-3.5 text-xs">
            <div className="space-y-1">
              <label htmlFor="table-num" className="font-medium text-foreground">
                Table number
              </label>
              <Input
                id="table-num"
                value={form.number}
                onChange={(e) => {
                  setForm((p) => ({ ...p, number: e.target.value }));
                  setFormErrors((p) => ({ ...p, number: "" }));
                }}
                placeholder="e.g. T-21"
              />
              {formErrors.number && (
                <p className="text-[11px] text-danger">{formErrors.number}</p>
              )}
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1">
                <label htmlFor="table-zone" className="font-medium text-foreground">
                  Zone
                </label>
                <select
                  id="table-zone"
                  value={form.zone}
                  onChange={(e) => setForm((p) => ({ ...p, zone: e.target.value }))}
                  className="h-8 w-full rounded-md border border-border bg-card px-2.5 text-xs text-foreground"
                >
                  {ZONES.map((z) => (
                    <option key={z} value={z}>
                      {z}
                    </option>
                  ))}
                </select>
              </div>

              <div className="space-y-1">
                <label htmlFor="table-seats" className="font-medium text-foreground">
                  Seats
                </label>
                <Input
                  id="table-seats"
                  type="number"
                  min="1"
                  max="16"
                  value={form.seats}
                  onChange={(e) => {
                    setForm((p) => ({ ...p, seats: e.target.value }));
                    setFormErrors((p) => ({ ...p, seats: "" }));
                  }}
                />
                {formErrors.seats && (
                  <p className="text-[11px] text-danger">{formErrors.seats}</p>
                )}
              </div>
            </div>

            <div className="space-y-1">
              <label htmlFor="table-status" className="font-medium text-foreground">
                Status
              </label>
              <select
                id="table-status"
                value={form.status}
                onChange={(e) => setForm((p) => ({ ...p, status: e.target.value }))}
                className="h-8 w-full rounded-md border border-border bg-card px-2.5 text-xs text-foreground"
              >
                {STATUS_OPTIONS.map((s) => (
                  <option key={s} value={s}>
                    {s}
                  </option>
                ))}
              </select>
            </div>

            <DialogFooter>
              <Button type="button" variant="secondary" onClick={() => setFormOpen(false)}>
                Cancel
              </Button>
              <Button type="submit">{form.id ? "Save changes" : "Add table"}</Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* Real QR Code Modal */}
      <Dialog open={qrOpen} onOpenChange={setQrOpen}>
        <DialogContent className="max-w-sm">
          <DialogHeader>
            <DialogTitle>
              {selectedTable ? `QR code for ${selectedTable.number}` : "Table QR code"}
            </DialogTitle>
            <DialogDescription>
              Guests scan this to order directly from their table.
            </DialogDescription>
          </DialogHeader>

          <div className="flex flex-col items-center gap-3 py-2">
            {qrError ? (
              <p className="text-xs text-danger">{qrError}</p>
            ) : qrDataUrl ? (
              <img
                src={qrDataUrl}
                alt={`QR code for ${selectedTable?.number}`}
                className="h-56 w-56 rounded-lg border border-border bg-foreground p-2"
              />
            ) : (
              <Skeleton className="h-56 w-56" />
            )}
            <code className="max-w-full truncate rounded-sm border border-border bg-raised px-2 py-1 font-mono text-[10px] text-muted">
              {qrUrl}
            </code>
          </div>

          <DialogFooter className="sm:justify-between">
            <Button
              variant="secondary"
              size="sm"
              disabled={!qrSvg}
              onClick={handleDownloadSvg}
            >
              <Download className="h-3.5 w-3.5" />
              Download SVG
            </Button>
            <Button size="sm" disabled={!qrDataUrl} onClick={handleDownloadPng}>
              <Download className="h-3.5 w-3.5" />
              Download PNG
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Delete Confirmation */}
      <Dialog open={Boolean(deleteTarget)} onOpenChange={(open) => !open && setDeleteTarget(null)}>
        <DialogContent className="max-w-sm">
          <DialogHeader>
            <DialogTitle>Delete table?</DialogTitle>
            <DialogDescription>
              {deleteTarget
                ? `Remove ${deleteTarget.number} from the floor plan? This cannot be undone.`
                : ""}
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button variant="secondary" onClick={() => setDeleteTarget(null)}>
              Cancel
            </Button>
            <Button
              variant="destructive"
              onClick={() => {
                if (deleteTarget) deleteTable(deleteTarget.id);
                setDeleteTarget(null);
                setSelectedTableId(null);
              }}
            >
              Delete
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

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

export default Tables;
