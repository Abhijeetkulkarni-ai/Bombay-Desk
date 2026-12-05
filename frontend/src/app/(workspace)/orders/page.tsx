
"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  createMenuCategory,
  createMenuItem,
  deleteMenuItem,
  getMenu,
  updateMenuItem,
  type CreateMenuItemInput,
} from "@/lib/api/menu";
import { createClient } from "@/lib/supabase/client";

import MenuHeader from "@/components/menu/MenuHeader";
import MenuError from "@/components/menu/MenuError";
import MenuStats from "@/components/menu/MenuStats";
import MenuCategories from "@/components/menu/MenuCategories";
import MenuToolbar from "@/components/menu/MenuToolbar";
import MenuItemGrid from "@/components/menu/MenuItemGrid";
import MenuItemModal from "@/components/menu/MenuItemModal";
import MenuCategoryModal from "@/components/menu/MenuCategoryModal";

import type {
  AvailabilityFilter,
  MenuCategory,
  MenuItem,
  MenuItemForm,
} from "@/lib/menu/types";

import { getErrorMessage } from "@/lib/menu/utils";

const MENU_IMAGE_BUCKET = "menu-images";
const MENU_IMAGE_CACHE_SECONDS = "31536000";
const MAX_IMAGE_SIZE = 5 * 1024 * 1024;

const IMAGE_EXTENSIONS: Record<string, string> = {
  "image/jpeg": "jpg",
  "image/png": "png",
  "image/webp": "webp",
};

