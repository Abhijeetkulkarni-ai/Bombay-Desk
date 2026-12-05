
"use client";

import { useCallback, useEffect, useMemo, useState } from "react";

import {
  createTable,
  deleteTable,
  getCurrentBranch,
  getTables,
  startTableOrder,
  updateTable,
  updateTableLayout,
  updateTableStatus,
  type RestaurantBranch,
  type RestaurantTable,
  type TableStatus,
} from "@/lib/api/tables";

import type {
  FloorTableLayout,
  TableCounts,
  TableFilter,
  TableForm,
  ModalMode,
} from "@/lib/tables/types";

import {
  getStatusLabel,
  normalizeCapacity,
} from "@/lib/tables/utils";

const EMPTY_FORM: TableForm = {
  table_number: "",
  capacity: 4,
  status: "available",
};

export function useTables() {
  const [tables, setTables] = useState<RestaurantTable[]>([]);
  const [branch, setBranch] = useState<RestaurantBranch | null>(null);
  const [branchId, setBranchId] = useState<string | null>(null);

  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [saving, setSaving] = useState(false);

  const [actionLoading, setActionLoading] = useState<string | null>(null);
  const [layoutSavingId, setLayoutSavingId] = useState<string | null>(null);

  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  const [filter, setFilter] = useState<TableFilter>("all");
  const [search, setSearch] = useState("");

  const [selectedTable, setSelectedTable] =
    useState<RestaurantTable | null>(null);

  const [modalMode, setModalMode] = useState<ModalMode>(null);
  const [form, setForm] = useState<TableForm>(EMPTY_FORM);
  const [showMenu, setShowMenu] = useState<string | null>(null);

  const loadTables = useCallback(async (showRefreshLoader = false) => {
    try {
      if (showRefreshLoader) {
        setRefreshing(true);
      } else {
        setLoading(true);
      }

      setError(null);

      const storedId = window.localStorage.getItem("active_branch_id");
      let resolvedId = storedId;
      let resolvedBranch: RestaurantBranch | null = null;

      if (!resolvedId) {
        resolvedBranch = await getCurrentBranch();
        resolvedId = resolvedBranch?.id ?? null;
      }

      if (!resolvedId) {
        setBranch(null);
        setBranchId(null);
        setTables([]);
        setSelectedTable(null);
        return;
      }

      setBranchId(resolvedId);

      if (!resolvedBranch) {
        const fallback = await getCurrentBranch();

        if (fallback?.id === resolvedId) {
          resolvedBranch = fallback;
        }
      }

      setBranch(resolvedBranch);

      const result = await getTables(resolvedId);

      setTables(result);

      setSelectedTable((current) =>
        current
          ? result.find((table) => table.id === current.id) ?? null
          : null,
      );
    } catch (err) {
      console.error("Failed to load tables:", err);

      setError(
        err instanceof Error ? err.message : "Failed to load tables.",
      );

      setTables([]);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    void loadTables();
  }, [loadTables]);

  useEffect(() => {
    const onStorage = (event: StorageEvent) => {
      if (event.key === "active_branch_id") {
        void loadTables(true);
      }
    };

    const onBranchChanged = () => {
      void loadTables(true);
    };

    window.addEventListener("storage", onStorage);
    window.addEventListener("branch-changed", onBranchChanged);

    return () => {
      window.removeEventListener("storage", onStorage);
      window.removeEventListener("branch-changed", onBranchChanged);
    };
  }, [loadTables]);

  useEffect(() => {
    if (!success) return;

    const timer = window.setTimeout(() => {
      setSuccess(null);
    }, 3500);

    return () => window.clearTimeout(timer);
  }, [success]);

  const filteredTables = useMemo(() => {
    const query = search.trim().toLowerCase();

    return tables
      .filter((table) => {
        if (filter !== "all" && table.status !== filter) {
          return false;
        }

        if (!query) return true;

        return (
          table.table_number.toLowerCase().includes(query) ||
          String(table.capacity).includes(query) ||
          getStatusLabel(table.status).toLowerCase().includes(query)
        );
      })
      .sort((a, b) =>
        a.table_number.localeCompare(b.table_number, undefined, {
          numeric: true,
          sensitivity: "base",
        }),
      );
  }, [tables, filter, search]);

  const counts = useMemo<TableCounts>(
    () => ({
      total: tables.length,
      available: tables.filter((t) => t.status === "available").length,
      occupied: tables.filter((t) => t.status === "occupied").length,
      reserved: tables.filter((t) => t.status === "reserved").length,
      cleaning: tables.filter((t) => t.status === "cleaning").length,
      outOfService: tables.filter((t) => t.status === "out_of_service").length,
    }),
    [tables],
  );

  const openCreateModal = () => {
    if (!branchId) {
      setError("No active branch is available.");
      return;
    }

    setError(null);
    setForm(EMPTY_FORM);
    setSelectedTable(null);
    setModalMode("create");
  };

  const openEditModal = (table: RestaurantTable) => {
    setError(null);
    setSelectedTable(table);

    setForm({
      table_number: table.table_number,
      capacity: table.capacity,
      status: table.status,
    });

    setModalMode("edit");
    setShowMenu(null);
  };

  const closeModal = () => {
    if (saving) return;

    setModalMode(null);
    setSelectedTable(null);
  };

  const handleCreate = async () => {
    if (!branchId) {
      setError("No active branch is selected.");
      return;
    }

    const tableNumber = form.table_number.trim();

    if (!tableNumber) {
      setError("Please enter a table number.");
      return;
    }

    try {
      setSaving(true);
      setError(null);

      const created = await createTable({
        branch_id: branchId,
        table_number: tableNumber,
        capacity: normalizeCapacity(form.capacity),
        status: form.status,
      });

      setTables((current) => [...current, created]);
      setModalMode(null);
      setSelectedTable(null);

      setSuccess(`${created.table_number} created successfully.`);
    } catch (err) {
      console.error("Create table error:", err);

      setError(
        err instanceof Error ? err.message : "Failed to create table.",
      );
    } finally {
      setSaving(false);
    }
  };

  const handleUpdate = async () => {
    if (!selectedTable) return;

    const tableNumber = form.table_number.trim();

    if (!tableNumber) {
      setError("Please enter a table number.");
      return;
    }

    try {
      setSaving(true);
      setError(null);

      const updated = await updateTable(selectedTable.id, {
        table_number: tableNumber,
        capacity: normalizeCapacity(form.capacity),
        status: form.status,
      });

      setTables((current) =>
        current.map((table) =>
          table.id === updated.id ? updated : table,
        ),
      );

      setSelectedTable(updated);
      setModalMode(null);

      setSuccess(`${updated.table_number} updated successfully.`);
    } catch (err) {
      console.error("Update table error:", err);

      setError(
        err instanceof Error ? err.message : "Failed to update table.",
      );
    } finally {
      setSaving(false);
    }
  };

  // Save the final layout after a table is moved or resized.
  const handleLayoutChange = async (
    table: RestaurantTable,
    layout: FloorTableLayout,
  ) => {
    try {
      setLayoutSavingId(table.id);
      setError(null);

      const updated = await updateTableLayout(table.id, layout);

      setTables((current) =>
        current.map((item) =>
          item.id === updated.id ? updated : item,
        ),
      );

      setSelectedTable((current) =>
        current?.id === updated.id ? updated : current,
      );
    } catch (err) {
      console.error("Save table layout error:", err);

      setError(
        err instanceof Error
          ? err.message
          : `Failed to save ${table.table_number} layout.`,
      );

      // Reload server state so the canvas does not retain an unsaved layout.
      await loadTables(true);
    } finally {
      setLayoutSavingId(null);
    }
  };

  const handleStatusChange = async (
    table: RestaurantTable,
    status: TableStatus,
  ) => {
    try {
      setActionLoading(table.id);
      setError(null);
      setShowMenu(null);

      const updated = await updateTableStatus(table.id, status);

      setTables((current) =>
        current.map((item) =>
          item.id === updated.id ? updated : item,
        ),
      );

      setSelectedTable((current) =>
        current?.id === updated.id ? updated : current,
      );

      setSuccess(
        `${updated.table_number} is now ${getStatusLabel(updated.status).toLowerCase()}.`,
      );
    } catch (err) {
      console.error("Update status error:", err);

      setError(
        err instanceof Error ? err.message : "Failed to update table status.",
      );
    } finally {
      setActionLoading(null);
    }
  };

  const handleStartOrder = async (table: RestaurantTable) => {
    if (table.status === "occupied") {
      setSelectedTable(table);
      return;
    }

    try {
      setActionLoading(table.id);
      setError(null);
      setShowMenu(null);

      const result = await startTableOrder(table.id);

      setTables((current) =>
        current.map((item) =>
          item.id === result.table.id ? result.table : item,
        ),
      );

      setSelectedTable(result.table);

      setSuccess(
        `Order #${result.order.order_number} started for ${result.table.table_number}.`,
      );
    } catch (err) {
      console.error("Start order error:", err);

      setError(
        err instanceof Error ? err.message : "Failed to start table order.",
      );
    } finally {
      setActionLoading(null);
    }
  };

  const handleDelete = async (table: RestaurantTable) => {
    setShowMenu(null);

    if (
      !window.confirm(
        `Delete ${table.table_number}? This action cannot be undone.`,
      )
    ) {
      return;
    }

    try {
      setActionLoading(table.id);
      setError(null);

      await deleteTable(table.id);

      setTables((current) =>
        current.filter((item) => item.id !== table.id),
      );

      setSelectedTable((current) =>
        current?.id === table.id ? null : current,
      );

      setSuccess(`${table.table_number} deleted successfully.`);
    } catch (err) {
      console.error("Delete table error:", err);

      setError(
        err instanceof Error ? err.message : "Failed to delete table.",
      );
    } finally {
      setActionLoading(null);
    }
  };

  return {
    tables,
    filteredTables,
    branch,
    branchId,
    loading,
    refreshing,
    saving,
    actionLoading,
    layoutSavingId,
    error,
    success,
    filter,
    setFilter,
    search,
    setSearch,
    selectedTable,
    setSelectedTable,
    modalMode,
    form,
    setForm,
    showMenu,
    setShowMenu,
    counts,
    loadTables,
    openCreateModal,
    openEditModal,
    closeModal,
    handleCreate,
    handleUpdate,
    handleLayoutChange,
    handleStatusChange,
    handleStartOrder,
    handleDelete,
    setError,
    setSuccess,
  };
}
