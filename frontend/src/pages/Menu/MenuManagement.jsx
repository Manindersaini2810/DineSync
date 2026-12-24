import React, { Suspense, lazy, useMemo, useRef, useState } from "react";
import {
  FolderPlus,
  ImagePlus,
  Pencil,
  Plus,
  Search,
  Sparkles,
  Trash2,
  X,
} from "lucide-react";
import { DashboardLayout } from "@/components/layout/DashboardLayout";
import { PopText } from "@/components/ui/curtain-heading";
import { Button } from "@/components/ui/button";
import { Card, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Skeleton } from "@/components/ui/skeleton";
import { EmptyState } from "@/components/common/EmptyState";
import { ErrorState } from "@/components/common/ErrorState";
import { useDineSync } from "@/context/DineSyncContext";
import { formatINR } from "@/utils/formatters";
import { cn } from "@/lib/utils";

const HoloCardView = lazy(() => import("@/components/ui/holo-card-view"));

const ALLOWED_IMAGE_TYPES = ["image/png", "image/jpeg", "image/webp"];
const MAX_IMAGE_BYTES = 2 * 1024 * 1024; // 2 MB

const ROMAN_MAP = [
  "I", "II", "III", "IV", "V", "VI", "VII", "VIII", "IX", "X", "XI", "XII",
  "XIII", "XIV", "XV", "XVI", "XVII", "XVIII", "XIX", "XX",
];

function toRoman(num) {
  return ROMAN_MAP[num - 1] || String(num);
}

/** Crisp geometric sigil mark matching the Totality card artwork (uses currentColor). */
function SigilEmblem({ className = "" }) {
  const ticks = Array.from({ length: 36 }, (_, i) => (i * 360) / 36);
  const star12 = Array.from({ length: 12 }, (_, i) => {
    const a = (-Math.PI / 2) + (i * 5 * Math.PI * 2) / 12;
    return `${(100 + Math.cos(a) * 82).toFixed(1)},${(100 + Math.sin(a) * 82).toFixed(1)}`;
  }).join(" ");
  const petals = Array.from({ length: 12 }, (_, i) => {
    const a = (i * Math.PI * 2) / 12;
    return {
      cx: (100 + Math.cos(a) * 38).toFixed(1),
      cy: (100 + Math.sin(a) * 38).toFixed(1),
    };
  });

  return (
    <svg
      viewBox="0 0 200 200"
      aria-hidden="true"
      className={cn("h-44 w-44 max-w-full", className)}
      fill="none"
      stroke="currentColor"
    >
      <circle cx="100" cy="100" r="88" strokeWidth="1.2" />
      <circle cx="100" cy="100" r="82" strokeWidth="0.7" />
      <circle cx="100" cy="100" r="52" strokeWidth="0.7" />
      <circle cx="100" cy="100" r="24" strokeWidth="1" />
      {ticks.map((deg, idx) => (
        <line
          key={deg}
          x1="100"
          y1={idx % 3 === 0 ? "5" : "8"}
          x2="100"
          y2="12"
          strokeWidth={idx % 3 === 0 ? "1.1" : "0.7"}
          transform={`rotate(${deg} 100 100)`}
        />
      ))}
      <polygon points={star12} strokeWidth="0.7" />
      <polygon
        points="100,48 145,74 145,126 100,152 55,126 55,74"
        strokeWidth="0.9"
      />
      <polygon points="100,76 121,112 79,112" strokeWidth="0.7" />
      <polygon points="100,124 121,88 79,88" strokeWidth="0.7" />
      {petals.map((pt) => (
        <circle
          key={`${pt.cx}-${pt.cy}`}
          cx={pt.cx}
          cy={pt.cy}
          r="15"
          strokeWidth="0.55"
        />
      ))}
      <circle cx="100" cy="100" r="5" fill="currentColor" stroke="none" />
    </svg>
  );
}

const EMPTY_FORM = {
  id: null,
  name: "",
  categoryId: "mains",
  price: "",
  description: "",
  veg: true,
  available: true,
  image: "",
};

function MenuSkeleton() {
  return (
    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3" aria-busy="true">
      <Skeleton className="h-40 w-full" />
      <Skeleton className="h-40 w-full" />
      <Skeleton className="h-40 w-full" />
      <Skeleton className="h-40 w-full" />
      <Skeleton className="h-40 w-full" />
      <Skeleton className="h-40 w-full" />
    </div>
  );
}

