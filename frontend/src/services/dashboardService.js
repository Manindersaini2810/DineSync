import {
  CUSTOMERS,
  DATE_FILTERS,
  DEFAULT_SETTINGS,
  FRAUD_DECISION_HISTORY,
  INITIAL_NOTIFICATIONS,
  INVENTORY_ITEMS,
  INVENTORY_RESTOCK_LOG,
  KPI_BY_RANGE,
  MENU_CATEGORIES,
  MENU_ITEMS,
  ORDERS,
  POPULAR_DISHES,
  RESTAURANTS,
  REVENUE_SERIES,
  STAFF_MEMBERS,
  SYSTEM_SERVICES,
  TABLES,
} from "../data/dashboardData";

// The ONLY module allowed to read mock data directly.
// Swap these async bodies with fetch('/api/...') when wiring Express + MongoDB.

export async function getRestaurants() {
  return RESTAURANTS.map((r) => ({ ...r }));
}

export async function getDateFilters() {
  return DATE_FILTERS.map((f) => ({ ...f }));
}

/**
 * Hydrate the shared client-side DineSync store with clean cloned seed data.
 */
export async function getInitialStoreSeed({ simulateError = false } = {}) {
  if (simulateError) {
    throw new Error("Could not load DineSync workspace data. Please try again.");
  }

  return {
    restaurants: RESTAURANTS.map((r) => ({ ...r })),
    dateFilters: DATE_FILTERS.map((f) => ({ ...f })),
    kpiByRange: JSON.parse(JSON.stringify(KPI_BY_RANGE)),
    revenueSeries: JSON.parse(JSON.stringify(REVENUE_SERIES)),
    categories: MENU_CATEGORIES.map((c) => ({ ...c })),
    menuItems: MENU_ITEMS.map((item) => ({ ...item })),
    orders: ORDERS.map((o) => ({
      ...o,
      items: o.items.map((item) => ({ ...item })),
      reasons: [...(o.reasons || [])],
    })),
    tables: TABLES.map((t) => ({ ...t })),
    inventory: INVENTORY_ITEMS.map((i) => ({ ...i })),
    restockLog: INVENTORY_RESTOCK_LOG.map((entry) => ({ ...entry })),
    customers: CUSTOMERS.map((c) => ({ ...c })),
    fraudHistory: FRAUD_DECISION_HISTORY.map((f) => ({ ...f })),
    staff: STAFF_MEMBERS.map((s) => ({ ...s })),
    settings: {
      ...DEFAULT_SETTINGS,
      notifications: { ...DEFAULT_SETTINGS.notifications },
    },
    services: SYSTEM_SERVICES.map((s) => ({ ...s })),
    notifications: INITIAL_NOTIFICATIONS.map((n) => ({ ...n })),
  };
}

/**
 * Backward-compatible overview loader kept for standalone pages not yet migrated.
 */
export async function getDashboardOverview({
  restaurantId = "urban-spoon",
  range = "today",
  simulateError = false,
} = {}) {
  if (simulateError) {
    throw new Error("Could not load dashboard metrics. Please try again.");
  }

  const restaurant = RESTAURANTS.find((r) => r.id === restaurantId) || RESTAURANTS[0];
  const m = restaurant.multiplier;
  const base = KPI_BY_RANGE[range] || KPI_BY_RANGE.today;

  const revenue = Math.round(base.revenue * m);
  const ordersCount = Math.round(base.orders * m);
  const aov = Math.round(revenue / Math.max(1, ordersCount));

  const allowedRanges =
    range === "today"
      ? ["today"]
      : range === "yesterday"
        ? ["today", "yesterday"]
        : range === "7d"
          ? ["today", "yesterday", "7d"]
          : ["today", "yesterday", "7d", "30d"];

  const filteredOrders = ORDERS.filter((o) => allowedRanges.includes(o.range)).map((o) => ({
    ...o,
    items: o.items.map((item) => ({ ...item })),
    reasons: [...o.reasons],
  }));

  const revenueSeries = {
    daily: REVENUE_SERIES.daily.map((p) => ({
      ...p,
      current: Math.round(p.current * m),
      previous: Math.round(p.previous * m),
      orders: Math.round(p.orders * m),
    })),
    weekly: REVENUE_SERIES.weekly.map((p) => ({
      ...p,
      current: Math.round(p.current * m),
      previous: Math.round(p.previous * m),
      orders: Math.round(p.orders * m),
    })),
    monthly: REVENUE_SERIES.monthly.map((p) => ({
      ...p,
      current: Math.round(p.current * m),
      previous: Math.round(p.previous * m),
      orders: Math.round(p.orders * m),
    })),
  };

  return {
    restaurant,
    range,
    kpi: {
      revenue,
      revenueCompare: base.revenueCompare,
      orders: ordersCount,
      ordersCompare: base.ordersCompare,
      activeTables: base.activeTables,
      totalTables: base.totalTables,
      tablesCompare: base.tablesCompare,
      aov,
      aovCompare: base.aovCompare,
      sparkline: base.sparkline.map((pt) => ({
        ...pt,
        value: Math.round(pt.value * m),
      })),
    },
    distribution: base.distribution.map((d) => ({
      ...d,
      count: Math.round(d.count * m),
    })),
    fraudSummary: { ...base.fraud },
    revenueSeries,
    orders: filteredOrders,
    dishes: POPULAR_DISHES.map((d) => ({
      ...d,
      orders: Math.round(d.orders * m),
    })),
    tables: TABLES.map((t) => ({ ...t })),
    inventory: INVENTORY_ITEMS.map((i) => ({ ...i })),
    services: SYSTEM_SERVICES.map((s) => ({ ...s })),
    notifications: INITIAL_NOTIFICATIONS.map((n) => ({ ...n })),
  };
}