export default function MenuPage() {
  const [categories, setCategories] = useState<MenuCategory[]>([]);
  const [items, setItems] = useState<MenuItem[]>([]);
  const [selectedCategory, setSelectedCategory] = useState("all");
  const [search, setSearch] = useState("");
  const [availability, setAvailability] = useState<AvailabilityFilter>("all");

  const [showItemModal, setShowItemModal] = useState(false);
  const [showCategoryModal, setShowCategoryModal] = useState(false);
  const [editingItem, setEditingItem] = useState<MenuItem | null>(null);
  const [newCategory, setNewCategory] = useState("");

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  const [activeBranchId, setActiveBranchId] = useState<string | null>(null);
  const [branchReady, setBranchReady] = useState(false);

  const menuRequestIdRef = useRef(0);
  const activeBranchRef = useRef<string | null>(null);
  const mountedRef = useRef(false);

  const mutationRequestIdRef = useRef(0);
  const mutationInFlightRef = useRef(false);

  const beginMutation = () => {
    if (mutationInFlightRef.current) return null;

    mutationInFlightRef.current = true;
    const mutationId = ++mutationRequestIdRef.current;
    setSaving(true);

    return mutationId;
  };

  const isCurrentMutation = (mutationId: number, branchId: string) => {
    return (
      mutationId === mutationRequestIdRef.current &&
      activeBranchRef.current === branchId &&
      window.localStorage.getItem("active_branch_id") === branchId
    );
  };

  const finishMutation = (mutationId: number) => {
    if (mutationId !== mutationRequestIdRef.current) return;

    mutationInFlightRef.current = false;
    setSaving(false);
  };

  const uploadMenuImage = async (
    file: File,
    branchId: string
  ): Promise<string> => {
    const extension = IMAGE_EXTENSIONS[file.type];

    if (!extension) {
      throw new Error("Choose a JPG, PNG, or WebP image.");
    }

    if (file.size > MAX_IMAGE_SIZE) {
      throw new Error("Image must be 5 MB or smaller.");
    }

    const supabase = createClient();
    const uniqueFileName = `${crypto.randomUUID()}.${extension}`;
    const filePath = `${branchId}/${uniqueFileName}`;

    const { error: uploadError } = await supabase.storage
      .from(MENU_IMAGE_BUCKET)
      .upload(filePath, file, {
        cacheControl: MENU_IMAGE_CACHE_SECONDS,
        contentType: file.type,
        upsert: false,
      });

    if (uploadError) {
      throw new Error(`Image upload failed: ${uploadError.message}`);
    }

    const {
      data: { publicUrl },
    } = supabase.storage
      .from(MENU_IMAGE_BUCKET)
      .getPublicUrl(filePath);

    return publicUrl;
  };

  useEffect(() => {
    mountedRef.current = true;

    const resolveBranch = () => {
      const branchId = window.localStorage.getItem("active_branch_id");

      activeBranchRef.current = branchId;
      setActiveBranchId(branchId);
      setBranchReady(Boolean(branchId));
      setLoading(Boolean(branchId));
    };

    resolveBranch();

    const switchBranch = (branchId: string | null) => {
      menuRequestIdRef.current += 1;
      mutationRequestIdRef.current += 1;
      mutationInFlightRef.current = false;

      activeBranchRef.current = branchId;

      setBranchReady(false);
      setActiveBranchId(branchId);
      setCategories([]);
      setItems([]);
      setSelectedCategory("all");
      setSearch("");
      setAvailability("all");
      setError("");
      setShowItemModal(false);
      setShowCategoryModal(false);
      setEditingItem(null);
      setNewCategory("");
      setSaving(false);
      setLoading(Boolean(branchId));

      if (!branchId) {
        setLoading(false);
        return;
      }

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
      const customEvent = event as CustomEvent<{ branchId?: string }>;

      const branchId =
        customEvent.detail?.branchId ??
        window.localStorage.getItem("active_branch_id");

      switchBranch(branchId ?? null);
    };

    const handleStorage = (event: StorageEvent) => {
      if (event.key === "active_branch_id") {
        switchBranch(event.newValue);
      }
    };

    window.addEventListener("branch-changed", handleBranchChange);
    window.addEventListener("storage", handleStorage);

    return () => {
      mountedRef.current = false;
      menuRequestIdRef.current += 1;
      mutationRequestIdRef.current += 1;

      window.removeEventListener("branch-changed", handleBranchChange);
      window.removeEventListener("storage", handleStorage);
    };
  }, []);

  const loadMenu = useCallback(
    async (requestedBranchId?: string) => {
      const branchId =
        requestedBranchId ?? activeBranchRef.current ?? activeBranchId;

      if (!branchReady || !branchId) return;

      const requestId = ++menuRequestIdRef.current;

      try {
        setLoading(true);
        setError("");

        const response = await getMenu(branchId);

        if (requestId !== menuRequestIdRef.current) return;

        const currentBranchId =
          window.localStorage.getItem("active_branch_id");

        if (
          currentBranchId !== branchId ||
          activeBranchRef.current !== branchId
        ) {
          return;
        }

        if (response.branch?.id && response.branch.id !== branchId) {
          console.warn("Ignoring menu response for wrong branch:", {
            requested: branchId,
            received: response.branch.id,
          });
          return;
        }

        setCategories(response.categories ?? []);
        setItems(response.items ?? []);
      } catch (err) {
        if (requestId !== menuRequestIdRef.current) return;

        console.error("Failed to load menu:", err);
        setError(getErrorMessage(err, "Unable to load your menu."));
      } finally {
        if (requestId === menuRequestIdRef.current) {
          setLoading(false);
        }
      }
    },
    [activeBranchId, branchReady]
  );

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

  const filteredItems = useMemo(() => {
    const query = search.toLowerCase().trim();

    return items.filter((item) => {
      const categoryName =
        categories.find((category) => category.id === item.category_id)?.name ??
        "";

      const matchesCategory =
        selectedCategory === "all" ||
        item.category_id === selectedCategory;

      const matchesSearch =
        !query ||
        item.name.toLowerCase().includes(query) ||
        (item.description ?? "").toLowerCase().includes(query) ||
        categoryName.toLowerCase().includes(query);

      const matchesAvailability =
        availability === "all" ||
        (availability === "available"
          ? item.is_available
          : !item.is_available);

      return (
        matchesCategory &&
        matchesSearch &&
        matchesAvailability
      );
    });
  }, [items, categories, search, selectedCategory, availability]);

  const itemCounts = useMemo(
    () =>
      items.reduce<Record<string, number>>((counts, item) => {
        if (!item.category_id) return counts;

        counts[item.category_id] = (counts[item.category_id] ?? 0) + 1;
        return counts;
      }, {}),
    [items],
  );

  const stats = useMemo(
    () => [
      {
        label: "Total Items",
        value: items.length,
        detail: "Across all categories",
      },
      {
        label: "Available",
        value: items.filter((item) => item.is_available).length,
        detail: "Currently visible on POS",
      },
      {
        label: "Popular Items",
        value: items.filter((item) => item.is_popular).length,
        detail: "Marked as popular",
      },
      {
        label: "Categories",
        value: categories.length,
        detail: "Organized menu sections",
      },
    ],
    [items, categories]
  );

  const addCategory = async () => {
    const name = newCategory.trim();
    const branchId = activeBranchRef.current ?? activeBranchId;

    if (!branchId) {
      setError("Please select a branch first.");
      return;
    }

    if (!name) return;

    const mutationId = beginMutation();
    if (mutationId === null) return;

    try {
      setError("");

      await createMenuCategory({ name }, branchId);

      if (!isCurrentMutation(mutationId, branchId)) return;

      setNewCategory("");
      setShowCategoryModal(false);

      await loadMenu(branchId);
    } catch (err) {
      if (!isCurrentMutation(mutationId, branchId)) return;

      console.error("Failed to create category:", err);
      setError(getErrorMessage(err, "Unable to create category."));
    } finally {
      finishMutation(mutationId);
    }
  };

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
    const branchId = activeBranchRef.current ?? activeBranchId;

    if (!branchId) {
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

    const mutationId = beginMutation();
    if (mutationId === null) return;

    try {
      setError("");

      let imageUrl = editingItem?.image_url ?? null;

      if (form.image_file) {
        imageUrl = await uploadMenuImage(form.image_file, branchId);
      } else if (!imageUrl && editingItem?.image_url) {
        imageUrl = editingItem.image_url;
      }

      if (!isCurrentMutation(mutationId, branchId)) return;

      const payload: CreateMenuItemInput = {
        name: form.name.trim(),
        description:
          form.description.trim() ||
          "Freshly prepared in our kitchen.",
        category_id: form.category_id,
        price,
        tax_rate: taxRate,
        item_type: form.item_type === "Veg" ? "veg" : "non_veg",
        is_available: form.is_available,
        is_popular: form.is_popular,
        image_url: imageUrl,
      };

      if (editingItem) {
        await updateMenuItem(editingItem.id, payload, branchId);
      } else {
        await createMenuItem(payload, branchId);
      }

      if (!isCurrentMutation(mutationId, branchId)) return;

      setShowItemModal(false);
      setEditingItem(null);

      await loadMenu(branchId);
    } catch (err) {
      if (!isCurrentMutation(mutationId, branchId)) return;

      console.error("Failed to save menu item:", err);
      setError(getErrorMessage(err, "Unable to save menu item."));
    } finally {
      finishMutation(mutationId);
    }
  };

  const toggleAvailability = async (item: MenuItem) => {
    const branchId = activeBranchRef.current ?? activeBranchId;

    if (!branchId) {
      setError("Please select a branch first.");
      return;
    }

    const mutationId = beginMutation();
    if (mutationId === null) return;

    try {
      setError("");

      await updateMenuItem(
        item.id,
        { is_available: !item.is_available },
        branchId
      );

      if (!isCurrentMutation(mutationId, branchId)) return;

      setItems((current) =>
        current.map((existing) =>
          existing.id === item.id
            ? {
              ...existing,
              is_available: !existing.is_available,
            }
            : existing
        )
      );
    } catch (err) {
      if (!isCurrentMutation(mutationId, branchId)) return;

      console.error("Failed to update availability:", err);
      setError(getErrorMessage(err, "Unable to update availability."));
    } finally {
      finishMutation(mutationId);
    }
  };

  const handleDelete = async (item: MenuItem) => {
    const branchId = activeBranchRef.current ?? activeBranchId;

    if (!branchId) {
      setError("Please select a branch first.");
      return;
    }

    if (!window.confirm(`Delete "${item.name}" from the menu?`)) return;

    const mutationId = beginMutation();
    if (mutationId === null) return;

    try {
      setError("");

      await deleteMenuItem(item.id, branchId);

      if (!isCurrentMutation(mutationId, branchId)) return;

      setItems((current) =>
        current.filter((existing) => existing.id !== item.id)
      );
    } catch (err) {
      if (!isCurrentMutation(mutationId, branchId)) return;

      console.error("Failed to delete item:", err);
      setError(getErrorMessage(err, "Unable to delete menu item."));
    } finally {
      finishMutation(mutationId);
    }
  };

  const closeItemModal = () => {
    if (!saving) {
      setShowItemModal(false);
      setEditingItem(null);
    }
  };

  const closeCategoryModal = () => {
    if (!saving) {
      setShowCategoryModal(false);
    }
  };

  const selectedCategoryName =
    selectedCategory === "all"
      ? "All Items"
      : categories.find((category) => category.id === selectedCategory)?.name ??
      "Menu";

  return (
    <main className="min-h-screen bg-[#fbfaf6] text-[#30372e]">
      <div className="mx-auto max-w-[1600px] p-4 md:p-6 lg:p-7">
        <MenuHeader
          branchActive={Boolean(activeBranchId)}
          canAddCategory={branchReady && !saving}
          canAddItem={branchReady && !loading && !saving}
          onAddCategory={() => setShowCategoryModal(true)}
          onAddItem={openCreateItem}
        />

        <MenuError
          message={error}
          onDismiss={() => setError("")}
        />

        {!activeBranchId && (
          <div className="mb-5 rounded-xl border border-[#e0e7e2] bg-white px-4 py-3 text-sm text-[#849089]">
            Select an active branch to load its menu.
          </div>
        )}

        <MenuStats stats={stats} loading={loading} />

        <div className="mt-5 grid grid-cols-1 gap-5 xl:grid-cols-[230px_minmax(0,1fr)]">
          <MenuCategories
            categories={categories}
            itemCounts={itemCounts}
            totalItems={items.length}
            selectedCategory={selectedCategory}
            onSelect={setSelectedCategory}
            onAddCategory={() => setShowCategoryModal(true)}
            disabled={!branchReady || saving}
          />

          <section className="min-w-0">
            <MenuToolbar
              search={search}
              onSearchChange={setSearch}
              availability={availability}
              onAvailabilityChange={setAvailability}
              disabled={!branchReady || saving}
            />

            <div className="mb-4 mt-5 flex items-center justify-between gap-3">
              <div className="min-w-0">
                <h2 className="text-base font-semibold tracking-tight text-[#30372e]">
                  {selectedCategoryName}
                </h2>
                <p className="mt-1 text-xs text-[#849089]">
                  {filteredItems.length} menu{" "}
                  {filteredItems.length === 1 ? "item" : "items"}
                </p>
              </div>
            </div>

            <MenuItemGrid
              items={filteredItems}
              categories={categories}
              loading={loading}
              search={search}
              branchId={activeBranchId}
              onEdit={openEditItem}
              onDelete={(item) => void handleDelete(item)}
              onToggleAvailability={(item) =>
                void toggleAvailability(item)
              }
              onAddItem={openCreateItem}
              actionsDisabled={saving || !branchReady}
            />
          </section>
        </div>
      </div>

      {showItemModal && (
        <MenuItemModal
          item={editingItem}
          categories={categories}
          saving={saving}
          onClose={closeItemModal}
          onSave={(form) => void saveItem(form)}
        />
      )}

      {showCategoryModal && (
        <MenuCategoryModal
          value={newCategory}
          saving={saving}
          onChange={setNewCategory}
          onClose={closeCategoryModal}
          onSubmit={() => void addCategory()}
        />
      )}
    </main>
  );
}
