"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  Archive,
  ChevronDown,
  Edit3,
  ImagePlus,
  MoreHorizontal,
  Plus,
  Search,
  Tag,
  Trash2,
  Utensils,
  X,
  Zap,
} from "lucide-react";

import {
  createMenuCategory,
  createMenuItem,
  CreateMenuItemInput,
  deleteMenuItem,
  getMenu,
  updateMenuItem,
  type MenuCategory,
  type MenuItem,
} from "@/lib/api/menu";

/* -------------------------------------------------------------------------- */
/* Types                                                                      */
/* -------------------------------------------------------------------------- */

type FoodType = "Veg" | "Non-Veg";

type MenuItemForm = {
  name: string;
  description: string;
  category_id: string;
  price: string;
  tax_rate: string;
  item_type: FoodType;
  is_available: boolean;
  is_popular: boolean;
};

/* -------------------------------------------------------------------------- */
/* Images                                                                      */
/* -------------------------------------------------------------------------- */

const itemImages = [
  "https://images.unsplash.com/photo-1565299624946-b28f40a0ae38?auto=format&fit=crop&w=800&q=80",
  "https://images.unsplash.com/photo-1599487488170-d11ec9c172f0?auto=format&fit=crop&w=800&q=80",
  "https://images.unsplash.com/photo-1603894584373-5ac82b2ae398?auto=format&fit=crop&w=800&q=80",
  "https://images.unsplash.com/photo-1631452180519-c014fe946bc7?auto=format&fit=crop&w=800&q=80",
  "https://images.unsplash.com/photo-1574071318508-1cdbab80d002?auto=format&fit=crop&w=800&q=80",
  "https://images.unsplash.com/photo-1568901346375-23c9450c58cd?auto=format&fit=crop&w=800&q=80",
  "https://images.unsplash.com/photo-1544787219-7f47ccb76574?auto=format&fit=crop&w=800&q=80",
  "https://images.unsplash.com/photo-1606312619070-d48b4c652a52?auto=format&fit=crop&w=800&q=80",
];

/* -------------------------------------------------------------------------- */
/* Helpers                                                                    */
/* -------------------------------------------------------------------------- */

/* -------------------------------------------------------------------------- */
/* Page                                                                       */
/* -------------------------------------------------------------------------- */

