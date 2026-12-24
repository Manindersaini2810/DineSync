import React, { useEffect, useRef, useState } from "react";
import { useLocation } from "react-router-dom";
import {
  AlertTriangle,
  Bell,
  Check,
  CheckCircle2,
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
import { CurtainHeading } from "@/components/ui/curtain-heading";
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
  const searchRef = useRef(null);
  const isOverview = location.pathname === "/";

  useEffect(() => {
    const onKeyDown = (e) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        searchRef.current?.focus();
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);

  const currentNav =
    NAV_ITEMS.find((item) =>
      item.path === "/" ? isOverview : location.pathname.startsWith(item.path)
    ) || NAV_ITEMS[0];

  const unreadCount = notifications.filter((n) => !n.read).length;

  return (
    <header
      className={cn(
        "fixed top-0 right-0 left-0 z-30 flex h-16 items-center justify-between gap-3 border-b border-border bg-chrome text-foreground px-4 sm:px-6",
        sidebarCollapsed ? "lg:left-[64px]" : "lg:left-[236px]"
      )}
    >
      {/* Mobile expanded search bar */}
      {mobileSearchOpen ? (
        <div className="flex w-full items-center gap-2 sm:hidden">
          <div className="relative flex-1">
            <Search className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-muted" />
            <Input
              autoFocus
              value={searchQuery}
              onChange={(e) => onSearchChange?.(e.target.value)}
              placeholder="Find order, guest, table"
              aria-label="Search orders"
              className="pl-8"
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
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={onOpenMobileMenu}
              aria-label="Open navigation menu"
              className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-md border border-border bg-card text-foreground hover:bg-raised lg:hidden transition-colors"
            >
              <Menu className="h-4 w-4" />
            </button>

            {isOverview ? (
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <button
                    type="button"
                    aria-label="Select branch"
                    className="inline-flex items-center gap-2 rounded-md px-1.5 py-1 text-left transition-colors hover:bg-card min-w-0"
                  >
                    <span className="truncate font-display text-xl font-normal text-foreground">
                      {selectedRestaurant?.name || "The Urban Spoon"}
                    </span>
                    <span className="hidden sm:inline text-xs text-muted">
                      {selectedRestaurant?.branch}
                    </span>
                    <ChevronDown className="h-3.5 w-3.5 shrink-0 text-muted" />
                  </button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="start" className="w-64">
                  <DropdownMenuLabel>Branch</DropdownMenuLabel>
                  <DropdownMenuSeparator />
                  {restaurants.map((rest) => (
                    <DropdownMenuItem
                      key={rest.id}
                      onClick={() => onSelectRestaurant?.(rest)}
                      className={cn(
                        "justify-between",
                        rest.id === selectedRestaurant?.id &&
                          "bg-lime-soft border-l-[3px] border-l-lime rounded-l-none"
                      )}
                    >
                      <div className="min-w-0">
                        <p className="text-xs font-medium text-foreground">{rest.name}</p>
                        <p className="text-[11px] text-muted">
                          {rest.branch}, {rest.city}
                        </p>
                      </div>
                      {rest.id === selectedRestaurant?.id && (
                        <Check className="h-3.5 w-3.5 shrink-0 text-lime" />
                      )}
                    </DropdownMenuItem>
                  ))}
                </DropdownMenuContent>
              </DropdownMenu>
            ) : (
              <div className="min-w-0 leading-tight">
                <div className="hidden sm:flex items-center gap-1 text-[11px] text-muted">
                  <span>{selectedRestaurant?.name || "The Urban Spoon"}</span>
                  <ChevronRight className="h-3 w-3" />
                  <span className="truncate">{currentNav.label}</span>
                </div>
                <CurtainHeading
                  tag="h1"
                  className="truncate font-display text-[17px] font-medium text-foreground"
                >
                  {currentNav.label}
                </CurtainHeading>
              </div>
            )}
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => setMobileSearchOpen(true)}
              aria-label="Search orders"
              className="inline-flex h-8 w-8 items-center justify-center rounded-md border border-border bg-card text-muted hover:bg-raised hover:text-foreground sm:hidden transition-colors"
            >
              <Search className="h-3.5 w-3.5" />
            </button>

            <div className="relative hidden sm:block w-56 lg:w-72">
              <Search className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-muted" />
              <Input
                ref={searchRef}
                value={searchQuery}
                onChange={(e) => onSearchChange?.(e.target.value)}
                placeholder="Search orders, guests, tables"
                aria-label="Search orders"
                className="h-9 rounded-md pl-8 pr-12 bg-card border-border"
              />
              <kbd className="pointer-events-none absolute right-2 top-1/2 hidden -translate-y-1/2 rounded border border-border bg-raised px-1.5 py-0.5 font-mono text-[10px] text-muted lg:inline-block">
                ⌘K
              </kbd>
            </div>

            <button
              type="button"
              onClick={onToggleOffline}
              title="Click to simulate offline/online sync"
              aria-label={`Sync status: ${syncState}`}
              className={cn(
                "inline-flex h-9 items-center gap-1.5 rounded-md border px-2.5 sm:px-3 text-xs transition-colors",
                syncState === "offline" || syncState === "syncing"
                  ? "border-warning/45 bg-warning-soft text-warning font-semibold"
                  : "border-border bg-card text-foreground hover:bg-raised"
              )}
            >
              {syncState === "syncing" ? (
                <>
                  <RefreshCw className="h-3.5 w-3.5 text-warning animate-spin" aria-hidden="true" />
                  <span className="hidden sm:inline">Syncing</span>
                </>
              ) : syncState === "offline" ? (
                <>
                  <WifiOff className="h-3.5 w-3.5 text-warning" aria-hidden="true" />
                  <span className="hidden sm:inline">
                    Offline{pendingCount > 0 ? ` (${pendingCount})` : ""}
                  </span>
                </>
              ) : (
                <>
                  <Wifi className="h-3.5 w-3.5 text-lime" aria-hidden="true" />
                  <span className="hidden sm:inline">Synced</span>
                </>
              )}
            </button>

            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <button
                  type="button"
                  aria-label={`Notifications (${unreadCount} unread)`}
                  className="relative inline-flex h-9 w-9 items-center justify-center rounded-md border border-border bg-card text-foreground hover:bg-raised transition-colors"
                >
                  <Bell className="h-4 w-4" />
                  {unreadCount > 0 && (
                    <span className="absolute right-2 top-2 h-1.5 w-1.5 rounded-full bg-lime" />
                  )}
                </button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="w-80 p-0">
                <div className="flex items-center justify-between border-b border-border px-3.5 py-2.5">
                  <span className="text-xs font-semibold text-foreground">
                    Alerts ({unreadCount})
                  </span>
                  {unreadCount > 0 && (
                    <button
                      type="button"
                      onClick={onMarkAllRead}
                      className="text-[11px] font-medium text-lime hover:underline"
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
                          "flex w-full items-start gap-2.5 px-3.5 py-3 text-left hover:bg-hover-surface transition-colors",
                          !n.read && "bg-lime-soft border-l-[3px] border-l-lime"
                        )}
                      >
                        {n.severity === "danger" ? (
                          <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0 text-danger" aria-hidden="true" />
                        ) : n.severity === "warning" ? (
                          <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0 text-warning" aria-hidden="true" />
                        ) : (
                          <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-lime" aria-hidden="true" />
                        )}
                        <div className="min-w-0 flex-1">
                          <div className="flex items-center justify-between gap-2">
                            <p
                              className={cn(
                                "truncate text-xs",
                                n.read ? "text-muted" : "font-semibold text-foreground"
                              )}
                            >
                              {n.title}
                            </p>
                            <span className="shrink-0 text-[10px] text-muted tabular-nums">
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
