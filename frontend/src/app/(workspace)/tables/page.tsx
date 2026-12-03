"use client";

import Link from "next/link";
import {
  Armchair,
  CalendarClock,
  Check,
  ChevronDown,
  Edit3,
  MoreHorizontal,
  Plus,
  RefreshCw,
  Search,
  Sparkles,
  Trash2,
  Users,
  Utensils,
  X,
} from "lucide-react";
import {
  useCallback,
  useEffect,
  useMemo,
  useState,
} from "react";

import {
  createTable,
  deleteTable,
  getCurrentBranch,
  getTables,
  startTableOrder,
  updateTable,
  updateTableStatus,
  type RestaurantBranch,
  type RestaurantTable,
  type TableStatus,
} from "@/lib/api/tables";

/* -------------------------------------------------------------------------- */
/* Types                                                                      */
/* -------------------------------------------------------------------------- */

type TableFilter =
  | "all"
  | "available"
  | "occupied"
  | "reserved"
  | "cleaning"
  | "out_of_service";

type ModalMode =
  | "create"
  | "edit"
  | null;

type TableForm = {
  table_number: string;
  capacity: number;
  status: TableStatus;
};

/* -------------------------------------------------------------------------- */
/* Constants                                                                  */
/* -------------------------------------------------------------------------- */

const STATUS_OPTIONS: {
  value: TableStatus;
  label: string;
}[] = [
  {
    value: "available",
    label: "Available",
  },
  {
    value: "occupied",
    label: "Occupied",
  },
  {
    value: "reserved",
    label: "Reserved",
  },
  {
    value: "cleaning",
    label: "Cleaning",
  },
  {
    value: "out_of_service",
    label: "Out of service",
  },
];

const FILTER_OPTIONS: {
  value: TableFilter;
  label: string;
}[] = [
  {
    value: "all",
    label: "All tables",
  },
  {
    value: "available",
    label: "Available",
  },
  {
    value: "occupied",
    label: "Occupied",
  },
  {
    value: "reserved",
    label: "Reserved",
  },
  {
    value: "cleaning",
    label: "Cleaning",
  },
  {
    value: "out_of_service",
    label: "Out of service",
  },
];

/* -------------------------------------------------------------------------- */
/* Helpers                                                                    */
/* -------------------------------------------------------------------------- */

function getStatusLabel(
  status: string,
) {
  switch (status) {
    case "available":
      return "Available";

    case "occupied":
      return "Occupied";

    case "reserved":
      return "Reserved";

    case "cleaning":
      return "Cleaning";

    case "out_of_service":
      return "Out of service";

    default:
      return status;
  }
}

function getStatusClasses(
  status: string,
) {
  switch (status) {
    case "available":
      return {
        badge:
          "border-emerald-200 bg-emerald-50 text-emerald-700",
        dot:
          "bg-emerald-500",
        card:
          "border-emerald-100 hover:border-emerald-300",
        icon:
          "bg-emerald-50 text-emerald-600",
      };

    case "occupied":
      return {
        badge:
          "border-rose-200 bg-rose-50 text-rose-700",
        dot:
          "bg-rose-500",
        card:
          "border-rose-100 hover:border-rose-300",
        icon:
          "bg-rose-50 text-rose-600",
      };

    case "reserved":
      return {
        badge:
          "border-amber-200 bg-amber-50 text-amber-700",
        dot:
          "bg-amber-500",
        card:
          "border-amber-100 hover:border-amber-300",
        icon:
          "bg-amber-50 text-amber-600",
      };

    case "cleaning":
      return {
        badge:
          "border-violet-200 bg-violet-50 text-violet-700",
        dot:
          "bg-violet-500",
        card:
          "border-violet-100 hover:border-violet-300",
        icon:
          "bg-violet-50 text-violet-600",
      };

    case "out_of_service":
      return {
        badge:
          "border-slate-200 bg-slate-100 text-slate-600",
        dot:
          "bg-slate-400",
        card:
          "border-slate-200 hover:border-slate-300",
        icon:
          "bg-slate-100 text-slate-500",
      };

    default:
      return {
        badge:
          "border-slate-200 bg-slate-50 text-slate-600",
        dot:
          "bg-slate-400",
        card:
          "border-slate-200 hover:border-slate-300",
        icon:
          "bg-slate-100 text-slate-500",
      };
  }
}

function normalizeCapacity(
  value: number,
) {
  if (!Number.isFinite(value)) {
    return 1;
  }

  return Math.min(
    100,
    Math.max(
      1,
      Math.round(value),
    ),
  );
}

/* -------------------------------------------------------------------------- */
/* Page                                                                       */
/* -------------------------------------------------------------------------- */

