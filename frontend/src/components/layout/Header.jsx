import React, { useState } from "react";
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
  X,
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
  const [mobileSearchOpen, setMobileSearchOpen] = useState(false);
  const isOverview = location.pathname === "/";

  const currentNav =
    NAV_ITEMS.find((item) =>
      item.path === "/" ? isOverview : location.pathname.startsWith(item.path)
    ) || NAV_ITEMS[0];

  const unreadCount = notifications.filter((n) => !n.read).length;

  return (
    <header
      className={cn(
        "fixed top-0 right-0 left-0 z-30 flex h-14 items-center justify-between gap-2 border-b border-border bg-background px-3 sm:px-5",
        sidebarCollapsed ? "lg:left-[60px]" : "lg:left-[228px]"
      )}
    >
      {/* Mobile expanded search bar (keeps single global search accessible at 360px) */}
      {mobileSearchOpen ? (
        <div className="flex w-full items-center gap-2 sm:hidden">
          <div className="relative flex-1">
            <Search className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-dim" />
            <Input
              autoFocus
              value={searchQuery}
              onChange={(e) => onSearchChange?.(e.target.value)}
              placeholder="Search order, customer, table"
              aria-label="Search orders"
              className="pl-8 bg-card"
            />
          </div>
          <button
            type="button"
            onClick={() => {
              onSearchChange?.("");
              setMobileSearchOpen(false);
            }}
            aria-label="Close search"
            className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-md border border-border bg-card text-muted hover:text-foreground"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      ) : (
        <>
          {/* Left: mobile menu + title (breadcrumb hidden on Overview) */}
          <div className="flex items-center gap-2.5 min-w-0">
            <button
              type="button"
              onClick={onOpenMobileMenu}
              aria-label="Open navigation menu"
              className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-md border border-border text-foreground hover:bg-card lg:hidden transition-colors"
            >
              <Menu className="h-4 w-4" />
            </button>

            <div className="min-w-0 leading-tight">
              {!isOverview && (
                <div className="hidden sm:flex items-center gap-1 text-[11px] text-muted">
                  <span>{selectedRestaurant?.name || "The Urban Spoon"}</span>
                  <ChevronRight className="h-3 w-3 text-dim" />
                  <span className="truncate">{currentNav.label}</span>
                </div>
              )}
              <h1 className="truncate text-sm font-semibold text-foreground">
                {currentNav.label}
              </h1>
            </div>
          </div>

          {/* Right: branch selector, single global search, sync status, notifications */}
          <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
            {/* Restaurant selector (compact on 360px, full name on md+) */}
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <button
                  type="button"
                  aria-label="Select branch"
                  className="inline-flex h-8 items-center gap-1.5 rounded-md border border-border bg-card px-2 sm:px-2.5 text-xs text-foreground whitespace-nowrap hover:bg-raised transition-colors"
                >
                  <span className="hidden md:inline">
                    {selectedRestaurant?.name} ({selectedRestaurant?.branch})
                  </span>
                  <span className="md:hidden max-w-[82px] truncate">
                    {selectedRestaurant?.branch || "Branch"}
                  </span>
                  <ChevronDown className="h-3.5 w-3.5 shrink-0 text-muted" />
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
                      <p className="text-xs font-medium text-foreground">{rest.name}</p>
                      <p className="text-[11px] text-muted">
                        {rest.branch}, {rest.city}
                      </p>
                    </div>
                    {rest.id === selectedRestaurant?.id && (
                      <Check className="h-3.5 w-3.5 shrink-0 text-primary" />
                    )}
                  </DropdownMenuItem>
                ))}
              </DropdownMenuContent>
            </DropdownMenu>

            {/* Mobile search trigger (360px) */}
            <button
              type="button"
              onClick={() => setMobileSearchOpen(true)}
              aria-label="Search orders"
              className="inline-flex h-8 w-8 items-center justify-center rounded-md border border-border bg-card text-muted hover:bg-raised hover:text-foreground sm:hidden transition-colors"
            >
              <Search className="h-3.5 w-3.5" />
            </button>

            {/* Desktop global search */}
            <div className="relative hidden sm:block w-44 lg:w-56">
              <Search className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-dim" />
              <Input
                value={searchQuery}
                onChange={(e) => onSearchChange?.(e.target.value)}
                placeholder="Search order, customer, table"
                aria-label="Search orders"
                className="pl-8 bg-card"
              />
            </div>

            {/* Sync status */}
            <button
              type="button"
              onClick={onToggleOffline}
              title="Click to simulate offline/online sync"
              aria-label={`Sync status: ${syncState}`}
              className="inline-flex h-8 items-center gap-1.5 rounded-md border border-border bg-card px-2 sm:px-2.5 text-xs hover:bg-raised transition-colors"
            >
              {syncState === "syncing" ? (
                <>
                  <RefreshCw className="h-3.5 w-3.5 text-warning animate-spin" />
                  <span className="hidden sm:inline text-warning">Syncing</span>
                </>
              ) : syncState === "offline" ? (
                <>
                  <WifiOff className="h-3.5 w-3.5 text-warning" />
                  <span className="hidden sm:inline text-warning">
                    Offline{pendingCount > 0 ? ` (${pendingCount})` : ""}
                  </span>
                </>
              ) : (
                <>
                  <span className="h-1.5 w-1.5 rounded-full bg-primary" aria-hidden="true" />
                  <Wifi className="h-3.5 w-3.5 text-muted" />
                  <span className="hidden sm:inline text-foreground">Synced</span>
                </>
              )}
            </button>

            {/* Notifications */}
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <button
                  type="button"
                  aria-label={`Notifications (${unreadCount} unread)`}
                  className="relative inline-flex h-8 w-8 items-center justify-center rounded-md border border-border bg-card text-muted hover:bg-raised hover:text-foreground transition-colors"
                >
                  <Bell className="h-4 w-4" />
                  {unreadCount > 0 && (
                    <span className="absolute right-1.5 top-1.5 h-1.5 w-1.5 rounded-full bg-danger" />
                  )}
                </button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="w-80 p-0">
                <div className="flex items-center justify-between border-b border-border px-3 py-2">
                  <span className="text-xs font-medium text-foreground">
                    Alerts ({unreadCount})
                  </span>
                  {unreadCount > 0 && (
                    <button
                      type="button"
                      onClick={onMarkAllRead}
                      className="text-[11px] text-muted hover:text-foreground transition-colors"
                    >
                      Mark all read
                    </button>
                  )}
                </div>
                <div className="max-h-72 overflow-y-auto divide-y divide-border/70">
                  {notifications.length === 0 ? (
                    <p className="p-4 text-center text-xs text-muted">
                      No active alerts.
                    </p>
                  ) : (
                    notifications.map((n) => (
                      <button
                        key={n.id}
                        type="button"
                        onClick={() => onMarkRead?.(n.id)}
                        className={cn(
                          "flex w-full items-start gap-2.5 px-3 py-2.5 text-left hover:bg-hover-surface transition-colors",
                          !n.read && "ds-alert-flash"
                        )}
                      >
                        <span
                          className={cn(
                            "mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full",
                            n.severity === "danger"
                              ? "bg-danger"
                              : n.severity === "warning"
                                ? "bg-warning"
                                : "bg-primary"
                          )}
                        />
                        <div className="min-w-0 flex-1">
                          <div className="flex items-center justify-between gap-2">
                            <p
                              className={cn(
                                "truncate text-xs",
                                n.read ? "text-muted" : "font-medium text-foreground"
                              )}
                            >
                              {n.title}
                            </p>
                            <span className="shrink-0 text-[10px] text-dim tabular-nums">
                              {n.time}
                            </span>
                          </div>
                          <p className="mt-0.5 text-[11px] text-muted">{n.body}</p>
                        </div>
                      </button>
                    ))
                  )}
                </div>
              </DropdownMenuContent>
            </DropdownMenu>
          </div>
        </>
      )}
    </header>
  );
}

export default Header;
