import React, { useState } from "react";
import { NavLink, useNavigate } from "react-router-dom";
import {
  BarChart3,
  ChefHat,
  ChevronLeft,
  ChevronRight,
  ChevronsUpDown,
  Grid2x2,
  LayoutDashboard,
  LogOut,
  Package,
  Receipt,
  Settings,
  ShieldAlert,
  ShoppingBag,
  User,
  Users,
  UtensilsCrossed,
  X,
} from "lucide-react";
import { cn } from "@/lib/utils";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";

export const NAV_ITEMS = [
  { label: "Overview", path: "/", icon: LayoutDashboard },
  { label: "Orders", path: "/orders", icon: ShoppingBag },
  { label: "Tables", path: "/tables", icon: Grid2x2 },
  { label: "Menu Management", path: "/menu", icon: UtensilsCrossed },
  { label: "Kitchen Display", path: "/kitchen", icon: ChefHat },
  { label: "Fraud Detection", path: "/fraud", icon: ShieldAlert, countKey: "fraud" },
  { label: "POS & Billing", path: "/pos", icon: Receipt },
  { label: "Inventory", path: "/inventory", icon: Package, countKey: "inventory" },
  { label: "Customers", path: "/customers", icon: Users },
  { label: "Analytics", path: "/analytics", icon: BarChart3 },
  { label: "Settings", path: "/settings", icon: Settings },
];