export function MenuManagement() {
  const {
    store,
    loading,
    error,
    retryLoad,
    restaurants,
    selectedRestaurant,
    setSelectedRestaurant,
    globalSearch,
    setGlobalSearch,
    pendingFraudCount,
    criticalInventoryCount,
    sync,
    notify,
    addCategory,
    deleteCategory,
    addMenuItem,
    updateMenuItem,
    deleteMenuItem,
    toggleMenuItemAvailability,
    markNotificationRead,
    markAllNotificationsRead,
  } = useDineSync();

  const [activeCategory, setActiveCategory] = useState("all");
  const [localSearch, setLocalSearch] = useState("");

  const [dishModalOpen, setDishModalOpen] = useState(false);
  const [form, setForm] = useState(EMPTY_FORM);
  const [formErrors, setFormErrors] = useState({});
  const fileInputRef = useRef(null);

  const [catModalOpen, setCatModalOpen] = useState(false);
  const [newCatName, setNewCatName] = useState("");
  const [catError, setCatError] = useState("");

  const [deleteTarget, setDeleteTarget] = useState(null); // { type: "dish" | "category", item }
  const [holoDish, setHoloDish] = useState(null);

  const categories = store?.categories || [];
  const menuItems = store?.menuItems || [];

  const filteredItems = useMemo(() => {
    const q = (localSearch || globalSearch).trim().toLowerCase();
    return menuItems.filter((item) => {
      if (activeCategory !== "all" && item.categoryId !== activeCategory) return false;
      if (!q) return true;
      return (
        item.name.toLowerCase().includes(q) ||
        (item.description || "").toLowerCase().includes(q)
      );
    });
  }, [menuItems, activeCategory, localSearch, globalSearch]);

  const categoryName = (id) =>
    categories.find((c) => c.id === id)?.name || "Uncategorized";

  const openAddDish = () => {
    setForm({
      ...EMPTY_FORM,
      categoryId: activeCategory !== "all" ? activeCategory : categories[0]?.id || "mains",
    });
    setFormErrors({});
    setDishModalOpen(true);
  };

  const openEditDish = (item) => {
    setForm({
      id: item.id,
      name: item.name,
      categoryId: item.categoryId,
      price: String(item.price),
      description: item.description || "",
      veg: Boolean(item.veg),
      available: Boolean(item.available),
      image: item.image || "",
    });
    setFormErrors({});
    setDishModalOpen(true);
  };

  const handleImagePick = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (!ALLOWED_IMAGE_TYPES.includes(file.type)) {
      setFormErrors((prev) => ({
        ...prev,
        image: "Upload a PNG, JPG, or WEBP image.",
      }));
      return;
    }
    if (file.size > MAX_IMAGE_BYTES) {
      setFormErrors((prev) => ({
        ...prev,
        image: "Image must be 2 MB or smaller.",
      }));
      return;
    }

    const reader = new FileReader();
    reader.onload = () => {
      setForm((prev) => ({ ...prev, image: String(reader.result || "") }));
      setFormErrors((prev) => ({ ...prev, image: "" }));
    };
    reader.onerror = () => {
      setFormErrors((prev) => ({ ...prev, image: "Could not read image file." }));
    };
    reader.readAsDataURL(file);
  };

  const handleSaveDish = (e) => {
    e.preventDefault();
    const errs = {};
    if (!form.name.trim()) errs.name = "Dish name is required.";
    if (!form.categoryId) errs.categoryId = "Choose a category.";
    const parsedPrice = Number(form.price);
    if (!form.price || !Number.isFinite(parsedPrice) || parsedPrice <= 0) {
      errs.price = "Enter a positive price in INR.";
    }
    if (Object.keys(errs).length > 0) {
      setFormErrors(errs);
      return;
    }

    const payload = {
      name: form.name.trim(),
      categoryId: form.categoryId,
      price: Math.round(parsedPrice),
      description: form.description.trim(),
      veg: Boolean(form.veg),
      available: Boolean(form.available),
      image: form.image || "",
    };

    if (form.id) {
      updateMenuItem(form.id, payload);
    } else {
      addMenuItem(payload);
    }
    setDishModalOpen(false);
  };

  const handleAddCategory = (e) => {
    e.preventDefault();
    const trimmed = newCatName.trim();
    if (!trimmed) {
      setCatError("Enter a category name.");
      return;
    }
    const slug = trimmed.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/(^-|-$)/g, "");
    if (categories.some((c) => c.id === slug)) {
      setCatError("That category already exists.");
      return;
    }
    addCategory(trimmed);
    setNewCatName("");
    setCatError("");
  };

  const confirmDelete = () => {
    if (!deleteTarget) return;
    if (deleteTarget.type === "dish") {
      deleteMenuItem(deleteTarget.item.id);
    } else if (deleteTarget.type === "category") {
      deleteCategory(deleteTarget.item.id);
      if (activeCategory === deleteTarget.item.id) setActiveCategory("all");
    }
    setDeleteTarget(null);
  };

  const holoCardText = useMemo(() => {
    if (!holoDish) return undefined;
    return {
      eyebrow: categoryName(holoDish.categoryId),
      title: holoDish.name,
      subtitle: `${formatINR(holoDish.price)} · ${holoDish.available ? "In stock" : "Out of stock"}`,
      number: holoDish.veg ? "VEG" : "NON-VEG",
    };
  }, [holoDish, categories]);

  const unavailableCount = menuItems.filter((m) => !m.available).length;

  return (
    <DashboardLayout
      restaurants={restaurants}
      selectedRestaurant={selectedRestaurant}
      onSelectRestaurant={setSelectedRestaurant}
      searchQuery={globalSearch}
      onSearchChange={setGlobalSearch}
      notifications={store?.notifications || []}
      onMarkRead={markNotificationRead}
      onMarkAllRead={markAllNotificationsRead}
      syncState={sync.syncState}
      pendingCount={sync.pendingCount}
      onToggleOffline={() => sync.toggleSimulatedOffline()}
      pendingFraudCount={pendingFraudCount}
      criticalInventoryCount={criticalInventoryCount}
      layoutKey={`menu-${loading}-${activeCategory}-${menuItems.length}`}
      onLogout={() => notify("Signed out (demo session).")}
    >
      <div className="space-y-6">
        <section className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <PopText
              tag="h1"
              className="font-display text-3xl sm:text-4xl font-normal leading-[1.08] tracking-[-0.025em] text-foreground"
            >
              Menu management
            </PopText>
            <PopText tag="p" className="mt-1.5 text-sm text-muted">
              {`${menuItems.length} dishes across ${categories.length} categories (${unavailableCount} marked out of stock).`}
            </PopText>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <Button variant="secondary" size="sm" onClick={() => setCatModalOpen(true)}>
              <FolderPlus className="h-3.5 w-3.5" />
              Categories
            </Button>
            <Button size="sm" onClick={openAddDish}>
              <Plus className="h-3.5 w-3.5" />
              Add dish
            </Button>
          </div>
        </section>

        {/* Category tabs & search */}
        <Card className="p-4 flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => setActiveCategory("all")}
              aria-pressed={activeCategory === "all"}
              className={cn(
                "rounded-md border px-2.5 py-1.5 text-xs transition-colors",
                activeCategory === "all"
                  ? "border-lime bg-lime text-on-lime font-semibold"
                  : "border-border bg-raised text-muted hover:text-foreground"
              )}
            >
              All ({menuItems.length})
            </button>
            {categories.map((cat) => {
              const count = menuItems.filter((i) => i.categoryId === cat.id).length;
              const active = activeCategory === cat.id;
              return (
                <button
                  key={cat.id}
                  type="button"
                  onClick={() => setActiveCategory(cat.id)}
                  aria-pressed={active}
                  className={cn(
                    "rounded-md border px-2.5 py-1.5 text-xs transition-colors",
                    active
                      ? "border-lime bg-lime text-on-lime font-semibold"
                      : "border-border bg-raised text-muted hover:text-foreground"
                  )}
                >
                  {cat.name} ({count})
                </button>
              );
            })}
          </div>

          <div className="relative w-full lg:w-64">
            <Search className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-muted" />
            <Input
              value={localSearch}
              onChange={(e) => setLocalSearch(e.target.value)}
              placeholder="Filter dishes"
              aria-label="Filter dishes"
              className="pl-8"
            />
          </div>
        </Card>

        {loading && !store ? (
          <MenuSkeleton />
        ) : error ? (
          <ErrorState description={error} onRetry={retryLoad} />
        ) : filteredItems.length === 0 ? (
          <Card>
            <EmptyState
              title="No dishes found"
              description="Try another category or search term, or add a new dish."
              actionLabel="Add dish"
              onAction={openAddDish}
            />
          </Card>
        ) : (
          <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
            {filteredItems.map((item, idx) => {
              const cardCode = `${toRoman(idx + 1)}/${toRoman(filteredItems.length)}`;
              return (
                <article
                  key={item.id}
                  className={cn(
                    "ds-menu-totality group relative flex min-h-[390px] flex-col overflow-hidden p-2.5",
                    !item.available && "opacity-75"
                  )}
                >
                  {/* Full-bleed dish photo under rest dark scrim / 60% lime hover overlay */}
                  {item.image && (
                    <>
                      <img
                        src={item.image}
                        alt={item.name}
                        className={cn(
                          "pointer-events-none absolute inset-0 h-full w-full object-cover",
                          !item.available && "grayscale opacity-50"
                        )}
                      />
                      <div aria-hidden="true" className="ds-menu-scrim pointer-events-none absolute inset-0" />
                    </>
                  )}

                  {/* Inner hairline frame (Totality layout, NO mouse-following light) */}
                  <div className="relative z-10 flex flex-1 flex-col justify-between rounded-[10px] border border-sigil-gold-soft/75 p-4 transition-colors duration-200 group-hover:border-on-lime/55">
                    {/* Top row: Category label & Roman fraction code */}
                    <div className="flex items-start justify-between gap-2 text-[11px] font-semibold">
                      <span className="truncate opacity-95">
                        {categoryName(item.categoryId)}
                      </span>
                      <span className="shrink-0 font-mono text-[10px] opacity-90 tabular-nums">
                        {cardCode}
                      </span>
                    </div>

                    {/* Center slot: geometric sigil mark when dish has no photo */}
                    <div className="flex flex-1 items-center justify-center py-4">
                      {!item.image && (
                        <SigilEmblem className="opacity-90 transition-opacity duration-200 group-hover:opacity-100" />
                      )}
                    </div>

                    {/* Bottom title, price, note & actions */}
                    <div className="space-y-3">
                      <div className="space-y-1">
                        <div className="flex items-baseline justify-between gap-2">
                          <h3 className="truncate font-sans text-[24px] font-bold leading-[1.08] tracking-[-0.025em]">
                            {item.name}
                          </h3>
                        </div>
                        <p className="text-xs font-medium opacity-90 tabular-nums">
                          {`${formatINR(item.price)} (${item.veg ? "Veg" : "Non-veg"})`}
                        </p>
                        <p className="line-clamp-2 text-[11px] leading-snug opacity-80">
                          {item.description || "Freshly prepared during service."}
                        </p>
                      </div>

                      <div className="flex items-center justify-between gap-2 border-t border-sigil-gold-soft/45 pt-2.5 transition-colors duration-200 group-hover:border-on-lime/35">
                        <button
                          type="button"
                          onClick={() => toggleMenuItemAvailability(item.id)}
                          aria-pressed={item.available}
                          className="inline-flex items-center gap-1.5 rounded-sm border border-current/35 px-2 py-1 text-[10px] font-semibold transition-colors duration-150 hover:bg-on-lime/15"
                        >
                          <span
                            className="h-1.5 w-1.5 rounded-full bg-current"
                            aria-hidden="true"
                          />
                          {item.available ? "In stock" : "Out of stock"}
                        </button>

                        <div className="flex items-center gap-0.5">
                          <button
                            type="button"
                            onClick={() => setHoloDish(item)}
                            aria-label={`Preview foil card for ${item.name}`}
                            title="Preview foil card"
                            className="inline-flex h-7 w-7 items-center justify-center rounded-md text-current transition-colors duration-150 hover:bg-on-lime/15"
                          >
                            <Sparkles className="h-3.5 w-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => openEditDish(item)}
                            aria-label={`Edit ${item.name}`}
                            title="Edit dish"
                            className="inline-flex h-7 w-7 items-center justify-center rounded-md text-current transition-colors duration-150 hover:bg-on-lime/15"
                          >
                            <Pencil className="h-3.5 w-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => setDeleteTarget({ type: "dish", item })}
                            aria-label={`Delete ${item.name}`}
                            title="Delete dish"
                            className="inline-flex h-7 w-7 items-center justify-center rounded-md text-current transition-colors duration-150 hover:bg-on-lime/15"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      </div>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </div>

      {/* Add / Edit Dish Modal */}
      <Dialog open={dishModalOpen} onOpenChange={setDishModalOpen}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>{form.id ? "Edit dish" : "Add dish"}</DialogTitle>
            <DialogDescription>
              Availability changes immediately update Overview popular dishes and POS.
            </DialogDescription>
          </DialogHeader>

          <form onSubmit={handleSaveDish} className="space-y-3.5 text-xs">
            <div className="space-y-1">
              <label htmlFor="dish-name" className="font-medium text-foreground">
                Dish name
              </label>
              <Input
                id="dish-name"
                value={form.name}
                onChange={(e) => {
                  setForm((p) => ({ ...p, name: e.target.value }));
                  setFormErrors((p) => ({ ...p, name: "" }));
                }}
                placeholder="e.g. Dal Makhani"
              />
              {formErrors.name && <p className="text-[11px] text-danger">{formErrors.name}</p>}
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1">
                <label htmlFor="dish-cat" className="font-medium text-foreground">
                  Category
                </label>
                <select
                  id="dish-cat"
                  value={form.categoryId}
                  onChange={(e) => setForm((p) => ({ ...p, categoryId: e.target.value }))}
                  className="h-8 w-full rounded-md border border-border bg-card px-2.5 text-xs text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-lime"
                >
                  {categories.map((cat) => (
                    <option key={cat.id} value={cat.id}>
                      {cat.name}
                    </option>
                  ))}
                </select>
                {formErrors.categoryId && (
                  <p className="text-[11px] text-danger">{formErrors.categoryId}</p>
                )}
              </div>

              <div className="space-y-1">
                <label htmlFor="dish-price" className="font-medium text-foreground">
                  Price (INR)
                </label>
                <Input
                  id="dish-price"
                  type="number"
                  min="1"
                  step="1"
                  value={form.price}
                  onChange={(e) => {
                    setForm((p) => ({ ...p, price: e.target.value }));
                    setFormErrors((p) => ({ ...p, price: "" }));
                  }}
                  placeholder="320"
                />
                {formErrors.price && (
                  <p className="text-[11px] text-danger">{formErrors.price}</p>
                )}
              </div>
            </div>

            <div className="space-y-1">
              <label htmlFor="dish-desc" className="font-medium text-foreground">
                Description
              </label>
              <textarea
                id="dish-desc"
                rows={2}
                value={form.description}
                onChange={(e) => setForm((p) => ({ ...p, description: e.target.value }))}
                placeholder="Short description shown on QR menu and POS"
                className="w-full rounded-md border border-border bg-card px-3 py-2 text-xs text-foreground placeholder:text-dim focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-lime"
              />
            </div>

            {/* Image upload with MIME & size check */}
            <div className="space-y-1.5">
              <span className="font-medium text-foreground">Dish photo (optional)</span>
              <div className="flex items-center gap-3">
                {form.image ? (
                  <div className="relative h-14 w-14 shrink-0 overflow-hidden rounded-md border border-border">
                    <img
                      src={form.image}
                      alt="Dish preview"
                      className="h-full w-full object-cover"
                    />
                    <button
                      type="button"
                      onClick={() => setForm((p) => ({ ...p, image: "" }))}
                      aria-label="Remove image"
                      className="absolute right-0.5 top-0.5 rounded-sm bg-midnight/85 p-0.5 text-foreground hover:text-danger"
                    >
                      <X className="h-3 w-3" />
                    </button>
                  </div>
                ) : (
                  <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-md border border-dashed border-border-strong bg-raised text-dim">
                    <ImagePlus className="h-4 w-4" aria-hidden="true" />
                  </div>
                )}

                <div className="space-y-1">
                  <input
                    ref={fileInputRef}
                    type="file"
                    accept="image/png,image/jpeg,image/webp"
                    onChange={handleImagePick}
                    className="hidden"
                  />
                  <Button
                    type="button"
                    variant="secondary"
                    size="sm"
                    onClick={() => fileInputRef.current?.click()}
                  >
                    Upload image
                  </Button>
                  <p className="text-[11px] text-dim">PNG, JPG, or WEBP up to 2 MB.</p>
                </div>
              </div>
              {formErrors.image && (
                <p className="text-[11px] text-danger">{formErrors.image}</p>
              )}
            </div>

            <div className="flex items-center gap-5 pt-1">
              <label className="flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={form.veg}
                  onChange={(e) => setForm((p) => ({ ...p, veg: e.target.checked }))}
                  className="accent-lime"
                />
                <span>Vegetarian</span>
              </label>
              <label className="flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={form.available}
                  onChange={(e) => setForm((p) => ({ ...p, available: e.target.checked }))}
                  className="accent-lime"
                />
                <span>Available now</span>
              </label>
            </div>

            <DialogFooter>
              <Button type="button" variant="secondary" onClick={() => setDishModalOpen(false)}>
                Cancel
              </Button>
              <Button type="submit">{form.id ? "Save changes" : "Add dish"}</Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* Manage Categories Modal */}
      <Dialog open={catModalOpen} onOpenChange={setCatModalOpen}>
        <DialogContent className="max-w-sm">
          <DialogHeader>
            <DialogTitle>Manage categories</DialogTitle>
            <DialogDescription>Add or remove dish categories.</DialogDescription>
          </DialogHeader>

          <form onSubmit={handleAddCategory} className="flex gap-2">
            <Input
              value={newCatName}
              onChange={(e) => {
                setNewCatName(e.target.value);
                setCatError("");
              }}
              placeholder="New category name"
              aria-label="New category name"
            />
            <Button type="submit" size="sm">
              Add
            </Button>
          </form>
          {catError && <p className="text-[11px] text-danger">{catError}</p>}

          <ul className="max-h-60 divide-y divide-border overflow-y-auto rounded-md border border-border">
            {categories.map((cat) => {
              const count = menuItems.filter((i) => i.categoryId === cat.id).length;
              return (
                <li
                  key={cat.id}
                  className="flex items-center justify-between px-3 py-2 text-xs"
                >
                  <div>
                    <p className="font-medium text-foreground">{cat.name}</p>
                    <p className="text-[11px] text-muted">{count} dishes</p>
                  </div>
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon"
                    disabled={count > 0}
                    title={count > 0 ? "Move or delete dishes first" : `Delete ${cat.name}`}
                    aria-label={`Delete category ${cat.name}`}
                    onClick={() => setDeleteTarget({ type: "category", item: cat })}
                    className="h-7 w-7 text-danger hover:text-danger"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </Button>
                </li>
              );
            })}
          </ul>
        </DialogContent>
      </Dialog>

      {/* Holographic Foil Card Preview Modal (single live WebGL2 instance) */}
      <Dialog open={Boolean(holoDish)} onOpenChange={(open) => !open && setHoloDish(null)}>
        <DialogContent className="max-w-xl p-4 sm:p-5">
          <DialogHeader>
            <DialogTitle>{holoDish ? holoDish.name : "Foil card"}</DialogTitle>
            <DialogDescription>
              Move cursor to tilt the holographic pass, or drag horizontally to flip.
            </DialogDescription>
          </DialogHeader>
          <div className="relative h-[420px] w-full overflow-hidden rounded-lg border border-border bg-midnight">
            {holoDish && (
              <Suspense
                fallback={
                  <div className="flex h-full w-full items-center justify-center text-xs text-muted">
                    Loading foil card...
                  </div>
                }
              >
                <HoloCardView text={holoCardText} />
              </Suspense>
            )}
          </div>
        </DialogContent>
      </Dialog>

      {/* Delete Confirmation Modal */}
      <Dialog open={Boolean(deleteTarget)} onOpenChange={(open) => !open && setDeleteTarget(null)}>
        <DialogContent className="max-w-sm">
          <DialogHeader>
            <DialogTitle>
              {deleteTarget?.type === "category" ? "Delete category?" : "Delete dish?"}
            </DialogTitle>
            <DialogDescription>
              {deleteTarget
                ? `Remove "${deleteTarget.item.name}" from your menu. This cannot be undone.`
                : ""}
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button variant="secondary" onClick={() => setDeleteTarget(null)}>
              Cancel
            </Button>
            <Button variant="destructive" onClick={confirmDelete}>
              Delete
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </DashboardLayout>
  );
}

export default MenuManagement;
