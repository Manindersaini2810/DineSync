import {
  DATE_FILTERS,
  INITIAL_NOTIFICATIONS,
  INVENTORY_ITEMS,
  KPI_BY_RANGE,
  ORDERS,
  POPULAR_DISHES,
  RESTAURANTS,
  REVENUE_SERIES,
  SYSTEM_SERVICES,
  TABLES,
} from "../data/dashboardData";

// The ONLY module allowed to read mock data directly.
// Swap these async bodies with fetch('/api/...') when wiring Express + MongoDB.

const delay = (ms = 220) => new Promise((resolve) => setTimeout(resolve, ms));

export async function getRestaurants() {
  await delay(60);
  return RESTAURANTS.map((r) => ({ ...r }));
}

export async function getDateFilters() {
  return DATE_FILTERS.map((f) => ({ ...f }));
}

export async function getDashboardOverview({
  restaurantId = "urban-spoon",
  range = "today",
  simulateError = false,
} = {}) {
  await delay(260);

  if (simulateError) {
    throw new Error("Could not load dashboard metrics. Please try again.");
  }

  const restaurant = RESTAURANTS.find((r) => r.id === restaurantId) || RESTAURANTS[0];
  const m = restaurant.multiplier;
  const base = KPI_BY_RANGE[range] || KPI_BY_RANGE.today;

  const revenue = Math.round(base.revenue * m);
  const ordersCount = Math.round(base.orders * m);
  const aov = Math.round(revenue / Math.max(1, ordersCount));

  // Filter orders according to selected window (cumulative so 7d/30d include recent orders)
  const allowedRanges =
    range === "today"
      ? ["today"]
      : range === "yesterday"
        ? ["today", "yesterday"]
        : range === "7d"
          ? ["today", "yesterday", "7d"]
          : ["today", "yesterday", "7d", "30d"];

  const filteredOrders = ORDERS.filter((o) => allowedRanges.includes(o.range)).map(
    (o) => ({
      ...o,
      items: o.items.map((item) => ({ ...item })),
      reasons: [...o.reasons],
    })
  );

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
