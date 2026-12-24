// Sortable column header pattern adapted from 21st.dev Data Table 01 (id 51541, Dashboardblocks) — restyled to DineSync tokens.

import React, { useMemo, useState } from "react";
import { ArrowDown, ArrowUp, ArrowUpDown, MoreHorizontal, X } from "lucide-react";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Card, CardHeader, CardTitle } from "@/components/ui/card";
import { EmptyState } from "@/components/common/EmptyState";
import { cn } from "@/lib/utils";
import { formatINR } from "@/utils/formatters";

const STATUS_TABS = ["All", "Held", "Preparing", "Ready", "Served", "Rejected"];

const STATUS_DOT_CLASS = {
  Held: "bg-danger",
  Preparing: "bg-warning",
  Ready: "bg-primary",
  Served: "bg-muted",
  Rejected: "bg-danger",
};

function SortHeader({ label, columnKey, sort, onToggle, align = "left" }) {
  const active = sort.key === columnKey;
  const Icon = !active
    ? ArrowUpDown
    : sort.dir === "asc"
      ? ArrowUp
      : ArrowDown;

  return (
    <button
      type="button"
      onClick={() => onToggle(columnKey)}
      className={cn(
        "inline-flex items-center gap-1 text-[11px] font-medium transition-colors hover:text-foreground",
        active ? "text-foreground" : "text-muted",
        align === "right" && "ml-auto flex-row-reverse"
      )}
    >
      <span>{label}</span>
      <Icon className="h-3 w-3 shrink-0" aria-hidden="true" />
    </button>
  );
}

