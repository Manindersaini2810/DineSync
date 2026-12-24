// Single source of truth for all DineSync INR billing & money calculations.
// Keep formatting in src/utils/formatters.js (formatINR / formatCompactINR).

export function roundCurrency(value) {
  const num = Number(value);
  if (!Number.isFinite(num)) return 0;
  return Math.round(num);
}

/**
 * Sum line items ({ price, qty }).
 */
export function calculateSubtotal(items = []) {
  return roundCurrency(
    items.reduce((sum, item) => {
      const price = Math.max(0, Number(item?.price) || 0);
      const qty = Math.max(0, Number(item?.qty) || 0);
      return sum + price * qty;
    }, 0)
  );
}

/**
 * Compute discount amount from either a percentage ("percent") or flat INR amount ("flat").
 * Never exceeds subtotal or drops below 0.
 */
export function calculateDiscount(subtotal = 0, discount = { type: "flat", value: 0 }) {
  const safeSubtotal = Math.max(0, Number(subtotal) || 0);
  const rawValue = Math.max(0, Number(discount?.value) || 0);
  if (rawValue === 0 || safeSubtotal === 0) return 0;

  if (discount?.type === "percent") {
    const pct = Math.min(100, rawValue);
    return roundCurrency((safeSubtotal * pct) / 100);
  }

  return roundCurrency(Math.min(safeSubtotal, rawValue));
}

/**
 * Compute GST/tax amount on taxable subtotal using the configured tax rate percentage.
 */
export function calculateTax(taxableAmount = 0, taxRatePercent = 5) {
  const safeAmount = Math.max(0, Number(taxableAmount) || 0);
  const safeRate = Math.max(0, Math.min(50, Number(taxRatePercent) || 0));
  return roundCurrency((safeAmount * safeRate) / 100);
}

/**
 * Compute complete order totals in INR from items, optional discount, and tax rate (%).
 */
export function calculateOrderTotal({
  items = [],
  discount = { type: "flat", value: 0 },
  taxRate = 5,
} = {}) {
  const subtotal = calculateSubtotal(items);
  const discountAmount = calculateDiscount(subtotal, discount);
  const taxableAmount = Math.max(0, subtotal - discountAmount);
  const tax = calculateTax(taxableAmount, taxRate);
  const total = roundCurrency(taxableAmount + tax);

  return {
    subtotal,
    discountAmount,
    taxableAmount,
    taxRate: Number(taxRate) || 0,
    gst: tax,
    total,
  };
}

/**
 * Normalize a phone string for cross-page customer matching.
 */
export function normalizePhone(phone = "") {
  return String(phone).replace(/\D/g, "").slice(-10);
}

/**
 * Mask a phone number for privacy in directory tables (e.g. "•••• 1420").
 */
export function maskPhone(phone = "") {
  const digits = String(phone).replace(/\D/g, "");
  if (digits.length < 4) return "••••";
  return `•••• ${digits.slice(-4)}`;
}

/**
 * Aggregate spend & visit count for a single customer from live orders.
 */
export function computeCustomerMetrics(phone, orders = []) {
  const key = normalizePhone(phone);
  const matched = orders.filter((o) => normalizePhone(o.phone) === key);
  const valid = matched.filter((o) => o.orderStatus !== "Rejected");
  const totalSpend = roundCurrency(valid.reduce((sum, o) => sum + (Number(o.amount) || 0), 0));

  return {
    orderCount: matched.length,
    completedCount: valid.length,
    totalSpend,
    orders: matched,
  };
}

/**
 * RFC-4180 safe CSV cell escaping for exports.
 */
export function escapeCsvCell(value) {
  const str = String(value ?? "");
  if (/[",\n\r]/.test(str)) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}