export default function MenuPage() {
  const [categories, setCategories] = useState<MenuCategory[]>([]);
  const [items, setItems] = useState<MenuItem[]>([]);

  const [selectedCategory, setSelectedCategory] = useState("all");
  const [search, setSearch] = useState("");

  const [showItemModal, setShowItemModal] = useState(false);
  const [showCategoryModal, setShowCategoryModal] = useState(false);

  const [editingItem, setEditingItem] = useState<MenuItem | null>(null);

  const [newCategory, setNewCategory] = useState("");

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  const [error, setError] = useState("");
  const [activeBranchId, setActiveBranchId] = useState<string | null>(null);
  const [branchReady, setBranchReady] = useState(false);

  // Every menu request gets a sequence number. Older responses are never
  // allowed to overwrite the currently selected branch.
  const menuRequestIdRef = useRef(0);
  const activeBranchRef = useRef<string | null>(null);
  const mountedRef = useRef(true);

  /* ------------------------------------------------------------------------ */
  /* Branch                                                                  */
  /* ------------------------------------------------------------------------ */

  useEffect(() => {
    if (typeof window === "undefined") return;

    mountedRef.current = true;

    const resolveBranch = () => {
      const branchId =
        window.localStorage.getItem("active_branch_id");

      activeBranchRef.current = branchId;
      setActiveBranchId(branchId);
      setBranchReady(Boolean(branchId));
    };

    resolveBranch();

    const switchBranch = (branchId: string | null) => {
      // Invalidate every request belonging to the previous branch.
      menuRequestIdRef.current += 1;

      activeBranchRef.current = branchId;

      setBranchReady(false);
      setActiveBranchId(branchId);

      // Never keep branch A's menu visible while branch B is loading.
      setCategories([]);
      setItems([]);
      setSelectedCategory("all");
      setSearch("");
      setError("");
      setShowItemModal(false);
      setShowCategoryModal(false);
      setEditingItem(null);
      setNewCategory("");
      setLoading(Boolean(branchId));

      if (!branchId) {
        setLoading(false);
        return;
      }

      // Let the state update settle before the loading effect starts.
      window.setTimeout(() => {
        if (!mountedRef.current) return;

        const storedBranchId =
          window.localStorage.getItem("active_branch_id");

        if (
          storedBranchId === branchId &&
          activeBranchRef.current === branchId
        ) {
          setBranchReady(true);
        }
      }, 0);
    };

    const handleBranchChange = (event: Event) => {
      const customEvent =
        event as CustomEvent<{ branchId?: string }>;

      const branchId =
        customEvent.detail?.branchId ??
        window.localStorage.getItem("active_branch_id");

      switchBranch(branchId ?? null);
    };

    const handleStorage = (event: StorageEvent) => {
      if (event.key !== "active_branch_id") return;

      switchBranch(event.newValue);
    };

    window.addEventListener("branch-changed", handleBranchChange);
    window.addEventListener("storage", handleStorage);

    return () => {
      mountedRef.current = false;
      // Invalidate any response that resolves after unmount.
      menuRequestIdRef.current += 1;

      window.removeEventListener("branch-changed", handleBranchChange);
      window.removeEventListener("storage", handleStorage);
    };
  }, []);

  /* ------------------------------------------------------------------------ */
  /* Load menu                                                                */
  /* ------------------------------------------------------------------------ */

  const loadMenu = useCallback(async (requestedBranchId?: string) => {
    const branchId =
      requestedBranchId ??
      activeBranchRef.current ??
      activeBranchId;

    if (!branchReady || !branchId) {
      return;
    }

    const requestId = ++menuRequestIdRef.current;

    try {
      setLoading(true);
      setError("");

      const response = await getMenu(branchId);

      // Ignore stale responses.
      if (requestId !== menuRequestIdRef.current) {
        return;
      }

      // Ignore a response if the user switched branches while it was loading.
      const currentBranchId =
        window.localStorage.getItem("active_branch_id");

      if (
        currentBranchId !== branchId ||
        activeBranchRef.current !== branchId
      ) {
        return;
      }

      // Backend must echo the branch it served.
      if (response.branch?.id && response.branch.id !== branchId) {
        console.warn(
          "Ignoring menu response for wrong branch:",
          {
            requested: branchId,
            received: response.branch.id,
          },
        );
        return;
      }

      setCategories(response.categories ?? []);
      setItems(response.items ?? []);
    } catch (err) {
      if (requestId !== menuRequestIdRef.current) {
        return;
      }

      console.error("Failed to load menu:", err);

      setError(
        err instanceof Error
          ? err.message
          : "Unable to load your menu.",
      );
    } finally {
      if (requestId === menuRequestIdRef.current) {
        setLoading(false);
      }
    }
  }, [activeBranchId, branchReady]);

  useEffect(() => {
    if (!branchReady || !activeBranchId) return;

    activeBranchRef.current = activeBranchId;
    void loadMenu(activeBranchId);
  }, [loadMenu, branchReady, activeBranchId]);

  useEffect(() => {
    if (
      selectedCategory !== "all" &&
      !categories.some((category) => category.id === selectedCategory)
    ) {
      setSelectedCategory("all");
    }
  }, [categories, selectedCategory]);

  /* ------------------------------------------------------------------------ */
  /* Derived data                                                             */
  /* ------------------------------------------------------------------------ */

  const filteredItems = useMemo(() => {
    const query = search.toLowerCase().trim();

    return items.filter((item) => {
      const categoryName =
        categories.find(
          (category) => category.id === item.category_id,
        )?.name ?? "";

      const matchesCategory =
        selectedCategory === "all" ||
        item.category_id === selectedCategory;

      const matchesSearch =
        !query ||
        item.name.toLowerCase().includes(query) ||
        (item.description ?? "").toLowerCase().includes(query) ||
        categoryName.toLowerCase().includes(query);

      return matchesCategory && matchesSearch;
    });
  }, [items, categories, search, selectedCategory]);

  const availableCount = useMemo(
    () => items.filter((item) => item.is_available).length,
    [items],
  );

  const popularCount = useMemo(
    () => items.filter((item) => item.is_popular).length,
    [items],
  );

  /* ------------------------------------------------------------------------ */
  /* Category                                                                  */
  /* ------------------------------------------------------------------------ */

  const addCategory = async () => {
    const name = newCategory.trim();

    if (!activeBranchId) {
      setError("Please select a branch first.");
      return;
    }

    if (!name) return;

    try {
      setSaving(true);
      setError("");

      await createMenuCategory({
        name,
      }, activeBranchId);

      setNewCategory("");
      setShowCategoryModal(false);

      await loadMenu(activeBranchRef.current ?? activeBranchId ?? undefined);
    } catch (err) {
      console.error("Failed to create category:", err);

      setError(
        err instanceof Error
          ? err.message
          : "Unable to create category.",
      );
    } finally {
      setSaving(false);
    }
  };

  /* ------------------------------------------------------------------------ */
  /* Item                                                                      */
  /* ------------------------------------------------------------------------ */

  const openCreateItem = () => {
    if (!branchReady || !activeBranchId) {
      setError("Please select a branch first.");
      return;
    }

    setEditingItem(null);
    setShowItemModal(true);
  };

  const openEditItem = (item: MenuItem) => {
    setEditingItem(item);
    setShowItemModal(true);
  };

  const saveItem = async (form: MenuItemForm) => {
    if (!activeBranchId) {
      setError("Please select a branch first.");
      return;
    }

    if (!form.name.trim()) {
      setError("Item name is required.");
      return;
    }

    if (!form.category_id) {
      setError("Please select a category.");
      return;
    }

    const price = Number(form.price);
    const taxRate = Number(form.tax_rate);

    if (!Number.isFinite(price) || price < 0) {
      setError("Please enter a valid price.");
      return;
    }

    if (!Number.isFinite(taxRate) || taxRate < 0) {
      setError("Please enter a valid tax rate.");
      return;
    }

    try {
      setSaving(true);
      setError("");

      const payload: CreateMenuItemInput = {
        name: form.name.trim(),
        description:
          form.description.trim() ||
          "Freshly prepared in our kitchen.",
        category_id: form.category_id,
        price,
        tax_rate: taxRate,
        item_type:
          form.item_type === "Veg"
            ? "veg"
            : "non_veg",
        is_available: form.is_available,
        is_popular: form.is_popular,
      };

      if (editingItem) {
        await updateMenuItem(editingItem.id, payload, activeBranchId);
      } else {
        await createMenuItem(payload, activeBranchId);
      }

      setShowItemModal(false);
      setEditingItem(null);

      await loadMenu(activeBranchRef.current ?? activeBranchId ?? undefined);
    } catch (err) {
      console.error("Failed to save menu item:", err);

      setError(
        err instanceof Error
          ? err.message
          : "Unable to save menu item.",
      );
    } finally {
      setSaving(false);
    }
  };

  /* ------------------------------------------------------------------------ */
  /* Availability                                                              */
  /* ------------------------------------------------------------------------ */

  const toggleAvailability = async (item: MenuItem) => {
    if (!activeBranchId) {
      setError("Please select a branch first.");
      return;
    }

    try {
      setError("");

      const branchId = activeBranchId;
      await updateMenuItem(item.id, {
        is_available: !item.is_available,
      }, branchId);

      if (
        window.localStorage.getItem("active_branch_id") !== branchId ||
        activeBranchRef.current !== branchId
      ) {
        return;
      }

      setItems((current) =>
        current.map((existing) =>
          existing.id === item.id
            ? {
                ...existing,
                is_available: !existing.is_available,
              }
            : existing,
        ),
      );
    } catch (err) {
      console.error("Failed to update availability:", err);

      setError(
        err instanceof Error
          ? err.message
          : "Unable to update availability.",
      );
    }
  };

  /* ------------------------------------------------------------------------ */
  /* Delete                                                                    */
  /* ------------------------------------------------------------------------ */

  const handleDelete = async (item: MenuItem) => {
    if (!activeBranchId) {
      setError("Please select a branch first.");
      return;
    }

    const confirmed = window.confirm(
      `Delete "${item.name}" from the menu?`,
    );

    if (!confirmed) return;

    try {
      setError("");

      const branchId = activeBranchId;
      await deleteMenuItem(item.id, branchId);

      if (
        window.localStorage.getItem("active_branch_id") !== branchId ||
        activeBranchRef.current !== branchId
      ) {
        return;
      }

      setItems((current) =>
        current.filter(
          (existing) => existing.id !== item.id,
        ),
      );
    } catch (err) {
      console.error("Failed to delete item:", err);

      setError(
        err instanceof Error
          ? err.message
          : "Unable to delete menu item.",
      );
    }
  };

  return (
    <main className="min-h-screen bg-[#f6f8f6] text-[#17231d]">
      <div className="mx-auto max-w-[1600px] p-5 md:p-7">
        {/* ------------------------------------------------------------------ */}
        {/* Header                                                             */}
        {/* ------------------------------------------------------------------ */}

        <header className="mb-6 flex flex-col gap-5 lg:flex-row lg:items-center lg:justify-between">
          <div>
            <div className="mb-2 flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.18em] text-[#718078]">
              <Utensils size={14} />
              Restaurant Menu
            </div>

            <h1 className="text-3xl font-semibold tracking-[-0.04em] md:text-4xl">
              Menu Management
            </h1>

            <p className="mt-1 text-sm text-[#718078]">
              Manage your menu, pricing, variants and item
              availability.
            </p>

            {activeBranchId && (
              <div className="mt-3 inline-flex items-center gap-2 rounded-lg border border-[#dce7e0] bg-white px-2.5 py-1.5 text-[10px] font-semibold text-[#557064]">
                <span className="h-1.5 w-1.5 rounded-full bg-[#2f8b5b]" />
                Branch active
              </div>
            )}
          </div>

          <div className="flex flex-wrap gap-2">
            <button
              onClick={() => setShowCategoryModal(true)}
              disabled={!branchReady || saving}
              className="flex h-11 items-center gap-2 rounded-xl border border-[#dce3df] bg-white px-4 text-sm font-semibold shadow-sm transition hover:border-[#b8c7bf]"
            >
              <Tag size={17} />
              Add Category
            </button>

            <button
              onClick={openCreateItem}
              disabled={!branchReady || loading || saving}
              className="flex h-11 items-center gap-2 rounded-xl bg-[#123d2b] px-4 text-sm font-semibold text-white shadow-sm transition hover:bg-[#0d3021] disabled:cursor-not-allowed disabled:opacity-60"
            >
              <Plus size={18} />
              Add Item
            </button>
          </div>
        </header>

        {/* ------------------------------------------------------------------ */}
        {/* Error                                                               */}
        {/* ------------------------------------------------------------------ */}

        {error && (
          <div className="mb-5 flex items-center justify-between rounded-xl border border-[#f0c9c2] bg-[#fff5f3] px-4 py-3 text-sm text-[#9a4638]">
            <span>{error}</span>

            <button
              onClick={() => setError("")}
              className="rounded-lg p-1 hover:bg-[#fce7e3]"
            >
              <X size={16} />
            </button>
          </div>
        )}

        {/* ------------------------------------------------------------------ */}
        {/* Summary                                                             */}
        {/* ------------------------------------------------------------------ */}

        <section className="mb-6 grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
          <SummaryCard
            label="Total Items"
            value={items.length}
            detail="Across all categories"
            loading={loading}
          />

          <SummaryCard
            label="Available"
            value={availableCount}
            detail="Currently visible on POS"
            loading={loading}
          />

          <SummaryCard
            label="Popular Items"
            value={popularCount}
            detail="Marked as popular"
            loading={loading}
          />

          <SummaryCard
            label="Categories"
            value={categories.length}
            detail="Organized menu sections"
            loading={loading}
          />
        </section>

        {/* ------------------------------------------------------------------ */}
        {/* Main                                                                */}
        {/* ------------------------------------------------------------------ */}

        <div className="grid gap-5 xl:grid-cols-[230px_minmax(0,1fr)]">
          {/* ---------------------------------------------------------------- */}
          {/* Categories                                                        */}
          {/* ---------------------------------------------------------------- */}

          <aside className="h-fit rounded-2xl border border-[#e1e7e3] bg-white p-3 shadow-[0_8px_30px_rgba(25,45,35,0.04)]">
            <div className="mb-3 flex items-center justify-between px-2">
              <p className="text-xs font-bold uppercase tracking-[0.16em] text-[#849089]">
                Categories
              </p>

              <button
                onClick={() => setShowCategoryModal(true)}
                disabled={!branchReady || saving}
                className="rounded-lg disabled:cursor-not-allowed disabled:opacity-50 p-1.5 text-[#597267] hover:bg-[#f1f5f2]"
              >
                <Plus size={16} />
              </button>
            </div>

            <div className="space-y-1">
              <CategoryButton
                active={selectedCategory === "all"}
                name="All Items"
                count={items.length}
                onClick={() => setSelectedCategory("all")}
              />

              {categories.map((category) => {
                const count = items.filter(
                  (item) =>
                    item.category_id === category.id,
                ).length;

                return (
                  <CategoryButton
                    key={category.id}
                    active={
                      selectedCategory === category.id
                    }
                    name={category.name}
                    count={count}
                    onClick={() =>
                      setSelectedCategory(category.id)
                    }
                  />
                );
              })}
            </div>

            <div className="mt-5 rounded-xl bg-[#f2f7f3] p-3">
              <div className="mb-2 flex items-center gap-2 text-[#245b43]">
                <Zap size={15} />
                <span className="text-xs font-bold">
                  Menu tip
                </span>
              </div>

              <p className="text-xs leading-5 text-[#718078]">
                Keep sold-out items unavailable so your
                POS team always sees accurate options.
              </p>
            </div>
          </aside>

          {/* ---------------------------------------------------------------- */}
          {/* Menu                                                              */}
          {/* ---------------------------------------------------------------- */}

          <section>
            <div className="mb-4 flex flex-col gap-3 rounded-2xl border border-[#e1e7e3] bg-white p-3 shadow-[0_8px_30px_rgba(25,45,35,0.04)] sm:flex-row sm:items-center sm:justify-between">
              <div className="relative min-w-0 flex-1">
                <Search
                  size={17}
                  className="absolute left-3 top-1/2 -translate-y-1/2 text-[#8b9891]"
                />

                <input
                  value={search}
                  onChange={(event) =>
                    setSearch(event.target.value)
                  }
                  placeholder="Search menu items..."
                  className="h-10 w-full rounded-xl border border-[#e2e8e4] bg-[#f8faf8] pl-10 pr-4 text-sm outline-none transition focus:border-[#86a496] focus:ring-2 focus:ring-[#dcebe2]"
                />
              </div>

              <button className="flex h-10 items-center justify-center gap-2 rounded-xl border border-[#e2e8e4] px-4 text-sm font-semibold text-[#53625b]">
                Availability
                <ChevronDown size={15} />
              </button>
            </div>

            <div className="mb-4 flex items-center justify-between">
              <div>
                <h2 className="text-lg font-semibold">
                  {selectedCategory === "all"
                    ? "All Items"
                    : categories.find(
                        (category) =>
                          category.id ===
                          selectedCategory,
                      )?.name ?? "Menu"}
                </h2>

                <p className="text-xs text-[#829087]">
                  {filteredItems.length} menu{" "}
                  {filteredItems.length === 1
                    ? "item"
                    : "items"}
                </p>
              </div>

              <button className="hidden items-center gap-2 text-sm font-semibold text-[#315b48] sm:flex">
                <Archive size={16} />
                Import Menu
              </button>
            </div>

            {/* -------------------------------------------------------------- */}
            {/* Loading                                                         */}
            {/* -------------------------------------------------------------- */}

            {loading ? (
              <div className="grid gap-4 md:grid-cols-2 2xl:grid-cols-3">
                {Array.from({ length: 6 }).map(
                  (_, index) => (
                    <MenuSkeleton key={index} />
                  ),
                )}
              </div>
            ) : filteredItems.length === 0 ? (
              <div className="rounded-2xl border border-dashed border-[#cfd9d3] bg-white px-6 py-16 text-center">
                <Utensils
                  className="mx-auto mb-3 text-[#819088]"
                  size={28}
                />

                <h3 className="font-semibold">
                  {search
                    ? "No menu items found"
                    : "Your menu is empty"}
                </h3>

                <p className="mt-1 text-sm text-[#7c8982]">
                  {search
                    ? "Try a different search."
                    : "Add your first menu item to get started."}
                </p>

                {!search && (
                  <button
                    onClick={openCreateItem}
                    className="mt-4 inline-flex h-10 items-center gap-2 rounded-xl bg-[#123d2b] px-4 text-sm font-semibold text-white"
                  >
                    <Plus size={16} />
                    Add Item
                  </button>
                )}
              </div>
            ) : (
              <div className="grid gap-4 md:grid-cols-2 2xl:grid-cols-3">
                {filteredItems.map((item) => {
                  const category =
                    categories.find(
                      (category) =>
                        category.id === item.category_id,
                    );

                  return (
                    <MenuItemCard
                      key={`${activeBranchId}:${item.id}`}
                      item={item}
                      categoryName={
                        category?.name ?? "Uncategorized"
                      }
                      image={
                        itemImages[
                          stableImageIndex(item.id)
                        ]
                      }
                      onToggle={() =>
                        void toggleAvailability(item)
                      }
                      onEdit={() => openEditItem(item)}
                      onDelete={() =>
                        void handleDelete(item)
                      }
                    />
                  );
                })}
              </div>
            )}
          </section>
        </div>
      </div>

      {/* -------------------------------------------------------------------- */}
      {/* Item Modal                                                            */}
      {/* -------------------------------------------------------------------- */}

      {showItemModal && (
        <ItemModal
          item={editingItem}
          categories={categories}
          saving={saving}
          onClose={() => {
            if (saving) return;

            setShowItemModal(false);
            setEditingItem(null);
          }}
          onSave={(form) => void saveItem(form)}
        />
      )}

      {/* -------------------------------------------------------------------- */}
      {/* Category Modal                                                        */}
      {/* -------------------------------------------------------------------- */}

      {showCategoryModal && (
        <ModalShell
          title="Add Category"
          onClose={() => {
            if (saving) return;

            setShowCategoryModal(false);
          }}
        >
          <div className="space-y-4">
            <label className="block">
              <span className="mb-1.5 block text-sm font-semibold">
                Category name
              </span>

              <input
                autoFocus
                value={newCategory}
                onChange={(event) =>
                  setNewCategory(event.target.value)
                }
                onKeyDown={(event) => {
                  if (event.key === "Enter") {
                    void addCategory();
                  }
                }}
                placeholder="e.g. Combos"
                className="h-11 w-full rounded-xl border border-[#dce4df] px-3 text-sm outline-none focus:border-[#789a89] focus:ring-2 focus:ring-[#deebe3]"
              />
            </label>

            <div className="flex justify-end gap-2">
              <button
                onClick={() =>
                  setShowCategoryModal(false)
                }
                disabled={saving}
                className="h-10 rounded-xl border border-[#dce4df] px-4 text-sm font-semibold disabled:opacity-50"
              >
                Cancel
              </button>

              <button
                onClick={() => void addCategory()}
                disabled={saving || !newCategory.trim()}
                className="h-10 rounded-xl bg-[#123d2b] px-4 text-sm font-semibold text-white disabled:cursor-not-allowed disabled:opacity-50"
              >
                {saving
                  ? "Creating..."
                  : "Create Category"}
              </button>
            </div>
          </div>
        </ModalShell>
      )}
    </main>
  );
}

