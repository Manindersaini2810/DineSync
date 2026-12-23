import React from "react";
import { useLocation } from "react-router-dom";
import {
  Bell,
  Check,
  ChevronDown,
  ChevronRight,
  Menu,
  RefreshCw,
  Search,
  Wifi,
  WifiOff,
} from "lucide-react";
import { NAV_ITEMS } from "./Sidebar";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";

export function Header({
  sidebarCollapsed,
  restaurants = [],
  selectedRestaurant,
  onSelectRestaurant,
  searchQuery,
  onSearchChange,
  notifications = [],
  onMarkRead,
  onMarkAllRead,
  syncState = "synced",
  pendingCount = 0,
  onToggleOffline,
  onOpenMobileMenu,
}) {
  const location = useLocation();
  const isOverview = location.pathname === "/";

  const currentNav =
    NAV_ITEMS.find((item) =>
      item.path === "/" ? isOverview : location.pathname.startsWith(item.path)
    ) || NAV_ITEMS[0];

  const unreadCount = notifications.filter((n) => !n.read).length;

  return (
    <header
      className={cn(
        "fixed top-0 right-0 left-0 z-30 flex h-14 items-center justify-between gap-3 border-b border-[#303034] bg-[#0B0B0C] px-4 sm:px-5 transition-[left] duration-200",
        sidebarCollapsed ? "lg:left-[60px]" : "lg:left-[228px]"
      )}
    >
      {/* Left: mobile menu + title (breadcrumb hidden on Overview) */}
      <div className="flex items-center gap-2.5 min-w-0">
        <button
          type="button"
          onClick={onOpenMobileMenu}
          aria-label="Open navigation menu"
          className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-[6px] border border-[#303034] text-white hover:bg-[#171719] lg:hidden"
        >
          <Menu className="h-4 w-4" />
        </button>

        <div className="min-w-0 leading-tight">
          {!isOverview && (
            <div className="hidden sm:flex items-center gap-1 text-[11px] text-[#A1A1AA]">
              <span>{selectedRestaurant?.name || "The Urban Spoon"}</span>
              <ChevronRight className="h-3 w-3 text-[#71717A]" />
              <span className="truncate">{currentNav.label}</span>
            </div>
          )}
          <h1 className="truncate text-sm font-semibold text-white">
            {currentNav.label}
          </h1>
        </div>
      </div>

      {/* Right: full restaurant name selector, single global search, sync status, notifications */}
      <div className="flex items-center gap-2 shrink-0">
        {/* Restaurant selector — full name without truncation */}
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <button
              type="button"
              className="hidden md:inline-flex h-8 items-center gap-1.5 rounded-[6px] border border-[#303034] bg-[#171719] px-2.5 text-xs text-white whitespace-nowrap hover:bg-[#202023] transition-colors"
            >
              <span>
                {selectedRestaurant?.name} · {selectedRestaurant?.branch}
              </span>
              <ChevronDown className="h-3.5 w-3.5 shrink-0 text-[#A1A1AA]" />
            </button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end" className="w-64">
            <DropdownMenuLabel>Branch</DropdownMenuLabel>
            <DropdownMenuSeparator />
            {restaurants.map((rest) => (
              <DropdownMenuItem
                key={rest.id}
                onClick={() => onSelectRestaurant?.(rest)}
                className="justify-between"
              >
                <div className="min-w-0">
                  <p className="text-xs font-medium text-white">{rest.name}</p>
                  <p className="text-[11px] text-[#A1A1AA]">
                    {rest.branch}, {rest.city}
                  </p>
                </div>
                {rest.id === selectedRestaurant?.id && (
                  <Check className="h-3.5 w-3.5 shrink-0 text-[#C6F432]" />
                )}
              </DropdownMenuItem>
            ))}
          </DropdownMenuContent>
        </DropdownMenu>

        {/* Single global search */}
        <div className="relative hidden sm:block w-44 lg:w-56">
          <Search className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[#71717A]" />
          <Input
            value={searchQuery}
            onChange={(e) => onSearchChange?.(e.target.value)}
            placeholder="Search order, customer, table"
            aria-label="Search orders"
            className="pl-8 bg-[#171719]"
          />
        </div>

        {/* Sync status */}
        <button
          type="button"
          onClick={onToggleOffline}
          title="Click to simulate offline/online sync"
          className="inline-flex h-8 items-center gap-1.5 rounded-[6px] border border-[#303034] bg-[#171719] px-2.5 text-xs hover:bg-[#202023] transition-colors"
        >
          {syncState === "syncing" ? (
            <>
              <RefreshCw className="h-3.5 w-3.5 text-[#F59E0B] animate-spin" />
              <span className="hidden sm:inline text-[#F59E0B]">Syncing</span>
            </>
          ) : syncState === "offline" ? (
            <>
              <WifiOff className="h-3.5 w-3.5 text-[#F59E0B]" />
              <span className="hidden sm:inline text-[#F59E0B]">
                Offline{pendingCount > 0 ? ` (${pendingCount})` : ""}
              </span>
            </>
          ) : (
            <>
              <span className="h-1.5 w-1.5 rounded-full bg-[#C6F432]" aria-hidden="true" />
              <Wifi className="h-3.5 w-3.5 text-[#A1A1AA]" />
              <span className="hidden sm:inline text-white">Synced</span>
            </>
          )}
        </button>

        {/* Notifications */}
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <button
              type="button"
              aria-label={`Notifications (${unreadCount} unread)`}
              className="relative inline-flex h-8 w-8 items-center justify-center rounded-[6px] border border-[#303034] bg-[#171719] text-[#A1A1AA] hover:bg-[#202023] hover:text-white transition-colors"
            >
              <Bell className="h-4 w-4" />
              {unreadCount > 0 && (
                <span className="absolute right-1.5 top-1.5 h-1.5 w-1.5 rounded-full bg-[#EF4444]" />
              )}
            </button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end" className="w-80 p-0">
            <div className="flex items-center justify-between border-b border-[#303034] px-3 py-2">
              <span className="text-xs font-medium text-white">
                Alerts ({unreadCount})
              </span>
              {unreadCount > 0 && (
                <button
                  type="button"
                  onClick={onMarkAllRead}
                  className="text-[11px] text-[#A1A1AA] hover:text-white"
                >
                  Mark all read
                </button>
              )}
            </div>
            <div className="max-h-72 overflow-y-auto divide-y divide-[#303034]/70">
              {notifications.length === 0 ? (
                <p className="p-4 text-center text-xs text-[#A1A1AA]">
                  No active alerts.
                </p>
              ) : (
                notifications.map((n) => (
                  <button
                    key={n.id}
                    type="button"
                    onClick={() => onMarkRead?.(n.id)}
                    className={cn(
                      "flex w-full items-start gap-2.5 px-3 py-2.5 text-left hover:bg-[#2a2a2f] transition-colors",
                      !n.read && "ds-alert-flash"
                    )}
                  >
                    <span
                      className={cn(
                        "mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full",
                        n.severity === "danger"
                          ? "bg-[#EF4444]"
                          : n.severity === "warning"
                            ? "bg-[#F59E0B]"
                            : "bg-[#C6F432]"
                      )}
                    />
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center justify-between gap-2">
                        <p
                          className={cn(
                            "truncate text-xs",
                            n.read ? "text-[#A1A1AA]" : "font-medium text-white"
                          )}
                        >
                          {n.title}
                        </p>
                        <span className="shrink-0 text-[10px] text-[#71717A] tabular-nums">
                          {n.time}
                        </span>
                      </div>
                      <p className="mt-0.5 text-[11px] text-[#A1A1AA]">{n.body}</p>
                    </div>
                  </button>
                ))
              )}
            </div>
          </DropdownMenuContent>
        </DropdownMenu>
      </div>
    </header>
  );
}

export default Header;
