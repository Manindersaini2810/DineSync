import React, { useMemo, useState } from "react";
import { MoreHorizontal, X } from "lucide-react";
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

const STATUS_DOT = {
  Held: "#EF4444",
  Preparing: "#F59E0B",
  Ready: "#C6F432",
  Served: "#A1A1AA",
  Rejected: "#EF4444",
};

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
  const query = globalSearch.trim().toLowerCase();

  const filtered = useMemo(() => {
    return orders.filter((order) => {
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
  }, [orders, tableFilter, statusFilter, query]);

  const clearAllFilters = () => {
    setStatusFilter("All");
    onClearTableFilter?.();
    onClearGlobalSearch?.();
  };

  return (
    <Card aria-label="Recent orders" className="overflow-hidden">
      <CardHeader className="flex-row flex-wrap items-center justify-between gap-2 space-y-0 border-b border-[#303034] px-4 py-3 sm:px-5">
        <div className="flex flex-wrap items-center gap-2">
          <CardTitle>Recent orders</CardTitle>
          {tableFilter && (
            <button
              type="button"
              onClick={onClearTableFilter}
              className="inline-flex items-center gap-1 rounded-[4px] border border-[#303034] bg-[#202023] px-2 py-0.5 text-[11px] text-white hover:border-[#C6F432]"
            >
              Table {tableFilter}
              <X className="h-3 w-3 text-[#A1A1AA]" />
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
                  "rounded-[4px] px-2 py-0.5 text-[11px] transition-colors",
                  active
                    ? "bg-[#202023] text-white font-medium border border-[#303034]"
                    : "text-[#A1A1AA] hover:text-white border border-transparent"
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
              <tr className="border-b border-[#303034] text-[11px] font-medium text-[#A1A1AA]">
                <th className="py-2.5 pl-4 pr-2 sm:pl-5">Order</th>
                <th className="py-2.5 px-2">Customer</th>
                <th className="py-2.5 px-2">Table</th>
                <th className="py-2.5 px-2">Items</th>
                <th className="py-2.5 px-2 text-right">Amount</th>
                <th className="py-2.5 px-2">Time</th>
                <th className="py-2.5 px-2">Payment</th>
                <th className="py-2.5 px-2">Status</th>
                <th className="py-2.5 pl-2 pr-4 sm:pr-5 text-right">
                  <span className="sr-only">Actions</span>
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#303034]/70">
              {filtered.map((order) => {
                const pendingSync = isOrderPendingSync?.(order.id);
                const qtySum = order.items.reduce((s, i) => s + i.qty, 0);
                return (
                  <tr
                    key={order.id}
                    className={cn(
                      "transition-colors hover:bg-[#202023]/60",
                      order.orderStatus === "Held" && "bg-[#EF4444]/[0.04]"
                    )}
                  >
                    <td className="py-2.5 pl-4 pr-2 sm:pl-5 font-medium tabular-nums text-white whitespace-nowrap">
                      <button
                        type="button"
                        onClick={() => onViewOrder?.(order)}
                        className="hover:underline"
                      >
                        {order.id}
                      </button>
                    </td>
                    <td className="py-2.5 px-2 text-white whitespace-nowrap">
                      {order.customer}
                    </td>
                    <td className="py-2.5 px-2 text-[#A1A1AA] whitespace-nowrap">
                      {order.table}
                    </td>
                    <td className="py-2.5 px-2 text-[#A1A1AA] max-w-[160px] truncate">
                      {order.items[0]?.name}
                      {qtySum > 1 ? ` · ${qtySum} total` : ""}
                    </td>
                    <td className="py-2.5 px-2 text-right font-medium text-white tabular-nums whitespace-nowrap">
                      {formatINR(order.amount)}
                    </td>
                    <td className="py-2.5 px-2 text-[#A1A1AA] tabular-nums whitespace-nowrap">
                      {order.time}
                    </td>
                    <td className="py-2.5 px-2 whitespace-nowrap">
                      <span
                        className={
                          order.paymentStatus === "Paid"
                            ? "text-[#A1A1AA]"
                            : order.paymentStatus === "Pending"
                              ? "text-[#F59E0B]"
                              : "text-[#EF4444]"
                        }
                      >
                        {order.paymentStatus}
                      </span>
                    </td>
                    <td className="py-2.5 px-2 whitespace-nowrap">
                      <span className="inline-flex items-center gap-1.5 text-white">
                        <span
                          className="h-1.5 w-1.5 rounded-full"
                          style={{
                            backgroundColor: pendingSync
                              ? "#F59E0B"
                              : STATUS_DOT[order.orderStatus] || "#A1A1AA",
                          }}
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
                            className="inline-flex h-7 w-7 items-center justify-center rounded-[4px] text-[#A1A1AA] hover:bg-[#202023] hover:text-white"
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
                                className="text-[#EF4444] focus:text-[#EF4444]"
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