export function Sidebar({
  collapsed,
  onToggleCollapse,
  mobileOpen,
  onCloseMobile,
  pendingFraudCount = 0,
  criticalInventoryCount = 0,
  onConfirmLogout,
}) {
  const [logoutOpen, setLogoutOpen] = useState(false);
  const navigate = useNavigate();

  const renderContent = (isMobile = false) => {
    const slim = isMobile ? false : collapsed;
    return (
      <div className="flex h-full flex-col bg-background border-r border-border">
        {/* Brand */}
        <div
          className={cn(
            "flex h-14 shrink-0 items-center border-b border-border px-3.5",
            slim ? "justify-center px-2" : "justify-between"
          )}
        >
          <div className="flex items-center gap-2.5 min-w-0">
            <img src="/logo.svg" alt="DineSync" className="h-7 w-7 shrink-0 rounded-md" />
            {!slim && (
              <span className="truncate text-sm font-semibold tracking-tight text-foreground">
                DineSync
              </span>
            )}
          </div>
          {isMobile && (
            <button
              type="button"
              onClick={onCloseMobile}
              aria-label="Close menu"
              className="rounded-md p-1 text-muted hover:bg-raised hover:text-foreground transition-colors"
            >
              <X className="h-4 w-4" />
            </button>
          )}
        </div>

        {/* Nav */}
        <nav aria-label="Main navigation" className="flex-1 overflow-y-auto px-2 py-3 space-y-0.5">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const count =
              item.countKey === "fraud"
                ? pendingFraudCount
                : item.countKey === "inventory"
                  ? criticalInventoryCount
                  : 0;

            return (
              <NavLink
                key={item.path}
                to={item.path}
                end={item.path === "/"}
                title={slim ? item.label : undefined}
                onClick={() => isMobile && onCloseMobile()}
                className={({ isActive }) =>
                  cn(
                    "flex items-center rounded-md text-[13px] transition-colors",
                    slim
                      ? "mx-auto h-9 w-9 justify-center"
                      : "gap-2.5 px-2.5 py-2",
                    isActive
                      ? "bg-primary text-primary-foreground font-semibold"
                      : "text-muted hover:bg-card hover:text-foreground"
                  )
                }
              >
                {({ isActive }) => (
                  <>
                    <Icon
                      className={cn(
                        "h-4 w-4 shrink-0",
                        isActive ? "text-primary-foreground" : "text-current"
                      )}
                    />
                    {!slim && (
                      <>
                        <span className="flex-1 truncate">{item.label}</span>
                        {count > 0 && (
                          <span
                            className={cn(
                              "text-[11px] font-semibold tabular-nums",
                              isActive
                                ? "text-primary-foreground"
                                : item.countKey === "fraud"
                                  ? "text-danger"
                                  : "text-warning"
                            )}
                          >
                            {count}
                          </span>
                        )}
                      </>
                    )}
                  </>
                )}
              </NavLink>
            );
          })}
        </nav>

        {/* Footer: Collapse + Single Owner Profile Menu */}
        <div className="border-t border-border p-2 space-y-2">
          {!isMobile && (
            <button
              type="button"
              onClick={onToggleCollapse}
              aria-label={slim ? "Expand sidebar" : "Collapse sidebar"}
              className={cn(
                "flex h-8 w-full items-center rounded-md text-xs text-muted hover:bg-card hover:text-foreground transition-colors",
                slim ? "justify-center" : "justify-between px-2.5"
              )}
            >
              {!slim && <span>Collapse</span>}
              {slim ? (
                <ChevronRight className="h-4 w-4" />
              ) : (
                <ChevronLeft className="h-4 w-4" />
              )}
            </button>
          )}

          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <button
                type="button"
                aria-label="Owner profile menu"
                className={cn(
                  "flex w-full items-center rounded-md border border-border bg-card text-left whitespace-nowrap transition-colors hover:bg-raised",
                  slim ? "justify-center p-1.5" : "gap-2.5 p-2"
                )}
              >
                <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-sm bg-raised text-[11px] font-semibold text-foreground">
                  AO
                </span>
                {!slim && (
                  <>
                    <div className="min-w-0 flex-1 leading-tight">
                      <p className="truncate text-xs font-medium text-foreground">Admin Owner</p>
                      <p className="truncate text-[11px] text-muted">admin@dinesync.in</p>
                    </div>
                    <ChevronsUpDown className="h-3.5 w-3.5 shrink-0 text-muted" />
                  </>
                )}
              </button>
            </DropdownMenuTrigger>
            <DropdownMenuContent side={slim ? "right" : "top"} align="start" className="w-52">
              <DropdownMenuLabel>
                <p className="text-xs font-medium text-foreground">Admin Owner</p>
                <p className="text-[11px] font-normal text-muted">admin@dinesync.in</p>
              </DropdownMenuLabel>
              <DropdownMenuSeparator />
              <DropdownMenuItem
                onClick={() => {
                  if (isMobile) onCloseMobile();
                  navigate("/settings");
                }}
              >
                <User className="h-3.5 w-3.5 text-muted" />
                Profile
              </DropdownMenuItem>
              <DropdownMenuItem
                onClick={() => {
                  if (isMobile) onCloseMobile();
                  navigate("/fraud");
                }}
              >
                <ShieldAlert className="h-3.5 w-3.5 text-muted" />
                Fraud rules
              </DropdownMenuItem>
              <DropdownMenuItem
                onClick={() => {
                  if (isMobile) onCloseMobile();
                  navigate("/settings");
                }}
              >
                <Settings className="h-3.5 w-3.5 text-muted" />
                Settings
              </DropdownMenuItem>
              <DropdownMenuSeparator />
              <DropdownMenuItem
                onClick={() => setLogoutOpen(true)}
                className="text-danger focus:text-danger"
              >
                <LogOut className="h-3.5 w-3.5" />
                Log out
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
      </div>
    );
  };

  return (
    <>
      {/* Fixed desktop sidebar — instant width swap avoids animating layout reflow */}
      <aside
        className={cn(
          "fixed inset-y-0 left-0 z-40 hidden lg:block",
          collapsed ? "w-[60px]" : "w-[228px]"
        )}
      >
        {renderContent(false)}
      </aside>

      {/* Mobile drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 lg:hidden">
          <div onClick={onCloseMobile} className="absolute inset-0 bg-overlay" />
          <aside className="relative h-full w-[248px]">
            {renderContent(true)}
          </aside>
        </div>
      )}

      {/* Logout confirmation modal */}
      <Dialog open={logoutOpen} onOpenChange={setLogoutOpen}>
        <DialogContent className="max-w-sm">
          <DialogHeader>
            <DialogTitle>Log out of DineSync?</DialogTitle>
            <DialogDescription>
              Any actions currently queued offline stay saved on this device until you reconnect.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button variant="secondary" onClick={() => setLogoutOpen(false)}>
              Stay signed in
            </Button>
            <Button
              variant="destructive"
              onClick={() => {
                setLogoutOpen(false);
                onConfirmLogout?.();
              }}
            >
              Log out
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}

export default Sidebar;