/* ========================================================================== */
/* Summary Card                                                               */
/* ========================================================================== */

function SummaryCard({
  label,
  value,
  detail,
  loading,
}: {
  label: string;
  value: number;
  detail: string;
  loading: boolean;
}) {
  return (
    <div className="rounded-2xl border border-[#e1e7e3] bg-white p-4 shadow-[0_8px_30px_rgba(25,45,35,0.04)]">
      <p className="text-xs font-bold uppercase tracking-[0.12em] text-[#85918b]">
        {label}
      </p>

      <div className="mt-2 flex items-end justify-between gap-3">
        <p className="text-2xl font-semibold tracking-[-0.04em]">
          {loading ? "—" : value}
        </p>

        <span className="rounded-lg bg-[#eef6f1] px-2 py-1 text-[10px] font-bold text-[#367052]">
          LIVE
        </span>
      </div>

      <p className="mt-1 text-xs text-[#89958e]">
        {detail}
      </p>
    </div>
  );
}

/* ========================================================================== */
/* Category Button                                                            */
/* ========================================================================== */

function CategoryButton({
  name,
  count,
  active,
  onClick,
}: {
  name: string;
  count: number;
  active: boolean;
  onClick: () => void;
}) {
  return (
    <button
      onClick={onClick}
      className={`flex w-full items-center justify-between rounded-xl px-3 py-2.5 text-left text-sm font-semibold transition ${
        active
          ? "bg-[#123d2b] text-white shadow-sm"
          : "text-[#58675f] hover:bg-[#f3f6f4]"
      }`}
    >
      <span className="truncate">{name}</span>

      <span
        className={`rounded-md px-1.5 py-0.5 text-[10px] ${
          active
            ? "bg-white/15 text-white"
            : "bg-[#f0f3f1] text-[#7a8780]"
        }`}
      >
        {count}
      </span>
    </button>
  );
}

