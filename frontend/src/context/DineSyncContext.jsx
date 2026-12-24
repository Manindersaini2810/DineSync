import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import { getInitialStoreSeed } from "@/services/dashboardService";
import { useSyncQueue } from "@/hooks/useSyncQueue";
import { calculateOrderTotal, normalizePhone } from "@/utils/billing";
import { makeIdempotencyKey } from "@/utils/formatters";

const STORE_STORAGE_KEY = "dinesync_store_v1";
const DineSyncContext = createContext(null);

function readPersistedStore() {
  try {
    const raw = window.localStorage.getItem(STORE_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (!parsed || !Array.isArray(parsed.orders) || !Array.isArray(parsed.tables)) {
      return null;
    }
    return parsed;
  } catch {
    return null;
  }
}

function writePersistedStore(data) {
  try {
    window.localStorage.setItem(STORE_STORAGE_KEY, JSON.stringify(data));
  } catch {
    // Ignore storage quota errors in restricted browsers
  }
}

function deriveInventoryStatus(qty, reorderLevel) {
  const q = Number(qty) || 0;
  const r = Number(reorderLevel) || 0;
  if (q <= r * 0.4) return "Critical";
  if (q <= r) return "Low";
  return "OK";
}

function formatShortTime(date = new Date()) {
  return new Intl.DateTimeFormat("en-IN", {
    hour: "numeric",
    minute: "2-digit",
  }).format(date);
}

function nextOrderId(orders = []) {
  const maxNum = orders.reduce((max, o) => {
    const m = String(o.id || "").match(/(\d+)$/);
    return m ? Math.max(max, Number(m[1])) : max;
  }, 1042);
  return `DS-${maxNum + 1}`;
}

export function DineSyncProvider({ children }) {
  const [store, setStore] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const [selectedRestaurantId, setSelectedRestaurantId] = useState("urban-spoon");
  const [activeRange, setActiveRange] = useState("today");
  const [globalSearch, setGlobalSearch] = useState("");
  const [highlightId, setHighlightId] = useState(null);

  const [toast, setToast] = useState(null);
  const toastTimerRef = useRef(null);

  const notify = useCallback((message) => {
    setToast(message);
    window.clearTimeout(toastTimerRef.current);
    toastTimerRef.current = window.setTimeout(() => setToast(null), 3200);
  }, []);

  useEffect(() => () => window.clearTimeout(toastTimerRef.current), []);

  const hydrate = useCallback(async ({ forceSeed = false, simulateError = false } = {}) => {
    setLoading(true);
    setError(null);
    try {
      if (!forceSeed) {
        const cached = readPersistedStore();
        if (cached) {
          setStore(cached);
          setLoading(false);
          return;
        }
      }
      const seed = await getInitialStoreSeed({ simulateError });
      setStore(seed);
      writePersistedStore(seed);
    } catch (err) {
      setError(err?.message || "Failed to load DineSync data.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    hydrate();
  }, [hydrate]);

  // Persist every store mutation to localStorage
  useEffect(() => {
    if (store) writePersistedStore(store);
  }, [store]);

  // Idempotent action reducer invoked by useSyncQueue (immediately online or once on reconnect)
  const applySyncAction = useCallback((action) => {
    setStore((prev) => {
      if (!prev) return prev;

      if (action.type === "APPROVE_ORDER" || action.type === "REJECT_ORDER") {
        const isApprove = action.type === "APPROVE_ORDER";
        const target = prev.orders.find((o) => o.id === action.orderId);
        if (!target || target.fraudStatus !== "Pending review") return prev;

        const nextOrders = prev.orders.map((o) =>
          o.id === action.orderId
            ? {
                ...o,
                fraudStatus: isApprove ? "Verified" : "Rejected",
                orderStatus: isApprove ? "Preparing" : "Rejected",
                paymentStatus: isApprove ? o.paymentStatus : "Refunded",
              }
            : o
        );

        const decisionEntry = {
          id: `fd-${action.idempotencyKey}`,
          orderId: action.orderId,
          decision: isApprove ? "Approved" : "Rejected",
          riskScore: target.riskScore,
          note:
            action.note?.trim() ||
            (isApprove ? "Verified manually during shift review." : "Rejected during shift review."),
          reviewer: "Admin Owner",
          decidedAt: new Date().toISOString(),
        };

        const alert = {
          id: `n-${action.idempotencyKey}`,
          title: isApprove
            ? `${action.orderId} approved`
            : `${action.orderId} rejected`,
          body: isApprove
            ? "Released to kitchen display."
            : "Cancelled and queued for refund.",
          time: "now",
          severity: isApprove ? "info" : "warning",
          read: false,
        };

        return {
          ...prev,
          orders: nextOrders,
          fraudHistory: [decisionEntry, ...(prev.fraudHistory || [])],
          notifications: [alert, ...(prev.notifications || [])],
        };
      }

      if (action.type === "UPDATE_STATUS") {
        const target = prev.orders.find((o) => o.id === action.orderId);
        if (!target) return prev;

        const nextOrders = prev.orders.map((o) =>
          o.id === action.orderId ? { ...o, orderStatus: action.status } : o
        );

        const nextTables =
          action.status === "Served" && target.channel === "Dine-in"
            ? prev.tables.map((t) =>
                t.number === target.table
                  ? { ...t, status: "Available", guests: 0, bill: 0 }
                  : t
              )
            : prev.tables;

        return { ...prev, orders: nextOrders, tables: nextTables };
      }

      if (action.type === "CREATE_ORDER") {
        const newOrder = action.order;
        if (prev.orders.some((o) => o.id === newOrder.id)) return prev;

        const nextOrders = [newOrder, ...prev.orders];

        const nextTables =
          newOrder.channel === "Dine-in"
            ? prev.tables.map((t) =>
                t.number === newOrder.table
                  ? {
                      ...t,
                      status: "Occupied",
                      guests: Math.max(t.guests || 0, Math.min(t.seats, newOrder.guests || 2)),
                      bill: (t.bill || 0) + newOrder.amount,
                    }
                  : t
              )
            : prev.tables;

        const phoneKey = normalizePhone(newOrder.phone);
        const existingCustomer =
          phoneKey && (prev.customers || []).find((c) => normalizePhone(c.phone) === phoneKey);
        const nextCustomers = existingCustomer
          ? prev.customers.map((c) =>
              c.id === existingCustomer.id
                ? { ...c, name: newOrder.customer || c.name, lastVisit: `Today, ${newOrder.time}` }
                : c
            )
          : newOrder.customer
            ? [
                {
                  id: `c-${Date.now()}`,
                  name: newOrder.customer,
                  phone: newOrder.phone || "+91 00000 00000",
                  email: "",
                  lastVisit: `Today, ${newOrder.time}`,
                  loyaltyTier: "Standard",
                },
                ...(prev.customers || []),
              ]
            : prev.customers || [];

        const alert = {
          id: `n-${action.idempotencyKey}`,
          title: `New order ${newOrder.id}`,
          body: `${newOrder.table} · ${newOrder.items.length} item${newOrder.items.length === 1 ? "" : "s"} · ₹${newOrder.amount}`,
          time: "now",
          severity: "info",
          read: false,
        };

        return {
          ...prev,
          orders: nextOrders,
          tables: nextTables,
          customers: nextCustomers,
          notifications: [alert, ...(prev.notifications || [])],
        };
      }

      return prev;
    });

    if (action.type === "REJECT_ORDER") {
      setHighlightId(action.orderId);
    }
  }, []);

  const sync = useSyncQueue(applySyncAction, notify);

  // ---- Order & Fraud Actions ----
  const approveOrder = useCallback(
    (orderId, note = "") => {
      const res = sync.dispatchAction({ type: "APPROVE_ORDER", orderId, note });
      if (!res.queued) notify(`${orderId} approved to kitchen.`);
      return res;
    },
    [sync, notify]
  );

  const rejectOrder = useCallback(
    (orderId, note = "") => {
      const res = sync.dispatchAction({ type: "REJECT_ORDER", orderId, note });
      if (!res.queued) notify(`${orderId} rejected.`);
      return res;
    },
    [sync, notify]
  );

  const updateOrderStatus = useCallback(
    (orderId, status) => {
      const res = sync.dispatchAction({ type: "UPDATE_STATUS", orderId, status });
      if (!res.queued) notify(`${orderId} marked ${status.toLowerCase()}.`);
      return res;
    },
    [sync, notify]
  );

  const createOrder = useCallback(
    ({
      items = [],
      table = "Takeaway",
      channel = "Takeaway",
      customer = "Walk-in guest",
      phone = "",
      guests = 2,
      discount = { type: "flat", value: 0 },
      paymentMethod = "UPI",
      paymentStatus = "Paid",
      orderStatus = "New",
    }) => {
      if (!store || items.length === 0) return null;
      const totals = calculateOrderTotal({
        items,
        discount,
        taxRate: store.settings?.taxRate ?? 5,
      });
      const id = nextOrderId(store.orders);
      const now = new Date();
      const idempotencyKey = makeIdempotencyKey("pos");
      const order = {
        id,
        customer: customer.trim() || "Walk-in guest",
        phone: phone.trim() || "+91 90000 00000",
        table: channel === "Dine-in" ? table : channel,
        channel,
        guests: Number(guests) || 2,
        items: items.map((i) => ({ id: i.id, name: i.name, qty: i.qty, price: i.price })),
        subtotal: totals.subtotal,
        discount: totals.discountAmount,
        gst: totals.gst,
        amount: totals.total,
        time: formatShortTime(now),
        createdAt: now.toISOString(),
        range: "today",
        paymentStatus,
        paymentMethod,
        orderStatus,
        riskScore: 6,
        fraudStatus: "Verified",
        reasons: [],
        idempotencyKey,
        isBaseline: false,
      };

      const res = sync.dispatchAction({
        type: "CREATE_ORDER",
        orderId: id,
        order,
        idempotencyKey,
      });
      if (!res.queued) notify(`Order ${id} sent to kitchen.`);
      return { order, queued: res.queued };
    },
    [store, sync, notify]
  );

  // ---- Menu Actions ----
  const addCategory = useCallback(
    (name) => {
      const trimmed = String(name || "").trim();
      if (!trimmed) return null;
      const id = trimmed.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/(^-|-$)/g, "");
      setStore((prev) => {
        if (!prev || prev.categories.some((c) => c.id === id)) return prev;
        return { ...prev, categories: [...prev.categories, { id, name: trimmed }] };
      });
      notify(`Category "${trimmed}" added.`);
      return id;
    },
    [notify]
  );

  const deleteCategory = useCallback(
    (categoryId) => {
      setStore((prev) =>
        prev
          ? {
              ...prev,
              categories: prev.categories.filter((c) => c.id !== categoryId),
            }
          : prev
      );
      notify("Category removed.");
    },
    [notify]
  );

  const addMenuItem = useCallback(
    (item) => {
      const id = `d-${Date.now()}`;
      setStore((prev) =>
        prev
          ? {
              ...prev,
              menuItems: [
                {
                  ...item,
                  id,
                  price: Math.max(0, Number(item.price) || 0),
                  baseOrders: 0,
                  available: item.available ?? true,
                },
                ...prev.menuItems,
              ],
            }
          : prev
      );
      notify(`${item.name} added to menu.`);
      return id;
    },
    [notify]
  );

  const updateMenuItem = useCallback(
    (id, patch) => {
      setStore((prev) =>
        prev
          ? {
              ...prev,
              menuItems: prev.menuItems.map((m) =>
                m.id === id ? { ...m, ...patch } : m
              ),
            }
          : prev
      );
      notify("Dish updated.");
    },
    [notify]
  );

  const deleteMenuItem = useCallback(
    (id) => {
      setStore((prev) =>
        prev
          ? { ...prev, menuItems: prev.menuItems.filter((m) => m.id !== id) }
          : prev
      );
      notify("Dish deleted from menu.");
    },
    [notify]
  );

  const toggleMenuItemAvailability = useCallback((id) => {
    setStore((prev) =>
      prev
        ? {
            ...prev,
            menuItems: prev.menuItems.map((m) =>
              m.id === id ? { ...m, available: !m.available } : m
            ),
          }
        : prev
    );
  }, []);

  // ---- Table Actions ----
  const addTable = useCallback(
    (table) => {
      const number = String(table.number || "").trim().toUpperCase();
      setStore((prev) => {
        if (!prev || prev.tables.some((t) => t.number === number)) return prev;
        const count = prev.tables.length;
        const col = count % 5;
        const row = Math.floor(count / 5);
        return {
          ...prev,
          tables: [
            ...prev.tables,
            {
              id: number,
              number,
              zone: table.zone || "Main",
              seats: Math.max(1, Number(table.seats) || 4),
              guests: 0,
              status: table.status || "Available",
              bill: 0,
              x: -3.2 + col * 2.1,
              z: -2.2 + row * 1.8,
            },
          ],
        };
      });
      notify(`Table ${number} added.`);
    },
    [notify]
  );

  const updateTable = useCallback(
    (id, patch) => {
      setStore((prev) =>
        prev
          ? {
              ...prev,
              tables: prev.tables.map((t) => (t.id === id ? { ...t, ...patch } : t)),
            }
          : prev
      );
      notify("Table updated.");
    },
    [notify]
  );

  const deleteTable = useCallback(
    (id) => {
      setStore((prev) =>
        prev ? { ...prev, tables: prev.tables.filter((t) => t.id !== id) } : prev
      );
      notify("Table removed.");
    },
    [notify]
  );

  const setTableStatus = useCallback((id, status) => {
    setStore((prev) =>
      prev
        ? {
            ...prev,
            tables: prev.tables.map((t) =>
              t.id === id
                ? {
                    ...t,
                    status,
                    guests: status === "Available" ? 0 : t.guests || (status === "Occupied" ? 2 : 0),
                    bill: status === "Available" ? 0 : t.bill,
                  }
                : t
            ),
          }
        : prev
    );
  }, []);

  // ---- Inventory Actions ----
  const addInventoryItem = useCallback(
    (item) => {
      const qty = Math.max(0, Number(item.qty) || 0);
      const reorderLevel = Math.max(0, Number(item.reorderLevel) || 1);
      const max = Math.max(qty, Number(item.max) || reorderLevel * 3);
      const entry = {
        id: `inv-${Date.now()}`,
        name: item.name.trim(),
        qty,
        reorderLevel,
        max,
        unit: item.unit || "kg",
        vendor: item.vendor || "Local supplier",
        unitCost: Math.max(0, Number(item.unitCost) || 0),
        lastRestockedAt: "Just now",
        status: deriveInventoryStatus(qty, reorderLevel),
      };
      setStore((prev) => (prev ? { ...prev, inventory: [entry, ...prev.inventory] } : prev));
      notify(`${entry.name} added to inventory.`);
    },
    [notify]
  );

  const updateInventoryItem = useCallback(
    (id, patch) => {
      setStore((prev) =>
        prev
          ? {
              ...prev,
              inventory: prev.inventory.map((item) => {
                if (item.id !== id) return item;
                const merged = { ...item, ...patch };
                return {
                  ...merged,
                  status: deriveInventoryStatus(merged.qty, merged.reorderLevel),
                };
              }),
            }
          : prev
      );
      notify("Inventory item updated.");
    },
    [notify]
  );

  const restockInventoryItem = useCallback(
    (id, qtyAdded) => {
      const delta = Math.max(0, Number(qtyAdded) || 0);
      if (delta <= 0) return;
      setStore((prev) => {
        if (!prev) return prev;
        const target = prev.inventory.find((i) => i.id === id);
        if (!target) return prev;
        const nextQty = Number((target.qty + delta).toFixed(2));
        const nextInventory = prev.inventory.map((item) =>
          item.id === id
            ? {
                ...item,
                qty: nextQty,
                max: Math.max(item.max, nextQty),
                lastRestockedAt: "Just now",
                reordered: false,
                status: deriveInventoryStatus(nextQty, item.reorderLevel),
              }
            : item
        );
        const logEntry = {
          id: `rst-${Date.now()}`,
          itemId: id,
          itemName: target.name,
          qtyAdded: delta,
          unit: target.unit,
          vendor: target.vendor || "Local supplier",
          createdAt: new Date().toISOString(),
        };
        return {
          ...prev,
          inventory: nextInventory,
          restockLog: [logEntry, ...(prev.restockLog || [])],
        };
      });
      notify("Stock replenished.");
    },
    [notify]
  );

  const reorderInventoryItem = useCallback(
    (item) => {
      setStore((prev) =>
        prev
          ? {
              ...prev,
              inventory: prev.inventory.map((entry) =>
                entry.id === item.id ? { ...entry, reordered: true } : entry
              ),
              notifications: [
                {
                  id: `n-reorder-${item.id}-${Date.now()}`,
                  title: `Reorder sent for ${item.name}`,
                  body: `Current stock ${item.qty} ${item.unit} (reorder level ${item.reorderLevel} ${item.unit}).`,
                  time: "now",
                  severity: "info",
                  read: false,
                },
                ...prev.notifications,
              ],
            }
          : prev
      );
      notify(`Reorder request placed for ${item.name}.`);
    },
    [notify]
  );

  const deleteInventoryItem = useCallback(
    (id) => {
      setStore((prev) =>
        prev
          ? { ...prev, inventory: prev.inventory.filter((i) => i.id !== id) }
          : prev
      );
      notify("Inventory item removed.");
    },
    [notify]
  );

  // ---- Staff & Settings Actions ----
  const updateSettings = useCallback(
    (patch) => {
      setStore((prev) =>
        prev
          ? {
              ...prev,
              settings: {
                ...prev.settings,
                ...patch,
                notifications: patch.notifications
                  ? { ...prev.settings.notifications, ...patch.notifications }
                  : prev.settings.notifications,
              },
            }
          : prev
      );
      notify("Settings saved.");
    },
    [notify]
  );

  const addStaffMember = useCallback(
    (member) => {
      setStore((prev) =>
        prev
          ? {
              ...prev,
              staff: [
                ...prev.staff,
                { id: `st-${Date.now()}`, active: true, ...member },
              ],
            }
          : prev
      );
      notify(`${member.name} added to team.`);
    },
    [notify]
  );

  const updateStaffMember = useCallback(
    (id, patch) => {
      setStore((prev) =>
        prev
          ? {
              ...prev,
              staff: prev.staff.map((s) => (s.id === id ? { ...s, ...patch } : s)),
            }
          : prev
      );
      notify("Staff profile updated.");
    },
    [notify]
  );

  const deleteStaffMember = useCallback(
    (id) => {
      setStore((prev) =>
        prev ? { ...prev, staff: prev.staff.filter((s) => s.id !== id) } : prev
      );
      notify("Staff member removed.");
    },
    [notify]
  );

  // ---- Notifications ----
  const markNotificationRead = useCallback((id) => {
    setStore((prev) =>
      prev
        ? {
            ...prev,
            notifications: prev.notifications.map((n) =>
              n.id === id ? { ...n, read: true } : n
            ),
          }
        : prev
    );
  }, []);

  const markAllNotificationsRead = useCallback(() => {
    setStore((prev) =>
      prev
        ? {
            ...prev,
            notifications: prev.notifications.map((n) => ({ ...n, read: true })),
          }
        : prev
    );
  }, []);

  const resetDemoData = useCallback(async () => {
    try {
      window.localStorage.removeItem(STORE_STORAGE_KEY);
      window.localStorage.removeItem("dinesync_sync_queue_v1");
      window.localStorage.removeItem("dinesync_applied_keys_v1");
    } catch {
      // Ignore storage errors
    }
    await hydrate({ forceSeed: true });
    notify("Demo data reset to defaults.");
  }, [hydrate, notify]);

  const restaurants = store?.restaurants || [];
  const dateFilters = store?.dateFilters || [];
  const selectedRestaurant =
    restaurants.find((r) => r.id === selectedRestaurantId) || restaurants[0] || null;

  const setSelectedRestaurant = useCallback((rest) => {
    if (rest?.id) setSelectedRestaurantId(rest.id);
  }, []);

  // Derived cross-page counts for Sidebar badges & Overview live sync
  const pendingFraudCount = useMemo(
    () => (store?.orders || []).filter((o) => o.fraudStatus === "Pending review").length,
    [store]
  );
  const criticalInventoryCount = useMemo(
    () => (store?.inventory || []).filter((i) => i.status === "Critical").length,
    [store]
  );

  // Derived Overview payload keeping exact baseline demo figures + live deltas from new orders
  const derivedOverview = useMemo(() => {
    if (!store || !selectedRestaurant) return null;

    const m = selectedRestaurant.multiplier;
    const base = store.kpiByRange?.[activeRange] || store.kpiByRange?.today;
    const allowedRanges =
      activeRange === "today"
        ? ["today"]
        : activeRange === "yesterday"
          ? ["today", "yesterday"]
          : activeRange === "7d"
            ? ["today", "yesterday", "7d"]
            : ["today", "yesterday", "7d", "30d"];

    const filteredOrders = store.orders.filter((o) => allowedRanges.includes(o.range));
    const addedOrders = store.orders.filter((o) => !o.isBaseline && o.orderStatus !== "Rejected");
    const addedRevenue = addedOrders.reduce((s, o) => s + (o.amount || 0), 0);

    const occupiedCount = store.tables.filter((t) => t.status === "Occupied").length;
    const totalTablesCount = store.tables.length;

    const revenue = Math.round(base.revenue * m) + addedRevenue;
    const ordersCount = Math.round(base.orders * m) + addedOrders.length;
    const aov = Math.round(revenue / Math.max(1, ordersCount));

    // Update channel distribution with newly placed orders
    const addedByChannel = { "Dine-in": 0, Takeaway: 0, Online: 0 };
    addedOrders.forEach((o) => {
      if (addedByChannel[o.channel] !== undefined) addedByChannel[o.channel] += 1;
    });
    const rawDist = base.distribution.map((d) => ({
      ...d,
      count: Math.round(d.count * m) + (addedByChannel[d.name] || 0),
    }));
    const distSum = rawDist.reduce((s, d) => s + d.count, 0) || 1;
    const distribution = rawDist.map((d) => ({
      ...d,
      value: addedOrders.length === 0 ? d.value : Math.round((d.count / distSum) * 100),
    }));

    // Update popular dishes counts with newly placed orders
    const addedDishCounts = {};
    addedOrders.forEach((o) => {
      o.items.forEach((it) => {
        if (it.id) addedDishCounts[it.id] = (addedDishCounts[it.id] || 0) + (it.qty || 1);
      });
    });
    const dishes = [...store.menuItems]
      .map((item) => ({
        id: item.id,
        name: item.name,
        price: item.price,
        available: item.available,
        image: item.image || "/images/butter-chicken.jpg",
        orders: Math.round((item.baseOrders || 0) * m) + (addedDishCounts[item.id] || 0),
      }))
      .sort((a, b) => b.orders - a.orders)
      .slice(0, 5);

    const baselinePending = base.fraud.pending;
    const fraudSummary = {
      ...base.fraud,
      pending: pendingFraudCount,
      verified:
        base.fraud.verified +
        store.orders.filter((o) => o.isBaseline && o.fraudStatus === "Verified" && o.reasons?.length > 0).length,
      suspicious: Math.max(0, base.fraud.suspicious - Math.max(0, baselinePending - pendingFraudCount)),
    };

    const revenueSeries = {
      daily: store.revenueSeries.daily.map((p, idx, arr) => ({
        ...p,
        current: Math.round(p.current * m) + (idx === arr.length - 1 ? addedRevenue : 0),
        previous: Math.round(p.previous * m),
        orders: Math.round(p.orders * m) + (idx === arr.length - 1 ? addedOrders.length : 0),
      })),
      weekly: store.revenueSeries.weekly.map((p, idx, arr) => ({
        ...p,
        current: Math.round(p.current * m) + (idx === arr.length - 1 ? addedRevenue : 0),
        previous: Math.round(p.previous * m),
        orders: Math.round(p.orders * m) + (idx === arr.length - 1 ? addedOrders.length : 0),
      })),
      monthly: store.revenueSeries.monthly.map((p, idx, arr) => ({
        ...p,
        current: Math.round(p.current * m) + (idx === arr.length - 1 ? addedRevenue : 0),
        previous: Math.round(p.previous * m),
        orders: Math.round(p.orders * m) + (idx === arr.length - 1 ? addedOrders.length : 0),
      })),
    };

    return {
      restaurant: selectedRestaurant,
      range: activeRange,
      kpi: {
        revenue,
        revenueCompare: base.revenueCompare,
        orders: ordersCount,
        ordersCompare: base.ordersCompare,
        activeTables: occupiedCount,
        totalTables: totalTablesCount,
        tablesCompare: base.tablesCompare,
        aov,
        aovCompare: base.aovCompare,
        sparkline: base.sparkline.map((pt, idx, arr) => ({
          ...pt,
          value: Math.round(pt.value * m) + (idx === arr.length - 1 ? addedRevenue : 0),
        })),
      },
      distribution,
      fraudSummary,
      revenueSeries,
      orders: filteredOrders,
      dishes,
      tables: store.tables,
      inventory: store.inventory,
      services: store.services,
      notifications: store.notifications,
    };
  }, [store, selectedRestaurant, activeRange, pendingFraudCount]);

  const value = {
    store,
    loading,
    error,
    retryLoad: () => hydrate({ forceSeed: false }),
    restaurants,
    dateFilters,
    selectedRestaurant,
    setSelectedRestaurant,
    activeRange,
    setActiveRange,
    globalSearch,
    setGlobalSearch,
    highlightId,
    pendingFraudCount,
    criticalInventoryCount,
    derivedOverview,
    sync,
    toast,
    notify,
    // Actions
    createOrder,
    updateOrderStatus,
    approveOrder,
    rejectOrder,
    addCategory,
    deleteCategory,
    addMenuItem,
    updateMenuItem,
    deleteMenuItem,
    toggleMenuItemAvailability,
    addTable,
    updateTable,
    deleteTable,
    setTableStatus,
    addInventoryItem,
    updateInventoryItem,
    restockInventoryItem,
    reorderInventoryItem,
    deleteInventoryItem,
    updateSettings,
    addStaffMember,
    updateStaffMember,
    deleteStaffMember,
    markNotificationRead,
    markAllNotificationsRead,
    resetDemoData,
  };

  return (
    <DineSyncContext.Provider value={value}>
      {children}
      {toast && (
        <div
          role="status"
          aria-live="polite"
          className="fixed bottom-4 right-4 z-[60] rounded-md border border-lime/45 bg-raised px-4 py-2.5 text-xs font-medium text-foreground shadow-popover"
        >
          {toast}
        </div>
      )}
    </DineSyncContext.Provider>
  );
}

export function useDineSync() {
  const ctx = useContext(DineSyncContext);
  if (!ctx) {
    throw new Error("useDineSync must be used inside DineSyncProvider");
  }
  return ctx;
}
