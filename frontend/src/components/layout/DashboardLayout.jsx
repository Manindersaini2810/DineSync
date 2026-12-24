import React, { useEffect, useRef, useState } from "react";
import LocomotiveScroll from "locomotive-scroll";
import "locomotive-scroll/locomotive-scroll.css";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { Sidebar } from "./Sidebar";
import { Header } from "./Header";
import { usePrefersReducedMotion } from "@/hooks/usePrefersReducedMotion";
import { cn } from "@/lib/utils";

gsap.registerPlugin(ScrollTrigger);

export function DashboardLayout({
  restaurants,
  selectedRestaurant,
  onSelectRestaurant,
  searchQuery,
  onSearchChange,
  notifications,
  onMarkRead,
  onMarkAllRead,
  syncState,
  pendingCount,
  onToggleOffline,
  pendingFraudCount,
  criticalInventoryCount,
  layoutKey,
  onLogout,
  children,
}) {
  const [collapsed, setCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const prefersReduced = usePrefersReducedMotion();
  const scrollRef = useRef(null);
  const contentRef = useRef(null);

  // Single Locomotive Scroll v5 instance driven by GSAP's ticker
  useEffect(() => {
    if (prefersReduced) return undefined;

    gsap.ticker.lagSmoothing(0);

    const loco = new LocomotiveScroll({
      lenisOptions: {
        lerp: 0.14,
        smoothWheel: true,
        wheelMultiplier: 1,
        syncTouch: false,
      },
      autoResize: true,
      scrollCallback: () => {
        ScrollTrigger.update();
      },
      initCustomTicker: (render) => {
        gsap.ticker.add(render);
      },
      destroyCustomTicker: (render) => {
        gsap.ticker.remove(render);
      },
    });

    scrollRef.current = loco;

    return () => {
      loco.destroy();
      scrollRef.current = null;
    };
  }, [prefersReduced]);

  useEffect(() => {
    const el = contentRef.current;
    if (!el || typeof ResizeObserver === "undefined") return undefined;

    let timer = null;
    const ro = new ResizeObserver(() => {
      window.clearTimeout(timer);
      timer = window.setTimeout(() => {
        const loco = scrollRef.current;
        if (loco) {
          loco.lenisInstance?.resize?.();
          loco.resize?.();
        }
        ScrollTrigger.refresh();
      }, 60);
    });

    ro.observe(el);
    return () => {
      window.clearTimeout(timer);
      ro.disconnect();
    };
  }, []);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      const loco = scrollRef.current;
      if (loco) {
        loco.lenisInstance?.resize?.();
        loco.resize?.();
      }
      ScrollTrigger.refresh();
    }, 80);
    return () => window.clearTimeout(timer);
  }, [collapsed, layoutKey]);

  return (
    <div className="min-h-screen bg-background text-foreground">
      <Sidebar
        collapsed={collapsed}
        onToggleCollapse={() => setCollapsed((c) => !c)}
        mobileOpen={mobileOpen}
        onCloseMobile={() => setMobileOpen(false)}
        pendingFraudCount={pendingFraudCount}
        criticalInventoryCount={criticalInventoryCount}
        onConfirmLogout={onLogout}
      />

      <Header
        sidebarCollapsed={collapsed}
        restaurants={restaurants}
        selectedRestaurant={selectedRestaurant}
        onSelectRestaurant={onSelectRestaurant}
        searchQuery={searchQuery}
        onSearchChange={onSearchChange}
        notifications={notifications}
        onMarkRead={onMarkRead}
        onMarkAllRead={onMarkAllRead}
        syncState={syncState}
        pendingCount={pendingCount}
        onToggleOffline={onToggleOffline}
        onOpenMobileMenu={() => setMobileOpen(true)}
      />

      {/* Instant margin shift avoids layout reflow frames across Recharts & Three.js */}
      <main
        className={cn(
          "pt-14 min-h-screen",
          collapsed ? "lg:ml-[60px]" : "lg:ml-[228px]"
        )}
      >
        <div
          ref={contentRef}
          className="mx-auto w-full max-w-[1440px] px-4 py-5 sm:px-6 sm:py-6"
        >
          {children}
        </div>
      </main>
    </div>
  );
}

export default DashboardLayout;