/* ========================================================================== */
/* Stable image                                                               */
/* ========================================================================== */

function stableImageIndex(id: string) {
  let hash = 0;

  for (let index = 0; index < id.length; index += 1) {
    hash = (hash * 31 + id.charCodeAt(index)) >>> 0;
  }

  return hash % itemImages.length;
}

/* ========================================================================== */
/* Menu Item Card                                                             */
/* ========================================================================== */

function MenuItemCard({
  item,
  categoryName,
  image,
  onToggle,
  onEdit,
  onDelete,
}: {
  item: MenuItem;
  categoryName: string;
  image: string;
  onToggle: () => void;
  onEdit: () => void;
  onDelete: () => void;
}) {
  const [menuOpen, setMenuOpen] = useState(false);

  const foodType: FoodType =
    item.item_type === "veg" ? "Veg" : "Non-Veg";

  return (
    <article className="overflow-hidden rounded-2xl border border-[#e1e7e3] bg-white shadow-[0_8px_30px_rgba(25,45,35,0.04)] transition hover:-translate-y-0.5 hover:shadow-[0_14px_40px_rgba(25,45,35,0.08)]">
      <div className="relative h-44 overflow-hidden bg-[#e9eeeb]">
        <img
          src={item.image_url || image}
          alt={item.name}
          className="h-full w-full object-cover"
        />

        <div className="absolute left-3 top-3 flex gap-2">
          <span
            className={`flex items-center gap-1 rounded-full bg-white/95 px-2 py-1 text-[10px] font-bold shadow-sm ${
              foodType === "Veg"
                ? "text-[#23734a]"
                : "text-[#a04b36]"
            }`}
          >
            <span
              className={`h-1.5 w-1.5 rounded-full ${
                foodType === "Veg"
                  ? "bg-[#2c9a61]"
                  : "bg-[#b94c35]"
              }`}
            />

            {foodType}
          </span>

          {item.is_popular && (
            <span className="rounded-full bg-[#123d2b] px-2 py-1 text-[10px] font-bold text-white">
              Popular
            </span>
          )}
        </div>

        <div className="absolute right-3 top-3">
          <button
            onClick={() =>
              setMenuOpen((open) => !open)
            }
            className="rounded-lg bg-white/95 p-2 text-[#425149] shadow-sm"
          >
            <MoreHorizontal size={17} />
          </button>

          {menuOpen && (
            <div className="absolute right-0 z-10 mt-2 w-32 overflow-hidden rounded-xl border border-[#e0e6e2] bg-white p-1 shadow-xl">
              <button
                onClick={() => {
                  setMenuOpen(false);
                  onEdit();
                }}
                className="flex w-full items-center gap-2 rounded-lg px-2.5 py-2 text-xs font-semibold hover:bg-[#f3f6f4]"
              >
                <Edit3 size={14} />
                Edit
              </button>

              <button
                onClick={() => {
                  setMenuOpen(false);
                  onDelete();
                }}
                className="flex w-full items-center gap-2 rounded-lg px-2.5 py-2 text-xs font-semibold text-[#a34e40] hover:bg-[#fff4f2]"
              >
                <Trash2 size={14} />
                Delete
              </button>
            </div>
          )}
        </div>
      </div>

      <div className="p-4">
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <p className="text-[10px] font-bold uppercase tracking-[0.12em] text-[#849089]">
              {categoryName}
            </p>

            <h3 className="mt-1 truncate text-base font-semibold">
              {item.name}
            </h3>
          </div>

          <p className="shrink-0 text-base font-bold text-[#163f2d]">
            ₹{Number(item.price).toFixed(2)}
          </p>
        </div>

        <p className="mt-2 min-h-10 text-xs leading-5 text-[#7a8780]">
          {item.description ||
            "Freshly prepared in our kitchen."}
        </p>

        <div className="mt-4 flex items-center justify-between border-t border-[#edf0ee] pt-3">
          <div>
            <p className="text-[10px] font-semibold uppercase tracking-[0.1em] text-[#98a29d]">
              Tax
            </p>

            <p className="mt-0.5 text-xs font-semibold text-[#5e6b64]">
              {Number(item.tax_rate).toFixed(2)}%
            </p>
          </div>

          <button
            onClick={onToggle}
            className="flex items-center gap-2"
            aria-label={`Toggle ${item.name} availability`}
          >
            <span
              className={`text-xs font-semibold ${
                item.is_available
                  ? "text-[#3d7056]"
                  : "text-[#8b9690]"
              }`}
            >
              {item.is_available
                ? "Available"
                : "Unavailable"}
            </span>

            <span
              className={`relative h-6 w-11 rounded-full p-1 transition ${
                item.is_available
                  ? "bg-[#1f6847]"
                  : "bg-[#cbd3ce]"
              }`}
            >
              <span
                className={`block h-4 w-4 rounded-full bg-white shadow-sm transition ${
                  item.is_available
                    ? "translate-x-5"
                    : "translate-x-0"
                }`}
              />
            </span>
          </button>
        </div>
      </div>
    </article>
  );
}