export function RecentOrders({
  orders = [],
  globalSearch = "",
  onClearGlobalSearch,
  tableFilter = null,
  onClearTableFilter,
  isOrderPendingSync,
  onViewOrder,
  onUpdateStatus,
  onApprove,
  onReject,
}) {
  const [statusFilter, setStatusFilter] = useState("All");
  const [sort, setSort] = useState({ key: "id", dir: "desc" });
  const query = globalSearch.trim().toLowerCase();

  const toggleSort = (key) => {
    setSort((prev) =>
      prev.key === key
        ? { key, dir: prev.dir === "asc" ? "desc" : "asc" }
        : { key, dir: key === "amount" ? "desc" : "asc" }
    );
  };

  const filtered = useMemo(() => {
    const matches = orders.filter((order) => {
      if (tableFilter && order.table !== tableFilter) return false;
      if (statusFilter !== "All" && order.orderStatus !== statusFilter) return false;
      if (!query) return true;
      return (
        order.id.toLowerCase().includes(query) ||
        order.customer.toLowerCase().includes(query) ||
        order.table.toLowerCase().includes(query) ||
        order.items.some((item) => item.name.toLowerCase().includes(query))
      );
    });

    const factor = sort.dir === "asc" ? 1 : -1;
    return [...matches].sort((a, b) => {
      if (sort.key === "amount") return (a.amount - b.amount) * factor;
      if (sort.key === "customer") return a.customer.localeCompare(b.customer) * factor;
      if (sort.key === "orderStatus") return a.orderStatus.localeCompare(b.orderStatus) * factor;
      return a.id.localeCompare(b.id) * factor;
    });
  }, [orders, tableFilter, statusFilter, query, sort]);

  const clearAllFilters = () => {
    setStatusFilter("All");
    onClearTableFilter?.();
    onClearGlobalSearch?.();
  };

  const ariaSortFor = (key) =>
    sort.key !== key ? "none" : sort.dir === "asc" ? "ascending" : "descending";

  return (
    <Card aria-label="Recent orders" className="overflow-hidden">
      <CardHeader className="flex-row flex-wrap items-center justify-between gap-2 space-y-0 border-b border-border px-4 py-3 sm:px-5">
        <div className="flex flex-wrap items-center gap-2">
          <CardTitle>Recent orders</CardTitle>
          {tableFilter && (
            <button
              type="button"
              onClick={onClearTableFilter}
              className="inline-flex items-center gap-1 rounded-sm border border-border bg-raised px-2 py-0.5 text-[11px] text-foreground hover:border-primary"
            >
              Table {tableFilter}
              <X className="h-3 w-3 text-muted" />
            </button>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-1">
          {STATUS_TABS.map((status) => {
            const active = statusFilter === status;
            return (
              <button
                key={status}
                type="button"
                onClick={() => setStatusFilter(status)}
                aria-pressed={active}
                className={cn(
                  "rounded-sm px-2 py-0.5 text-[11px] transition-colors",
                  active
                    ? "bg-raised text-foreground font-medium border border-border"
                    : "text-muted hover:text-foreground border border-transparent"
                )}
              >
                {status}
              </button>
            );
          })}
        </div>
      </CardHeader>

      <div className="min-h-[200px] overflow-x-auto">
        {filtered.length === 0 ? (
          <EmptyState
            title="No orders match"
            description="Adjust the status filter, table selection, or search query."
            actionLabel="Reset filters"
            onAction={clearAllFilters}
          />
        ) : (
          <table className="w-full min-w-[700px] border-collapse text-left text-xs">
            <thead>
              <tr className="border-b border-border text-[11px] font-medium text-muted">
                <th className="py-2.5 pl-4 pr-2 sm:pl-5" aria-sort={ariaSortFor("id")}>
                  <SortHeader label="Order" columnKey="id" sort={sort} onToggle={toggleSort} />
                </th>
                <th className="py-2.5 px-2" aria-sort={ariaSortFor("customer")}>
                  <SortHeader
                    label="Customer"
                    columnKey="customer"
                    sort={sort}
                    onToggle={toggleSort}
                  />
                </th>
                <th className="py-2.5 px-2">Table</th>
                <th className="py-2.5 px-2">Items</th>
                <th
                  className="py-2.5 px-2 text-right"
                  aria-sort={ariaSortFor("amount")}
                >
                  <SortHeader
                    label="Amount"
                    columnKey="amount"
                    sort={sort}
                    onToggle={toggleSort}
                    align="right"
                  />
                </th>
                <th className="py-2.5 px-2">Time</th>
                <th className="py-2.5 px-2">Payment</th>
                <th className="py-2.5 px-2" aria-sort={ariaSortFor("orderStatus")}>
                  <SortHeader
                    label="Status"
                    columnKey="orderStatus"
                    sort={sort}
                    onToggle={toggleSort}
                  />
                </th>
                <th className="py-2.5 pl-2 pr-4 sm:pr-5 text-right">
                  <span className="sr-only">Actions</span>
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border/70">
              {filtered.map((order) => {
                const pendingSync = isOrderPendingSync?.(order.id);
                const qtySum = order.items.reduce((s, i) => s + i.qty, 0);
                return (
                  <tr
                    key={order.id}
                    className={cn(
                      "transition-colors hover:bg-raised/60",
                      order.orderStatus === "Held" && "bg-danger-soft"
                    )}
                  >
                    <td className="py-2.5 pl-4 pr-2 sm:pl-5 font-medium tabular-nums text-foreground whitespace-nowrap">
                      <button
                        type="button"
                        onClick={() => onViewOrder?.(order)}
                        className="hover:underline"
                      >
                        {order.id}
                      </button>
                    </td>
                    <td className="py-2.5 px-2 text-foreground whitespace-nowrap">
                      {order.customer}
                    </td>
                    <td className="py-2.5 px-2 text-muted whitespace-nowrap">
                      {order.table}
                    </td>
                    <td className="py-2.5 px-2 text-muted max-w-[160px] truncate">
                      {order.items[0]?.name}
                      {qtySum > 1 ? `, ${qtySum} total` : ""}
                    </td>
                    <td className="py-2.5 px-2 text-right font-medium text-foreground tabular-nums whitespace-nowrap">
                      {formatINR(order.amount)}
                    </td>
                    <td className="py-2.5 px-2 text-muted tabular-nums whitespace-nowrap">
                      {order.time}
                    </td>
                    <td className="py-2.5 px-2 whitespace-nowrap">
                      <span
                        className={
                          order.paymentStatus === "Paid"
                            ? "text-muted"
                            : order.paymentStatus === "Pending"
                              ? "text-warning"
                              : "text-danger"
                        }
                      >
                        {order.paymentStatus}
                      </span>
                    </td>
                    <td className="py-2.5 px-2 whitespace-nowrap">
                      <span className="inline-flex items-center gap-1.5 text-foreground">
                        <span
                          className={cn(
                            "h-1.5 w-1.5 rounded-full",
                            pendingSync
                              ? "bg-warning"
                              : STATUS_DOT_CLASS[order.orderStatus] || "bg-muted"
                          )}
                          aria-hidden="true"
                        />
                        {pendingSync ? "Pending sync" : order.orderStatus}
                      </span>
                    </td>
                    <td className="py-2.5 pl-2 pr-4 sm:pr-5 text-right whitespace-nowrap">
                      <DropdownMenu>
                        <DropdownMenuTrigger asChild>
                          <button
                            type="button"
                            aria-label={`Actions for ${order.id}`}
                            className="inline-flex h-7 w-7 items-center justify-center rounded-sm text-muted hover:bg-raised hover:text-foreground transition-colors"
                          >
                            <MoreHorizontal className="h-4 w-4" />
                          </button>
                        </DropdownMenuTrigger>
                        <DropdownMenuContent align="end">
                          <DropdownMenuItem onClick={() => onViewOrder?.(order)}>
                            View details
                          </DropdownMenuItem>
                          {order.fraudStatus === "Pending review" && !pendingSync && (
                            <>
                              <DropdownMenuSeparator />
                              <DropdownMenuItem onClick={() => onApprove?.(order.id)}>
                                Approve to kitchen
                              </DropdownMenuItem>
                              <DropdownMenuItem
                                onClick={() => onReject?.(order.id)}
                                className="text-danger focus:text-danger"
                              >
                                Reject order
                              </DropdownMenuItem>
                            </>
                          )}
                          {order.orderStatus === "Preparing" && (
                            <DropdownMenuItem
                              onClick={() => onUpdateStatus?.(order.id, "Ready")}
                            >
                              Mark ready
                            </DropdownMenuItem>
                          )}
                          {order.orderStatus === "Ready" && (
                            <DropdownMenuItem
                              onClick={() => onUpdateStatus?.(order.id, "Served")}
                            >
                              Mark served
                            </DropdownMenuItem>
                          )}
                        </DropdownMenuContent>
                      </DropdownMenu>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        )}
      </div>
    </Card>
  );
}

export default RecentOrders;