export default function TablesPage() {
  /* ------------------------------------------------------------------------ */
  /* State                                                                    */
  /* ------------------------------------------------------------------------ */

  const [tables, setTables] =
    useState<RestaurantTable[]>([]);

  const [branch, setBranch] =
    useState<RestaurantBranch | null>(
      null,
    );

  const [branchId, setBranchId] =
    useState<string | null>(null);

  const [loading, setLoading] =
    useState(true);

  const [refreshing, setRefreshing] =
    useState(false);

  const [saving, setSaving] =
    useState(false);

  const [actionLoading, setActionLoading] =
    useState<string | null>(null);

  const [error, setError] =
    useState<string | null>(null);

  const [success, setSuccess] =
    useState<string | null>(null);

  const [filter, setFilter] =
    useState<TableFilter>("all");

  const [search, setSearch] =
    useState("");

  const [selectedTable, setSelectedTable] =
    useState<RestaurantTable | null>(
      null,
    );

  const [modalMode, setModalMode] =
    useState<ModalMode>(null);

  const [form, setForm] =
    useState<TableForm>({
      table_number: "",
      capacity: 4,
      status: "available",
    });

  const [showMenu, setShowMenu] =
    useState<string | null>(null);

  /* ------------------------------------------------------------------------ */
  /* Load branch + tables                                                     */
  /* ------------------------------------------------------------------------ */

  const loadTables = useCallback(
    async (
      showRefreshLoader = false,
    ) => {
      try {
        if (showRefreshLoader) {
          setRefreshing(true);
        } else {
          setLoading(true);
        }

        setError(null);

        /*
         * First use the branch selected by the
         * workspace/sidebar if available.
         */
        const storedBranchId =
          window.localStorage.getItem(
            "active_branch_id",
          );

        let resolvedBranchId =
          storedBranchId;

        let resolvedBranch:
          | RestaurantBranch
          | null = null;

        /*
         * If there is no selected branch,
         * automatically resolve the first active
         * branch belonging to the user's restaurant.
         */
        if (!resolvedBranchId) {
          resolvedBranch =
            await getCurrentBranch();

          resolvedBranchId =
            resolvedBranch?.id ?? null;
        }

        if (!resolvedBranchId) {
          setBranch(null);
          setBranchId(null);
          setTables([]);
          return;
        }

        setBranchId(
          resolvedBranchId,
        );

        /*
         * If we already resolved the branch,
         * keep it.
         *
         * Otherwise fetch the branch information
         * directly from Supabase so the UI can show
         * the branch name.
         */
        if (!resolvedBranch) {
          const fallbackBranch =
            await getCurrentBranch();

          /*
           * The fallback branch may be different from
           * a manually selected branch. That's okay:
           * the selected ID remains authoritative for
           * table loading.
           */
          if (
            fallbackBranch?.id ===
            resolvedBranchId
          ) {
            resolvedBranch =
              fallbackBranch;
          }
        }

        setBranch(
          resolvedBranch,
        );

        const data =
          await getTables(
            resolvedBranchId,
          );

        setTables(data);
      } catch (err) {
        console.error(
          "Failed to load tables:",
          err,
        );

        setError(
          err instanceof Error
            ? err.message
            : "Failed to load tables.",
        );

        setTables([]);
      } finally {
        setLoading(false);
        setRefreshing(false);
      }
    },
    [],
  );

  useEffect(() => {
    loadTables();
  }, [loadTables]);

  /* ------------------------------------------------------------------------ */
  /* Listen for branch changes                                                */
  /* ------------------------------------------------------------------------ */

  useEffect(() => {
    function handleStorageChange(
      event: StorageEvent,
    ) {
      if (
        event.key ===
        "active_branch_id"
      ) {
        loadTables(true);
      }
    }

    function handleBranchChanged() {
      loadTables(true);
    }

    window.addEventListener(
      "storage",
      handleStorageChange,
    );

    window.addEventListener(
      "branch-changed",
      handleBranchChanged,
    );

    return () => {
      window.removeEventListener(
        "storage",
        handleStorageChange,
      );

      window.removeEventListener(
        "branch-changed",
        handleBranchChanged,
      );
    };
  }, [loadTables]);

  /* ------------------------------------------------------------------------ */
  /* Auto clear messages                                                      */
  /* ------------------------------------------------------------------------ */

  useEffect(() => {
    if (!success) {
      return;
    }

    const timer =
      window.setTimeout(() => {
        setSuccess(null);
      }, 3500);

    return () => {
      window.clearTimeout(timer);
    };
  }, [success]);

  /* ------------------------------------------------------------------------ */
  /* Filtered tables                                                          */
  /* ------------------------------------------------------------------------ */

  const filteredTables =
    useMemo(() => {
      const query =
        search
          .trim()
          .toLowerCase();

      return tables
        .filter((table) => {
          if (
            filter !== "all" &&
            table.status !== filter
          ) {
            return false;
          }

          if (!query) {
            return true;
          }

          return (
            table.table_number
              .toLowerCase()
              .includes(query) ||
            String(
              table.capacity,
            ).includes(query) ||
            getStatusLabel(
              table.status,
            )
              .toLowerCase()
              .includes(query)
          );
        })
        .sort((a, b) =>
          a.table_number.localeCompare(
            b.table_number,
            undefined,
            {
              numeric: true,
              sensitivity: "base",
            },
          ),
        );
    }, [
      tables,
      filter,
      search,
    ]);

  /* ------------------------------------------------------------------------ */
  /* Counts                                                                   */
  /* ------------------------------------------------------------------------ */

  const counts = useMemo(
    () => ({
      total: tables.length,

      available:
        tables.filter(
          (table) =>
            table.status ===
            "available",
        ).length,

      occupied:
        tables.filter(
          (table) =>
            table.status ===
            "occupied",
        ).length,

      reserved:
        tables.filter(
          (table) =>
            table.status ===
            "reserved",
        ).length,

      cleaning:
        tables.filter(
          (table) =>
            table.status ===
            "cleaning",
        ).length,

      outOfService:
        tables.filter(
          (table) =>
            table.status ===
            "out_of_service",
        ).length,
    }),
    [tables],
  );

  /* ------------------------------------------------------------------------ */
  /* Modal helpers                                                             */
  /* ------------------------------------------------------------------------ */

  function openCreateModal() {
    if (!branchId) {
      setError(
        "No active branch is available.",
      );
      return;
    }

    setError(null);

    setForm({
      table_number: "",
      capacity: 4,
      status: "available",
    });

    setModalMode("create");
  }

  function openEditModal(
    table: RestaurantTable,
  ) {
    setError(null);

    setSelectedTable(table);

    setForm({
      table_number:
        table.table_number,

      capacity:
        table.capacity,

      status:
        table.status,
    });

    setModalMode("edit");
    setShowMenu(null);
  }

  function closeModal() {
    if (saving) {
      return;
    }

    setModalMode(null);
    setSelectedTable(null);
  }

  /* ------------------------------------------------------------------------ */
  /* Create                                                                    */
  /* ------------------------------------------------------------------------ */

  async function handleCreate() {
    if (!branchId) {
      setError(
        "No active branch is selected.",
      );
      return;
    }

    const tableNumber =
      form.table_number.trim();

    if (!tableNumber) {
      setError(
        "Please enter a table number.",
      );
      return;
    }

    try {
      setSaving(true);
      setError(null);

      const created =
        await createTable({
          branch_id:
            branchId,

          table_number:
            tableNumber,

          capacity:
            normalizeCapacity(
              form.capacity,
            ),

          status:
            form.status,
        });

      setTables((current) => [
        ...current,
        created,
      ]);

      setModalMode(null);
      setSelectedTable(null);

      setSuccess(
        `${created.table_number} created successfully.`,
      );
    } catch (err) {
      console.error(
        "Create table error:",
        err,
      );

      setError(
        err instanceof Error
          ? err.message
          : "Failed to create table.",
      );
    } finally {
      setSaving(false);
    }
  }

  /* ------------------------------------------------------------------------ */
  /* Update                                                                    */
  /* ------------------------------------------------------------------------ */

  async function handleUpdate() {
    if (!selectedTable) {
      return;
    }

    const tableNumber =
      form.table_number.trim();

    if (!tableNumber) {
      setError(
        "Please enter a table number.",
      );
      return;
    }

    try {
      setSaving(true);
      setError(null);

      const updated =
        await updateTable(
          selectedTable.id,
          {
            table_number:
              tableNumber,

            capacity:
              normalizeCapacity(
                form.capacity,
              ),

            status:
              form.status,
          },
        );

      setTables((current) =>
        current.map((table) =>
          table.id ===
          updated.id
            ? updated
            : table,
        ),
      );

      setSelectedTable(
        updated,
      );

      setModalMode(null);

      setSuccess(
        `${updated.table_number} updated successfully.`,
      );
    } catch (err) {
      console.error(
        "Update table error:",
        err,
      );

      setError(
        err instanceof Error
          ? err.message
          : "Failed to update table.",
      );
    } finally {
      setSaving(false);
    }
  }

  /* ------------------------------------------------------------------------ */
  /* Status                                                                    */
  /* ------------------------------------------------------------------------ */

  async function handleStatusChange(
    table: RestaurantTable,
    status: TableStatus,
  ) {
    try {
      setActionLoading(
        table.id,
      );

      setError(null);
      setShowMenu(null);

      const updated =
        await updateTableStatus(
          table.id,
          status,
        );

      setTables((current) =>
        current.map((item) =>
          item.id ===
          updated.id
            ? updated
            : item,
        ),
      );

      setSelectedTable(
        updated,
      );

      setSuccess(
        `${updated.table_number} is now ${getStatusLabel(
          updated.status,
        ).toLowerCase()}.`,
      );
    } catch (err) {
      console.error(
        "Update status error:",
        err,
      );

      setError(
        err instanceof Error
          ? err.message
          : "Failed to update table status.",
      );
    } finally {
      setActionLoading(null);
    }
  }

  /* ------------------------------------------------------------------------ */
  /* Start order                                                               */
  /* ------------------------------------------------------------------------ */

  async function handleStartOrder(
    table: RestaurantTable,
  ) {
    if (
      table.status ===
      "occupied"
    ) {
      setSelectedTable(
        table,
      );
      return;
    }

    try {
      setActionLoading(
        table.id,
      );

      setError(null);
      setShowMenu(null);

      const result =
        await startTableOrder(
          table.id,
        );

      setTables((current) =>
        current.map((item) =>
          item.id ===
          result.table.id
            ? result.table
            : item,
        ),
      );

      setSelectedTable(
        result.table,
      );

      setSuccess(
        `Order #${result.order.order_number} started for ${result.table.table_number}.`,
      );
    } catch (err) {
      console.error(
        "Start order error:",
        err,
      );

      setError(
        err instanceof Error
          ? err.message
          : "Failed to start order.",
      );
    } finally {
      setActionLoading(null);
    }
  }

  /* ------------------------------------------------------------------------ */
  /* Delete                                                                    */
  /* ------------------------------------------------------------------------ */

  async function handleDelete(
    table: RestaurantTable,
  ) {
    setShowMenu(null);

    const confirmed =
      window.confirm(
        `Delete ${table.table_number}? This action cannot be undone.`,
      );

    if (!confirmed) {
      return;
    }

    try {
      setActionLoading(
        table.id,
      );

      setError(null);

      await deleteTable(
        table.id,
      );

      setTables((current) =>
        current.filter(
          (item) =>
            item.id !==
            table.id,
        ),
      );

      if (
        selectedTable?.id ===
        table.id
      ) {
        setSelectedTable(
          null,
        );
      }

      setSuccess(
        `${table.table_number} deleted successfully.`,
      );
    } catch (err) {
      console.error(
        "Delete table error:",
        err,
      );

      setError(
        err instanceof Error
          ? err.message
          : "Failed to delete table.",
      );
    } finally {
      setActionLoading(null);
    }
  }

  /* ------------------------------------------------------------------------ */
  /* Loading                                                                   */
  /* ------------------------------------------------------------------------ */

  if (loading) {
    return (
      <main className="min-h-screen bg-[#f6f8f5] text-[#17231d]">
        <div className="flex min-h-screen items-center justify-center px-6">
          <div className="w-full max-w-sm rounded-3xl border border-[#e0e7e2] bg-white p-8 text-center shadow-[0_16px_50px_rgba(23,63,45,0.06)]">
            <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-[#eef5f0]">
              <RefreshCw
                size={22}
                className="animate-spin text-[#173f2d]"
              />
            </div>

            <h1 className="mt-5 text-lg font-semibold text-[#1d2c24]">
              Loading tables
            </h1>

            <p className="mt-2 text-sm leading-6 text-[#7c8982]">
              Connecting to your restaurant
              branch and loading the dining floor.
            </p>
          </div>
        </div>
      </main>
    );
  }

  /* ------------------------------------------------------------------------ */
  /* No branch                                                                 */
  /* ------------------------------------------------------------------------ */

  if (!branchId) {
    return (
      <main className="min-h-screen bg-[#f6f8f5] text-[#17231d]">
        <div className="flex min-h-screen items-center justify-center px-6">
          <div className="w-full max-w-md rounded-[28px] border border-[#dfe7e1] bg-white p-8 text-center shadow-[0_16px_50px_rgba(23,63,45,0.06)]">
            <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl bg-[#eef5f0]">
              <Armchair
                size={28}
                className="text-[#547363]"
              />
            </div>

            <h1 className="mt-5 text-xl font-semibold tracking-[-0.02em] text-[#1d2c24]">
              No active branch found
            </h1>

            <p className="mx-auto mt-2 max-w-sm text-sm leading-6 text-[#7b8981]">
              Your restaurant does not have an active
              branch available for table management.
            </p>

            <button
              type="button"
              onClick={() =>
                loadTables(true)
              }
              className="mt-6 inline-flex h-11 items-center justify-center gap-2 rounded-xl bg-[#173f2d] px-5 text-sm font-semibold text-white transition hover:bg-[#123524]"
            >
              <RefreshCw size={16} />
              Try again
            </button>
          </div>
        </div>
      </main>
    );
  }

  /* ------------------------------------------------------------------------ */
  /* Render                                                                   */
  /* ------------------------------------------------------------------------ */

  return (
    <main className="min-h-screen bg-[#f6f8f5] text-[#17231d]">
      <div className="mx-auto max-w-[1500px] px-5 py-6 sm:px-7 lg:px-9">
        {/* ---------------------------------------------------------------- */}
        {/* Header                                                            */}
        {/* ---------------------------------------------------------------- */}

        <div className="flex flex-col justify-between gap-5 xl:flex-row xl:items-end">
          <div>
            <div className="mb-2 flex items-center gap-2 text-xs font-medium text-[#7b8981]">
              <Link
                href="/dashboard"
                className="transition hover:text-[#176b45]"
              >
                Overview
              </Link>

              <span>/</span>

              <span className="text-[#26372e]">
                Tables
              </span>
            </div>

            <div className="flex flex-wrap items-center gap-3">
              <h1 className="text-[32px] font-semibold tracking-[-0.045em] text-[#15221b] sm:text-[38px]">
                Tables
              </h1>

              <span className="inline-flex items-center gap-1.5 rounded-full border border-[#cfe1d5] bg-[#edf7f0] px-2.5 py-1 text-[11px] font-semibold text-[#267047]">
                <span className="h-1.5 w-1.5 rounded-full bg-[#2aa36b]" />
                Live
              </span>
            </div>

            <p className="mt-1.5 text-sm text-[#7b8981]">
              Manage your dining floor and table availability.
            </p>

            {/* Branch */}
          
          </div>

          {/* Actions */}
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => {
                setSearch("");
                setFilter("all");
                loadTables(true);
              }}
              disabled={refreshing}
              className="flex h-10 items-center gap-2 rounded-xl border border-[#dfe6e1] bg-white px-4 text-sm font-medium text-[#46564e] shadow-sm transition hover:bg-[#f6f9f7] disabled:cursor-not-allowed disabled:opacity-60"
            >
              <RefreshCw
                size={15}
                className={
                  refreshing
                    ? "animate-spin"
                    : ""
                }
              />
              Refresh
            </button>

            <button
              type="button"
              onClick={
                openCreateModal
              }
              className="flex h-10 items-center gap-2 rounded-xl bg-[#173f2d] px-4 text-sm font-semibold text-white shadow-sm transition hover:bg-[#123524]"
            >
              <Plus size={16} />
              Add table
            </button>
          </div>
        </div>

        {/* ---------------------------------------------------------------- */}
        {/* Alerts                                                            */}
        {/* ---------------------------------------------------------------- */}

        {error && (
          <div className="mt-5 flex items-start justify-between gap-4 rounded-2xl border border-rose-200 bg-rose-50 px-4 py-3.5 text-sm text-rose-700">
            <div className="flex items-start gap-3">
              <div className="mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-rose-100">
                <X size={14} />
              </div>

              <div>
                <p className="font-semibold">
                  Something went wrong
                </p>

                <p className="mt-0.5 text-rose-600">
                  {error}
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={() =>
                setError(null)
              }
              className="rounded-lg p-1 text-rose-500 hover:bg-rose-100"
            >
              <X size={16} />
            </button>
          </div>
        )}

        {success && (
          <div className="mt-5 flex items-center justify-between gap-4 rounded-2xl border border-emerald-200 bg-emerald-50 px-4 py-3.5 text-sm text-emerald-700">
            <div className="flex items-center gap-3">
              <div className="flex h-6 w-6 items-center justify-center rounded-full bg-emerald-100">
                <Check size={14} />
              </div>

              <span className="font-medium">
                {success}
              </span>
            </div>

            <button
              type="button"
              onClick={() =>
                setSuccess(null)
              }
              className="rounded-lg p-1 hover:bg-emerald-100"
            >
              <X size={16} />
            </button>
          </div>
        )}

        {/* ---------------------------------------------------------------- */}
        {/* KPI Cards                                                         */}
        {/* ---------------------------------------------------------------- */}

        <div className="mt-7 grid grid-cols-2 gap-3 md:grid-cols-5">
          <StatusCard
            label="Total tables"
            value={counts.total}
            active={
              filter === "all"
            }
            onClick={() =>
              setFilter("all")
            }
          />

          <StatusCard
            label="Available"
            value={
              counts.available
            }
            active={
              filter ===
              "available"
            }
            onClick={() =>
              setFilter("available")
            }
            status="available"
          />

          <StatusCard
            label="Occupied"
            value={
              counts.occupied
            }
            active={
              filter ===
              "occupied"
            }
            onClick={() =>
              setFilter("occupied")
            }
            status="occupied"
          />

          <StatusCard
            label="Reserved"
            value={
              counts.reserved
            }
            active={
              filter ===
              "reserved"
            }
            onClick={() =>
              setFilter("reserved")
            }
            status="reserved"
          />

          <StatusCard
            label="Cleaning"
            value={
              counts.cleaning
            }
            active={
              filter ===
              "cleaning"
            }
            onClick={() =>
              setFilter("cleaning")
            }
            status="cleaning"
          />
        </div>

        {/* ---------------------------------------------------------------- */}
        {/* Toolbar                                                           */}
        {/* ---------------------------------------------------------------- */}

        <div className="mt-6 rounded-2xl border border-[#e0e7e2] bg-white p-3.5 shadow-[0_8px_30px_rgba(20,55,38,0.025)]">
          <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
            {/* Filters */}
            <div className="flex flex-wrap gap-1.5">
              {FILTER_OPTIONS.map(
                (option) => {
                  const active =
                    filter ===
                    option.value;

                  return (
                    <button
                      key={
                        option.value
                      }
                      type="button"
                      onClick={() =>
                        setFilter(
                          option.value,
                        )
                      }
                      className={`rounded-xl px-3.5 py-2 text-sm font-medium transition ${
                        active
                          ? "bg-[#173f2d] text-white"
                          : "text-[#68766e] hover:bg-[#f3f7f4]"
                      }`}
                    >
                      {option.label}
                    </button>
                  );
                },
              )}
            </div>

            {/* Search */}
            <div className="relative w-full lg:max-w-xs">
              <Search
                size={16}
                className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-[#9aa59f]"
              />

              <input
                value={search}
                onChange={(event) =>
                  setSearch(
                    event.target.value,
                  )
                }
                placeholder="Search tables..."
                className="h-10 w-full rounded-xl border border-[#dfe6e1] bg-[#fafcfb] pl-10 pr-4 text-sm text-[#26372e] outline-none transition placeholder:text-[#a0aaa4] focus:border-[#9bb5a5] focus:bg-white focus:ring-2 focus:ring-[#e8f1eb]"
              />
            </div>
          </div>
        </div>

        {/* ---------------------------------------------------------------- */}
        {/* Table summary                                                     */}
        {/* ---------------------------------------------------------------- */}

        <div className="mt-6 flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h2 className="text-lg font-semibold tracking-[-0.02em] text-[#1f3027]">
              Dining floor
            </h2>

            <p className="mt-0.5 text-sm text-[#89958f]">
              {filteredTables.length} of{" "}
              {tables.length} tables
              shown
            </p>
          </div>

          <div className="flex items-center gap-2 text-xs text-[#7d8a83]">
            <span className="h-2 w-2 rounded-full bg-[#2aa36b]" />
            Live branch data
            <span className="mx-1 text-[#d3dbd6]">
              •
            </span>
            {branch?.city ??
              "Restaurant"}
          </div>
        </div>

        {/* ---------------------------------------------------------------- */}
        {/* Empty state                                                       */}
        {/* ---------------------------------------------------------------- */}

        {!loading &&
        filteredTables.length ===
          0 ? (
          <div className="mt-5 rounded-[28px] border border-dashed border-[#d8e1db] bg-white px-6 py-16 text-center">
            <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl bg-[#eef4f0]">
              <Armchair
                size={28}
                className="text-[#668073]"
              />
            </div>

            <h2 className="mt-5 text-xl font-semibold tracking-[-0.02em] text-[#1f3027]">
              {tables.length ===
              0
                ? "No tables yet"
                : "No matching tables"}
            </h2>

            <p className="mx-auto mt-2 max-w-md text-sm leading-6 text-[#7d8a83]">
              {tables.length ===
              0
                ? "Create your first restaurant table to start managing your dining floor."
                : "Try changing your search or status filter."}
            </p>

            {tables.length ===
              0 && (
              <button
                type="button"
                onClick={
                  openCreateModal
                }
                className="mt-6 inline-flex h-11 items-center justify-center gap-2 rounded-xl bg-[#173f2d] px-5 text-sm font-semibold text-white transition hover:bg-[#123524]"
              >
                <Plus size={16} />
                Add your first table
              </button>
            )}
          </div>
        ) : (
          /* -------------------------------------------------------------- */
          /* Table grid                                                      */
          /* -------------------------------------------------------------- */

          <div className="mt-5 grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-4">
            {filteredTables.map(
              (table) => {
                const styles =
                  getStatusClasses(
                    table.status,
                  );

                const busy =
                  actionLoading ===
                  table.id;

                const isSelected =
                  selectedTable?.id ===
                  table.id;

                return (
                  <article
                    key={
                      table.id
                    }
                    className={`group relative overflow-hidden rounded-[22px] border bg-white p-5 shadow-[0_6px_25px_rgba(20,55,38,0.035)] transition duration-200 hover:-translate-y-0.5 hover:shadow-[0_12px_35px_rgba(20,55,38,0.08)] ${styles.card} ${
                      isSelected
                        ? "ring-2 ring-[#173f2d]/10"
                        : ""
                    }`}
                  >
                    {/* Top */}
                    <div className="flex items-start justify-between gap-3">
                      <div className="flex items-center gap-3">
                        <div
                          className={`flex h-11 w-11 items-center justify-center rounded-xl ${styles.icon}`}
                        >
                          <Armchair
                            size={20}
                          />
                        </div>

                        <div>
                          <h3 className="text-lg font-bold tracking-[-0.02em] text-[#18251e]">
                            {
                              table.table_number
                            }
                          </h3>

                          <p className="mt-0.5 flex items-center gap-1.5 text-xs text-[#87938c]">
                            <Users
                              size={13}
                            />
                            {
                              table.capacity
                            }{" "}
                            {table.capacity ===
                            1
                              ? "seat"
                              : "seats"}
                          </p>
                        </div>
                      </div>

                      {/* Menu */}
                      <div className="relative">
                        <button
                          type="button"
                          onClick={() =>
                            setShowMenu(
                              showMenu ===
                                table.id
                                ? null
                                : table.id,
                            )
                          }
                          className="flex h-8 w-8 items-center justify-center rounded-lg text-[#8b9790] transition hover:bg-[#f2f6f3] hover:text-[#34463c]"
                        >
                          <MoreHorizontal
                            size={18}
                          />
                        </button>

                        {showMenu ===
                          table.id && (
                          <div className="absolute right-0 top-10 z-20 w-44 overflow-hidden rounded-xl border border-[#dfe6e1] bg-white p-1.5 shadow-xl">
                            <button
                              type="button"
                              onClick={() =>
                                openEditModal(
                                  table,
                                )
                              }
                              className="flex h-9 w-full items-center gap-2 rounded-lg px-3 text-left text-xs font-semibold text-[#47564e] transition hover:bg-[#f3f7f4]"
                            >
                              <Edit3
                                size={14}
                              />
                              Edit table
                            </button>

                            {table.status !==
                              "available" && (
                              <button
                                type="button"
                                disabled={
                                  busy
                                }
                                onClick={() =>
                                  handleStatusChange(
                                    table,
                                    "available",
                                  )
                                }
                                className="flex h-9 w-full items-center gap-2 rounded-lg px-3 text-left text-xs font-semibold text-[#47564e] transition hover:bg-[#f3f7f4] disabled:opacity-50"
                              >
                                <Check
                                  size={
                                    14
                                  }
                                />
                                Mark available
                              </button>
                            )}

                            {table.status !==
                              "cleaning" && (
                              <button
                                type="button"
                                disabled={
                                  busy
                                }
                                onClick={() =>
                                  handleStatusChange(
                                    table,
                                    "cleaning",
                                  )
                                }
                                className="flex h-9 w-full items-center gap-2 rounded-lg px-3 text-left text-xs font-semibold text-[#47564e] transition hover:bg-[#f3f7f4] disabled:opacity-50"
                              >
                                <Sparkles
                                  size={
                                    14
                                  }
                                />
                                Mark cleaning
                              </button>
                            )}

                            <div className="my-1 border-t border-[#edf1ee]" />

                            <button
                              type="button"
                              disabled={
                                busy
                              }
                              onClick={() =>
                                handleDelete(
                                  table,
                                )
                              }
                              className="flex h-9 w-full items-center gap-2 rounded-lg px-3 text-left text-xs font-semibold text-rose-600 transition hover:bg-rose-50 disabled:opacity-50"
                            >
                              <Trash2
                                size={14}
                              />
                              Delete table
                            </button>
                          </div>
                        )}
                      </div>
                    </div>

                    {/* Status */}
                    <div className="mt-5 flex items-center justify-between gap-3">
                      <span
                        className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-xs font-semibold ${styles.badge}`}
                      >
                        <span
                          className={`h-1.5 w-1.5 rounded-full ${styles.dot}`}
                        />

                        {getStatusLabel(
                          table.status,
                        )}
                      </span>

                      <span className="text-[11px] text-[#a0aaa4]">
                        {table.id.slice(
                          0,
                          8,
                        )}
                      </span>
                    </div>

                    {/* Content */}
                    <div className="mt-5 rounded-2xl bg-[#f7f9f7] p-4">
                      {table.status ===
                        "occupied" ? (
                        <div className="flex items-start gap-3">
                          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#eaf5ee] text-[#267047]">
                            <Utensils
                              size={
                                16
                              }
                            />
                          </div>

                          <div>
                            <p className="text-xs font-semibold text-[#314239]">
                              Active dining
                              session
                            </p>

                            <p className="mt-1 text-xs leading-5 text-[#87938c]">
                              This table is
                              currently
                              occupied.
                            </p>
                          </div>
                        </div>
                      ) : table.status ===
                        "reserved" ? (
                        <div className="flex items-start gap-3">
                          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#fff4d9] text-[#a07011]">
                            <CalendarClock
                              size={
                                16
                              }
                            />
                          </div>

                          <div>
                            <p className="text-xs font-semibold text-[#51442b]">
                              Reserved
                            </p>

                            <p className="mt-1 text-xs leading-5 text-[#8d826b]">
                              This table is
                              currently
                              reserved.
                            </p>
                          </div>
                        </div>
                      ) : table.status ===
                        "cleaning" ? (
                        <div className="flex items-start gap-3">
                          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#f0ecfa] text-[#705da3]">
                            <Sparkles
                              size={
                                16
                              }
                            />
                          </div>

                          <div>
                            <p className="text-xs font-semibold text-[#4d4268]">
                              Cleaning required
                            </p>

                            <p className="mt-1 text-xs leading-5 text-[#827a95]">
                              Mark available
                              when the table
                              is ready.
                            </p>
                          </div>
                        </div>
                      ) : table.status ===
                        "out_of_service" ? (
                        <div className="flex items-start gap-3">
                          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#e9eceb] text-[#68756f]">
                            <X
                              size={
                                16
                              }
                            />
                          </div>

                          <div>
                            <p className="text-xs font-semibold text-[#46534d]">
                              Out of service
                            </p>

                            <p className="mt-1 text-xs leading-5 text-[#87918c]">
                              This table is
                              unavailable.
                            </p>
                          </div>
                        </div>
                      ) : (
                        <div className="flex items-start gap-3">
                          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#eaf5ee] text-[#267047]">
                            <Check
                              size={
                                16
                              }
                            />
                          </div>

                          <div>
                            <p className="text-xs font-semibold text-[#314239]">
                              Ready for guests
                            </p>

                            <p className="mt-1 text-xs leading-5 text-[#87938c]">
                              Table is
                              available for
                              the next order.
                            </p>
                          </div>
                        </div>
                      )}
                    </div>

                    {/* Actions */}
                    <div className="mt-4 grid grid-cols-2 gap-2">
                      <button
                        type="button"
                        disabled={
                          busy ||
                          table.status ===
                            "occupied" ||
                          table.status ===
                            "out_of_service"
                        }
                        onClick={() =>
                          handleStartOrder(
                            table,
                          )
                        }
                        className="flex h-10 items-center justify-center gap-1.5 rounded-xl bg-[#173f2d] px-3 text-xs font-semibold text-white transition hover:bg-[#123524] disabled:cursor-not-allowed disabled:bg-[#dfe6e1] disabled:text-[#9aa59f]"
                      >
                        {busy ? (
                          <RefreshCw
                            size={
                              14
                            }
                            className="animate-spin"
                          />
                        ) : (
                          <Utensils
                            size={
                              14
                            }
                          />
                        )}

                        {table.status ===
                        "occupied"
                          ? "Occupied"
                          : "Start order"}
                      </button>

                      <button
                        type="button"
                        disabled={
                          busy
                        }
                        onClick={() =>
                          openEditModal(
                            table,
                          )
                        }
                        className="flex h-10 items-center justify-center gap-1.5 rounded-xl border border-[#dfe6e1] bg-white px-3 text-xs font-semibold text-[#46564e] transition hover:bg-[#f5f8f6] disabled:opacity-50"
                      >
                        <Edit3
                          size={
                            14
                          }
                        />
                        Edit
                      </button>
                    </div>
                  </article>
                );
              },
            )}
          </div>
        )}

        {/* ---------------------------------------------------------------- */}
        {/* Footer                                                           */}
        {/* ---------------------------------------------------------------- */}

        {filteredTables.length >
          0 && (
          <div className="mt-5 flex flex-col gap-2 text-xs text-[#8a968f] sm:flex-row sm:items-center sm:justify-between">
            <span>
              Showing{" "}
              <strong className="font-semibold text-[#53635a]">
                {
                  filteredTables.length
                }
              </strong>{" "}
              of{" "}
              <strong className="font-semibold text-[#53635a]">
                {tables.length}
              </strong>{" "}
              tables
            </span>

            <span>
              Branch:{" "}
              <strong className="font-semibold text-[#53635a]">
                {branch?.name ??
                  "Main Branch"}
              </strong>
            </span>
          </div>
        )}
      </div>

      {/* ------------------------------------------------------------------ */}
      {/* Create / Edit Modal                                                */}
      {/* ------------------------------------------------------------------ */}

      {modalMode && (
        <div
          className="fixed inset-0 z-50 flex items-end justify-center bg-[#10231a]/40 p-0 backdrop-blur-sm sm:items-center sm:p-6"
          onMouseDown={(event) => {
            if (
              event.target ===
              event.currentTarget
            ) {
              closeModal();
            }
          }}
        >
          <div className="w-full max-w-lg overflow-hidden rounded-t-[28px] bg-white shadow-2xl sm:rounded-[28px]">
            {/* Header */}
            <div className="flex items-start justify-between border-b border-[#edf1ee] px-6 py-5">
              <div>
                <div className="flex items-center gap-2">
                  <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#eef5f0] text-[#173f2d]">
                    <Armchair
                      size={
                        17
                      }
                    />
                  </div>

                  <h2 className="text-xl font-semibold tracking-[-0.025em] text-[#18251e]">
                    {modalMode ===
                    "create"
                      ? "Add table"
                      : "Edit table"}
                  </h2>
                </div>

                <p className="mt-2 text-sm text-[#7d8a83]">
                  {modalMode ===
                  "create"
                    ? `Create a new table for ${
                        branch?.name ??
                        "this branch"
                      }.`
                    : "Update the table details and status."}
                </p>
              </div>

              <button
                type="button"
                onClick={
                  closeModal
                }
                disabled={
                  saving
                }
                className="flex h-9 w-9 items-center justify-center rounded-xl text-[#8b9790] transition hover:bg-[#f3f6f4] hover:text-[#46564e] disabled:opacity-50"
              >
                <X size={18} />
              </button>
            </div>

            {/* Body */}
            <div className="space-y-5 px-6 py-6">
              {/* Table number */}
              <div>
                <label
                  htmlFor="table-number"
                  className="mb-2 block text-sm font-semibold text-[#35463d]"
                >
                  Table number
                </label>

                <input
                  id="table-number"
                  autoFocus
                  value={
                    form.table_number
                  }
                  onChange={(event) =>
                    setForm(
                      (current) => ({
                        ...current,
                        table_number:
                          event.target
                            .value,
                      }),
                    )
                  }
                  placeholder="e.g. T01 or Table 1"
                  className="h-12 w-full rounded-xl border border-[#dfe6e1] bg-white px-4 text-sm text-[#25352c] outline-none transition placeholder:text-[#a1aba5] focus:border-[#8cab98] focus:ring-2 focus:ring-[#e8f1eb]"
                />
              </div>

              {/* Capacity */}
              <div>
                <label
                  htmlFor="table-capacity"
                  className="mb-2 block text-sm font-semibold text-[#35463d]"
                >
                  Seating capacity
                </label>

                <input
                  id="table-capacity"
                  type="number"
                  min={1}
                  max={100}
                  value={
                    form.capacity
                  }
                  onChange={(event) =>
                    setForm(
                      (current) => ({
                        ...current,
                        capacity:
                          Number(
                            event.target
                              .value,
                          ),
                      }),
                    )
                  }
                  className="h-12 w-full rounded-xl border border-[#dfe6e1] bg-white px-4 text-sm text-[#25352c] outline-none transition focus:border-[#8cab98] focus:ring-2 focus:ring-[#e8f1eb]"
                />

                <p className="mt-1.5 text-xs text-[#99a39e]">
                  Maximum number of guests
                  this table can seat.
                </p>
              </div>

              {/* Status */}
              <div>
                <label
                  htmlFor="table-status"
                  className="mb-2 block text-sm font-semibold text-[#35463d]"
                >
                  Status
                </label>

                <select
                  id="table-status"
                  value={
                    form.status
                  }
                  onChange={(event) =>
                    setForm(
                      (current) => ({
                        ...current,
                        status:
                          event.target
                            .value as TableStatus,
                      }),
                    )
                  }
                  className="h-12 w-full rounded-xl border border-[#dfe6e1] bg-white px-4 text-sm text-[#25352c] outline-none transition focus:border-[#8cab98] focus:ring-2 focus:ring-[#e8f1eb]"
                >
                  {STATUS_OPTIONS.map(
                    (option) => (
                      <option
                        key={
                          option.value
                        }
                        value={
                          option.value
                        }
                      >
                        {
                          option.label
                        }
                      </option>
                    ),
                  )}
                </select>
              </div>

              {/* Existing IDs */}
              {modalMode ===
                "edit" &&
                selectedTable && (
                  <div className="rounded-2xl bg-[#f7f9f7] p-4">
                    <div className="grid gap-4 sm:grid-cols-2">
                      <div>
                        <p className="text-[10px] font-semibold uppercase tracking-[0.12em] text-[#9aa49f]">
                          Table ID
                        </p>

                        <p className="mt-1 break-all font-mono text-[11px] text-[#596860]">
                          {
                            selectedTable.id
                          }
                        </p>
                      </div>

                      <div>
                        <p className="text-[10px] font-semibold uppercase tracking-[0.12em] text-[#9aa49f]">
                          Branch ID
                        </p>

                        <p className="mt-1 break-all font-mono text-[11px] text-[#596860]">
                          {
                            selectedTable.branch_id
                          }
                        </p>
                      </div>
                    </div>
                  </div>
                )}
            </div>

            {/* Footer */}
            <div className="flex flex-col-reverse gap-2 border-t border-[#edf1ee] bg-[#fbfcfb] px-6 py-4 sm:flex-row sm:justify-end">
              <button
                type="button"
                onClick={
                  closeModal
                }
                disabled={
                  saving
                }
                className="h-11 rounded-xl border border-[#dfe6e1] bg-white px-5 text-sm font-semibold text-[#53625a] transition hover:bg-[#f4f7f5] disabled:opacity-50"
              >
                Cancel
              </button>

              <button
                type="button"
                onClick={
                  modalMode ===
                  "create"
                    ? handleCreate
                    : handleUpdate
                }
                disabled={
                  saving
                }
                className="flex h-11 items-center justify-center gap-2 rounded-xl bg-[#173f2d] px-5 text-sm font-semibold text-white transition hover:bg-[#123524] disabled:cursor-not-allowed disabled:opacity-60"
              >
                {saving && (
                  <RefreshCw
                    size={15}
                    className="animate-spin"
                  />
                )}

                {modalMode ===
                "create"
                  ? "Create table"
                  : "Save changes"}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Click outside menu */}
      {showMenu && (
        <button
          type="button"
          aria-label="Close menu"
          className="fixed inset-0 z-10 cursor-default"
          onClick={() =>
            setShowMenu(null)
          }
        />
      )}
    </main>
  );
}

/* -------------------------------------------------------------------------- */
/* Status Card                                                                */
/* -------------------------------------------------------------------------- */

function StatusCard({
  label,
  value,
  active,
  onClick,
  status,
}: {
  label: string;
  value: number;
  active: boolean;
  onClick: () => void;
  status?: TableStatus;
}) {
  const styles =
    status
      ? getStatusClasses(
          status,
        )
      : null;

  return (
    <button
      type="button"
      onClick={onClick}
      className={`group rounded-2xl border bg-white p-4 text-left shadow-[0_6px_25px_rgba(20,55,38,0.025)] transition hover:-translate-y-0.5 hover:shadow-md ${
        active
          ? "border-[#9ab8a5] ring-2 ring-[#173f2d]/5"
          : "border-[#e0e7e2]"
      }`}
    >
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="text-xs font-medium text-[#89958f]">
            {label}
          </p>

          <p className="mt-2 text-2xl font-semibold tracking-[-0.035em] text-[#1c2b23]">
            {value}
          </p>
        </div>

        <div
          className={`flex h-8 w-8 items-center justify-center rounded-lg ${
            styles?.icon ??
            "bg-[#eef5f0] text-[#4c6959]"
          }`}
        >
          {status ===
          "occupied" ? (
            <Utensils
              size={15}
            />
          ) : status ===
            "reserved" ? (
            <CalendarClock
              size={15}
            />
          ) : status ===
            "cleaning" ? (
            <Sparkles
              size={15}
            />
          ) : (
            <Check
              size={15}
            />
          )}
        </div>
      </div>

      <div className="mt-3 flex items-center gap-1.5 text-[11px] text-[#9aa49f]">
        <span
          className={`h-1.5 w-1.5 rounded-full ${
            styles?.dot ??
            "bg-[#2aa36b]"
          }`}
        />

        {active
          ? "Selected"
          : "View tables"}
      </div>
    </button>
  );
}