/* ========================================================================== */
/* Item Modal                                                                 */
/* ========================================================================== */

function ItemModal({
  item,
  categories,
  saving,
  onClose,
  onSave,
}: {
  item: MenuItem | null;
  categories: MenuCategory[];
  saving: boolean;
  onClose: () => void;
  onSave: (form: MenuItemForm) => void;
}) {
  const [name, setName] = useState(
    item?.name ?? "",
  );

  const [description, setDescription] =
    useState(item?.description ?? "");

  const [categoryId, setCategoryId] =
    useState(item?.category_id ?? categories[0]?.id ?? "");

  const [price, setPrice] = useState(
    item ? String(item.price) : "",
  );

  const [taxRate, setTaxRate] = useState(
    item ? String(item.tax_rate) : "5",
  );

  const [type, setType] = useState<FoodType>(
    item?.item_type === "non_veg"
      ? "Non-Veg"
      : "Veg",
  );

  const [available, setAvailable] =
    useState(item?.is_available ?? true);

  const [popular, setPopular] =
    useState(item?.is_popular ?? false);

  const save = () => {
    onSave({
      name,
      description,
      category_id: categoryId,
      price,
      tax_rate: taxRate,
      item_type: type,
      is_available: available,
      is_popular: popular,
    });
  };

  return (
    <ModalShell
      title={
        item ? "Edit Menu Item" : "Add Menu Item"
      }
      onClose={onClose}
    >
      <div className="space-y-4">
        <div className="flex h-28 items-center justify-center rounded-xl border border-dashed border-[#cbd7d0] bg-[#f7faf8] text-center">
          <div>
            <ImagePlus
              className="mx-auto mb-1.5 text-[#7d8d84]"
              size={24}
            />

            <p className="text-xs font-semibold text-[#65736c]">
              Add item image
            </p>

            <p className="mt-0.5 text-[10px] text-[#98a29d]">
              JPG or PNG
            </p>
          </div>
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Item name">
            <input
              value={name}
              onChange={(event) =>
                setName(event.target.value)
              }
              placeholder="e.g. Paneer Tikka"
              className={inputClass}
            />
          </Field>

          <Field label="Category">
            <select
              value={categoryId}
              onChange={(event) =>
                setCategoryId(event.target.value)
              }
              className={inputClass}
            >
              <option value="">
                Select category
              </option>

              {categories.map((category) => (
                <option
                  key={category.id}
                  value={category.id}
                >
                  {category.name}
                </option>
              ))}
            </select>
          </Field>
        </div>

        <Field label="Description">
          <textarea
            value={description}
            onChange={(event) =>
              setDescription(event.target.value)
            }
            rows={3}
            placeholder="Describe the item..."
            className="w-full resize-none rounded-xl border border-[#dce4df] px-3 py-2.5 text-sm outline-none focus:border-[#789a89] focus:ring-2 focus:ring-[#deebe3]"
          />
        </Field>

        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Price">
            <input
              type="number"
              min="0"
              step="0.01"
              value={price}
              onChange={(event) =>
                setPrice(event.target.value)
              }
              placeholder="0.00"
              className={inputClass}
            />
          </Field>

          <Field label="Tax Rate">
            <input
              type="number"
              min="0"
              step="0.01"
              value={taxRate}
              onChange={(event) =>
                setTaxRate(event.target.value)
              }
              placeholder="5"
              className={inputClass}
            />
          </Field>
        </div>

        <Field label="Food type">
          <select
            value={type}
            onChange={(event) =>
              setType(
                event.target.value as FoodType,
              )
            }
            className={inputClass}
          >
            <option value="Veg">Veg</option>
            <option value="Non-Veg">
              Non-Veg
            </option>
          </select>
        </Field>

        <ToggleRow
          title="Available on POS"
          description="Customers can order this item when enabled."
          enabled={available}
          onClick={() =>
            setAvailable((value) => !value)
          }
        />

        <ToggleRow
          title="Mark as popular"
          description="Highlight this item as a popular choice."
          enabled={popular}
          onClick={() =>
            setPopular((value) => !value)
          }
        />

        <div className="flex justify-end gap-2 border-t border-[#edf0ee] pt-4">
          <button
            onClick={onClose}
            disabled={saving}
            className="h-10 rounded-xl border border-[#dce4df] px-4 text-sm font-semibold disabled:opacity-50"
          >
            Cancel
          </button>

          <button
            onClick={save}
            disabled={saving}
            className="h-10 rounded-xl bg-[#123d2b] px-5 text-sm font-semibold text-white disabled:cursor-not-allowed disabled:opacity-60"
          >
            {saving
              ? "Saving..."
              : item
                ? "Save Changes"
                : "Create Item"}
          </button>
        </div>
      </div>
    </ModalShell>
  );
}

