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
  Waves,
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
  { label: "Overview", path: "/", icon: LayoutDashboard, group: "service" },
  { label: "Orders", path: "/orders", icon: ShoppingBag, group: "service" },
  { label: "Tables", path: "/tables", icon: Grid2x2, group: "service" },
  { label: "Kitchen Display", path: "/kitchen", icon: ChefHat, group: "service" },
  { label: "Fraud Detection", path: "/fraud", icon: ShieldAlert, countKey: "fraud", group: "service" },
  { label: "Menu Management", path: "/menu", icon: UtensilsCrossed, group: "house" },
  { label: "POS & Billing", path: "/pos", icon: Receipt, group: "house" },
  { label: "Inventory", path: "/inventory", icon: Package, countKey: "inventory", group: "house" },
  { label: "Customers", path: "/customers", icon: Users, group: "house" },
  { label: "Analytics", path: "/analytics", icon: BarChart3, group: "house" },
  { label: "Flow Wave", path: "/showcase", icon: Waves, group: "house" },
  { label: "Settings", path: "/settings", icon: Settings, group: "house" },
];

const SERVICE_ITEMS = NAV_ITEMS.filter((i) => i.group === "service");
const HOUSE_ITEMS = NAV_ITEMS.filter((i) => i.group === "house");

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

  const renderGroup = (items, slim, isMobile, heading) => (
    <div className="space-y-0.5">
      {!slim && heading && (
        <p className="px-3 pb-1 text-[11px] font-medium text-dim">
          {heading}
        </p>
      )}
      {items.map((item) => {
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
                "relative flex items-center rounded-md text-[13px] transition-colors",
                slim ? "mx-auto h-9 w-9 justify-center" : "gap-2.5 px-3 py-2",
                isActive
                  ? "bg-raised text-foreground font-medium border border-border before:absolute before:left-0 before:top-2 before:bottom-2 before:w-[2px] before:rounded-full before:bg-lime"
                  : "border border-transparent text-muted hover:bg-card hover:text-foreground"
              )
            }
          >
            {({ isActive }) => (
              <>
                <Icon
                  className={cn(
                    "h-4 w-4 shrink-0",
                    isActive ? "text-lime" : "text-dim"
                  )}
                />
                {!slim && (
                  <>
                    <span className="flex-1 truncate">{item.label}</span>
                    {count > 0 && (
                      <span
                        className={cn(
                          "inline-flex min-w-[20px] items-center justify-center rounded-sm border px-1 py-0.5 font-mono text-[10px] tabular-nums",
                          isActive
                            ? "border-lime-ring bg-lime-soft text-lime"
                            : "border-border bg-card text-muted"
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
    </div>
  );

  const renderContent = (isMobile = false) => {
    const slim = isMobile ? false : collapsed;
    return (
      <div className="flex h-full flex-col bg-chrome text-foreground border-r border-border">
        {/* Brand */}
        <div
          className={cn(
            "flex h-16 shrink-0 items-center border-b border-border px-4",
            slim ? "justify-center px-2" : "justify-between"
          )}
        >
          <div className="flex items-center gap-2.5 min-w-0">
            <img src="/logo.svg" alt="DineSync" className="h-7 w-7 shrink-0 rounded-md" />
            {!slim && (
              <div className="min-w-0 leading-none">
                <span className="block truncate font-display text-xl font-normal tracking-[-0.02em] text-foreground">
                  DineSync
                </span>
                <span className="mt-0.5 block truncate text-[11px] text-muted">
                  Smart Restaurant OS
                </span>
              </div>
            )}
          </div>
          {isMobile && (
            <button
              type="button"
              onClick={onCloseMobile}
              aria-label="Close menu"
              className="rounded-md p-1 text-muted hover:bg-card hover:text-foreground transition-colors"
            >
              <X className="h-4 w-4" />
            </button>
          )}
        </div>

        {/* Grouped navigation */}
        <nav aria-label="Main navigation" className="flex-1 overflow-y-auto px-2.5 py-4 space-y-5">
          {renderGroup(SERVICE_ITEMS, slim, isMobile, "On the floor")}
          <div className="border-t border-border/80 pt-4">
            {renderGroup(HOUSE_ITEMS, slim, isMobile, "Back of house")}
          </div>
        </nav>

        {/* Footer: Collapse + Single Owner Profile Menu */}
        <div className="border-t border-border p-2.5 space-y-2">
          {!isMobile && (
            <button
              type="button"
              onClick={onToggleCollapse}
              aria-label={slim ? "Expand sidebar" : "Collapse sidebar"}
              className={cn(
                "flex h-8 w-full items-center rounded-md text-xs text-muted hover:bg-card hover:text-foreground transition-colors",
                slim ? "justify-center" : "justify-between px-3"
              )}
            >
              {!slim && <span>Collapse rail</span>}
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
                  slim ? "justify-center p-1.5" : "gap-2.5 px-2.5 py-2"
                )}
              >
                <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-sm border border-border-strong bg-raised text-[11px] font-medium text-foreground">
                  AO
                </span>
                {!slim && (
                  <>
                    <div className="min-w-0 flex-1 leading-tight">
                      <p className="truncate text-xs font-medium text-foreground">Admin</p>
                      <p className="truncate text-[11px] text-muted">Owner</p>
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
      <aside
        className={cn(
          "fixed inset-y-0 left-0 z-40 hidden lg:block",
          collapsed ? "w-[64px]" : "w-[236px]"
        )}
      >
        {renderContent(false)}
      </aside>

      {mobileOpen && (
        <div className="fixed inset-0 z-50 lg:hidden">
          <div
            onClick={onCloseMobile}
            className="absolute inset-0 bg-overlay transition-opacity"
          />
          <aside className="relative h-full w-[256px]">
            {renderContent(true)}
          </aside>
        </div>
      )}

      <Dialog open={logoutOpen} onOpenChange={setLogoutOpen}>
        <DialogContent className="max-w-sm">
          <DialogHeader>
            <DialogTitle>Log out of DineSync?</DialogTitle>
            <DialogDescription>
              Any actions currently queued offline will stay saved on this device until you reconnect.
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