/* ========================================================================== */
/* Toggle                                                                     */
/* ========================================================================== */

function ToggleRow({
  title,
  description,
  enabled,
  onClick,
}: {
  title: string;
  description: string;
  enabled: boolean;
  onClick: () => void;
}) {
  return (
    <button
      onClick={onClick}
      className="flex w-full items-center justify-between rounded-xl border border-[#e0e7e2] bg-[#f8faf8] p-3"
    >
      <div className="text-left">
        <p className="text-sm font-semibold">
          {title}
        </p>

        <p className="text-xs text-[#849089]">
          {description}
        </p>
      </div>

      <span
        className={`relative h-6 w-11 rounded-full p-1 ${
          enabled
            ? "bg-[#1f6847]"
            : "bg-[#cbd3ce]"
        }`}
      >
        <span
          className={`block h-4 w-4 rounded-full bg-white shadow-sm transition ${
            enabled
              ? "translate-x-5"
              : "translate-x-0"
          }`}
        />
      </span>
    </button>
  );
}

/* ========================================================================== */
/* Modal Shell                                                                */
/* ========================================================================== */

function ModalShell({
  title,
  children,
  onClose,
}: {
  title: string;
  children: React.ReactNode;
  onClose: () => void;
}) {
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#10251b]/45 p-4 backdrop-blur-sm">
      <div className="max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-2xl border border-white/50 bg-white p-5 shadow-2xl">
        <div className="mb-5 flex items-center justify-between">
          <h2 className="text-xl font-semibold tracking-[-0.03em]">
            {title}
          </h2>

          <button
            onClick={onClose}
            className="rounded-lg p-2 text-[#718078] hover:bg-[#f2f5f3]"
          >
            <X size={18} />
          </button>
        </div>

        {children}
      </div>
    </div>
  );
}

/* ========================================================================== */
/* Field                                                                      */
/* ========================================================================== */

function Field({
  label,
  children,
}: {
  label: string;
  children: React.ReactNode;
}) {
  return (
    <label className="block">
      <span className="mb-1.5 block text-xs font-bold uppercase tracking-[0.08em] text-[#65736c]">
        {label}
      </span>

      {children}
    </label>
  );
}

/* ========================================================================== */
/* Skeleton                                                                   */
/* ========================================================================== */

function MenuSkeleton() {
  return (
    <div className="overflow-hidden rounded-2xl border border-[#e1e7e3] bg-white">
      <div className="h-44 animate-pulse bg-[#e9eeeb]" />

      <div className="space-y-3 p-4">
        <div className="h-3 w-20 animate-pulse rounded bg-[#edf1ee]" />
        <div className="h-5 w-36 animate-pulse rounded bg-[#edf1ee]" />
        <div className="h-10 animate-pulse rounded bg-[#edf1ee]" />

        <div className="border-t border-[#edf0ee] pt-3">
          <div className="h-5 w-full animate-pulse rounded bg-[#edf1ee]" />
        </div>
      </div>
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/* Input                                                                      */
/* -------------------------------------------------------------------------- */

const inputClass =
  "h-11 w-full rounded-xl border border-[#dce4df] bg-white px-3 text-sm outline-none focus:border-[#789a89] focus:ring-2 focus:ring-[#deebe3]";