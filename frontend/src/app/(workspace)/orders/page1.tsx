"use client";

import Link from "next/link";
import {
  Bell,
  CheckCircle2,
  Clock3,
  MoreHorizontal,
  PackageCheck,
  Search,
  ShoppingBag,
  Utensils,
  Users,
  X,
  XCircle,
  ChefHat,
  RefreshCw,
} from "lucide-react";
import { useCallback, useEffect, useMemo, useState } from "react";
import { createClient } from "@/lib/supabase/client";
import { createPOSOrder } from "@/lib/api/pos";

type OrderStatus =
  | "pending"
  | "confirmed"
  | "preparing"
  | "ready"
  | "served"
  | "completed"
  | "cancelled";

type OrderType = "Dine-in" | "Takeaway" | "Delivery";

type ApiOrderItem = {
  id: string;
  order_id: string;
  menu_item_id?: string | null;
  item_name: string;
  quantity: number;
  unit_price: number | string;
  tax_rate?: number | string | null;
  tax_amount?: number | string | null;
  discount?: number | string | null;
  total: number | string;
  notes?: string | null;
  created_at?: string | null;
};

type ApiOrder = {
  id: string;
  order_number: number | string;
  order_type: "dine_in" | "takeaway" | "delivery";
  status: OrderStatus;
  table_id?: string | null;
  session_id?: string | null;
  subtotal: number | string;
  discount: number | string;
  tax: number | string;
  delivery_charge: number | string;
  total: number | string;
  notes?: string | null;
  created_at: string;
  updated_at?: string | null;
  branch_id?: string | null;
  order_items?: ApiOrderItem[] | null;
};

type PosTable = {
  id: string;
  branch_id?: string | null;
  table_number?: number | string | null;
  number?: number | string | null;
  name?: string | null;
  status?: string | null;
};

type POSMenuItem = {
  id: string;
  category_id: string;
  name: string;
  description?: string | null;
  price: number;
  tax_rate?: number | null;
  is_available?: boolean;
  is_popular?: boolean;
};

type POSCategory = {
  id: string;
  name: string;
  description?: string | null;
  sort_order?: number;
};

type POSData = {
  success?: boolean;
  tables?: PosTable[];
  menu?: {
    categories: POSCategory[];
    items: POSMenuItem[];
  };
};

type WaiterCartItem = {
  id: string;
  name: string;
  price: number;
  tax: number;
  quantity: number;
  notes?: string;
};

type Order = {
  id: string;
  orderNumber: number | string;
  table?: string;
  tableId?: string;
  sessionId?: string;
  customer: string;
  type: OrderType;
  status: OrderStatus;
  amount: number;
  items: number;
  guests?: number;
  time: string;
  elapsed: string;
  server: string;
  createdAt: string;
  orderItems: ApiOrderItem[];
  notes?: string | null;
};

const API_URL = (
  process.env.NEXT_PUBLIC_API_URL ??
  "http://localhost:4000/api/v1"
).replace(/\/$/, "");

const supabase = createClient();

const statusConfig: Record<
  OrderStatus,
  {
    label: string;
    bg: string;
    text: string;
    dot: string;
    icon: typeof CheckCircle2;
  }
> = {
  pending: {
    label: "Pending",
    bg: "bg-[#fff8e9]",
    text: "text-[#9a690d]",
    dot: "bg-[#d69b22]",
    icon: Clock3,
  },
  confirmed: {
    label: "Confirmed",
    bg: "bg-[#edf6ff]",
    text: "text-[#3476aa]",
    dot: "bg-[#4a91ca]",
    icon: Bell,
  },
  preparing: {
    label: "Preparing",
    bg: "bg-[#fff6e8]",
    text: "text-[#9a690d]",
    dot: "bg-[#d69b22]",
    icon: ChefHat,
  },
  ready: {
    label: "Ready",
    bg: "bg-[#eef8f2]",
    text: "text-[#28764e]",
    dot: "bg-[#2b9b65]",
    icon: PackageCheck,
  },
  served: {
    label: "Served",
    bg: "bg-[#f1effa]",
    text: "text-[#695a9a]",
    dot: "bg-[#8171b4]",
    icon: Utensils,
  },
  completed: {
    label: "Completed",
    bg: "bg-[#edf7f1]",
    text: "text-[#26734c]",
    dot: "bg-[#309a65]",
    icon: CheckCircle2,
  },
  cancelled: {
    label: "Cancelled",
    bg: "bg-[#fff0ed]",
    text: "text-[#b85d48]",
    dot: "bg-[#d66e56]",
    icon: XCircle,
  },
};

const currency = new Intl.NumberFormat("en-IN", {
  style: "currency",
  currency: "INR",
  maximumFractionDigits: 0,
});

function formatDateTime(value: string) {
  return new Intl.DateTimeFormat("en-IN", {
    hour: "numeric",
    minute: "2-digit",
  }).format(new Date(value));
}

function elapsedFrom(value: string) {
  const diff = Math.max(0, Date.now() - new Date(value).getTime());
  const minutes = Math.floor(diff / 60000);

  if (minutes < 1) return "Just now";
  if (minutes < 60) return `${minutes} min`;
  const hours = Math.floor(minutes / 60);
  const remaining = minutes % 60;
  return remaining ? `${hours}h ${remaining}m` : `${hours}h`;
}

function mapOrderType(value: ApiOrder["order_type"]): OrderType {
  if (value === "dine_in") return "Dine-in";
  if (value === "delivery") return "Delivery";
  return "Takeaway";
}

function getTableLabel(tableId: string | null | undefined, tables: PosTable[]) {
  if (!tableId) return undefined;

  const table = tables.find((item) => item.id === tableId);
  if (!table) return undefined;

  const number = table.table_number ?? table.number;
  return number !== null && number !== undefined
    ? `T${number}`
    : table.name ?? undefined;
}

function normalizeOrder(apiOrder: ApiOrder, tables: PosTable[]): Order {
  const items = apiOrder.order_items ?? [];

  return {
    id: apiOrder.id,
    orderNumber: apiOrder.order_number,
    table: getTableLabel(apiOrder.table_id, tables),
    tableId: apiOrder.table_id ?? undefined,
    sessionId: apiOrder.session_id ?? undefined,
    customer: "Walk-in Customer",
    type: mapOrderType(apiOrder.order_type),
    status: apiOrder.status,
    amount: Number(apiOrder.total ?? 0),
    items: items.reduce((sum, item) => sum + Number(item.quantity ?? 0), 0),
    time: formatDateTime(apiOrder.created_at),
    elapsed: elapsedFrom(apiOrder.created_at),
    server: "—",
    createdAt: apiOrder.created_at,
    orderItems: items,
    notes: apiOrder.notes,
  };
}

async function getAuthToken() {
  const {
    data: { session },
    error,
  } = await supabase.auth.getSession();

  if (error) throw new Error(error.message);
  return session?.access_token ?? null;
}

async function apiFetch<T>(path: string, options: RequestInit = {}) {
  const token = await getAuthToken();

  if (!token) {
    throw new Error("You are not authenticated. Please log in again.");
  }

  const headers = new Headers(options.headers);
  headers.set("Authorization", `Bearer ${token}`);

  if (options.body) {
    headers.set("Content-Type", "application/json");
  } else {
    headers.delete("Content-Type");
  }

  const response = await fetch(`${API_URL}${path}`, {
    ...options,
    headers,
    cache: "no-store",
  });

  const data = await response.json().catch(() => null);

  if (!response.ok || data?.success === false) {
    throw new Error(
      data?.message ??
        data?.error?.message ??
        `Request failed (${response.status})`,
    );
  }

  return data as T;
}

export default function OrdersPage() {
  const [orders, setOrders] = useState<Order[]>([]);
  const [tables, setTables] = useState<PosTable[]>([]);
  const [selectedOrder, setSelectedOrder] = useState<Order | null>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState("");
  const [activeBranchId, setActiveBranchId] = useState<string | null>(null);
  const [branchReady, setBranchReady] = useState(false);

  // Waiter order-taking state. This reuses the existing POS API; no new order API is created here.
  const [takeOrderOpen, setTakeOrderOpen] = useState(false);
  const [takeOrderTable, setTakeOrderTable] = useState<PosTable | null>(null);
  const [posMenu, setPosMenu] = useState<POSMenuItem[]>([]);
  const [posCategories, setPosCategories] = useState<POSCategory[]>([]);
  const [menuSearch, setMenuSearch] = useState("");
  const [activeMenuCategory, setActiveMenuCategory] = useState<string>("all");
  const [waiterCart, setWaiterCart] = useState<WaiterCartItem[]>([]);
  const [creatingWaiterOrder, setCreatingWaiterOrder] = useState(false);
  const [posSocketConnected, setPosSocketConnected] = useState(false);
  const [servingOrderId, setServingOrderId] = useState<string | null>(null);

  const loadOrders = useCallback(async (silent = false) => {
    if (!branchReady || !activeBranchId) return;

    if (silent) setRefreshing(true);
    else setLoading(true);

    try {
      setError("");

      const params = new URLSearchParams();
      // Waiter screen is intentionally fixed to today; no filters/search.
      params.set("period", "today");
      params.set("branch_id", activeBranchId);

      const [ordersResponse, posResponse] = await Promise.all([
        apiFetch<{ success: true; orders: ApiOrder[] }>(
          `/pos/orders?${params.toString()}`,
        ),
        apiFetch<{ success: true; branch?: { id: string }; tables?: PosTable[] }>(`/pos?branch_id=${encodeURIComponent(activeBranchId)}`),
      ]);

      // A branch switch can happen while the previous requests are in flight.
      // Never allow an older branch response to overwrite the new branch state.
      if (
        posResponse.branch?.id &&
        posResponse.branch.id !== activeBranchId
      ) {
        return;
      }

      const loadedTables = posResponse.tables ?? [];

      if (
        !loadedTables.every(
          (table) => !("branch_id" in table) || (table as PosTable & { branch_id?: string }).branch_id === activeBranchId,
        )
      ) {
        return;
      }

      setTables(loadedTables);

      const mapped = (ordersResponse.orders ?? []).filter(
        (order) =>
          !("branch_id" in order) ||
          (order as ApiOrder & { branch_id?: string }).branch_id === activeBranchId,
      ).map((order) =>
        normalizeOrder(order, loadedTables),
      );

      setOrders(mapped);

      setSelectedOrder((current) => {
        if (!current) return null;
        return mapped.find((order) => order.id === current.id) ?? null;
      });
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unable to load orders.");
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [activeBranchId, branchReady]);

  useEffect(() => {
    if (typeof window === "undefined") return;

    const resolveBranch = () => {
      const branchId = window.localStorage.getItem("active_branch_id");
      setActiveBranchId(branchId);
      setBranchReady(Boolean(branchId));
    };

    resolveBranch();

    const handleBranchChange = (event: Event) => {
      const customEvent = event as CustomEvent<{
        branchId?: string;
      }>;

      const branchId =
        customEvent.detail?.branchId ??
        window.localStorage.getItem("active_branch_id");

      // Clear every branch-dependent piece of state immediately.
      setBranchReady(false);
      setActiveBranchId(branchId ?? null);
      setOrders([]);
      setTables([]);
      setSelectedOrder(null);
      setError("");

      // Let React commit the new branch before loading it.
      window.setTimeout(() => {
        const storedBranch =
          window.localStorage.getItem("active_branch_id");

        if (storedBranch === branchId && branchId) {
          setBranchReady(true);
        }
      }, 0);
    };

    const handleStorage = (event: StorageEvent) => {
      if (event.key !== "active_branch_id") return;

      setBranchReady(false);
      setActiveBranchId(event.newValue);
      setOrders([]);
      setTables([]);
      setSelectedOrder(null);
      setError("");

      if (event.newValue) {
        window.setTimeout(() => setBranchReady(true), 0);
      }
    };

    window.addEventListener("branch-changed", handleBranchChange);
    window.addEventListener("storage", handleStorage);

    return () => {
      window.removeEventListener("branch-changed", handleBranchChange);
      window.removeEventListener("storage", handleStorage);
    };
  }, []);

  useEffect(() => {
    if (!branchReady || !activeBranchId) return;
    void loadOrders();
  }, [loadOrders, branchReady, activeBranchId]);

  // Branch-scoped realtime updates. Orders are updated from the same POS WebSocket
  // used by the POS screen, so the waiter does not need to refresh the page.
  useEffect(() => {
    if (!branchReady || !activeBranchId) return;

    let socket: WebSocket | null = null;
    let reconnectTimer: number | null = null;
    let stopped = false;

    const getWebSocketUrl = async () => {
      const { data: { session } } = await supabase.auth.getSession();
      const base = process.env.NEXT_PUBLIC_POS_WS_URL?.replace(/\/$/, "");

      if (!base) {
        throw new Error(
          "NEXT_PUBLIC_POS_WS_URL is missing. Add it to .env.local, for example: ws://localhost:4000/api/v1"
        );
      }

      const query = new URLSearchParams({ branch_id: activeBranchId });
      if (session?.access_token) query.set("token", session.access_token);

      return `${base}/ws/pos?${query.toString()}`;
    };

    const connect = async () => {
      if (stopped) return;

      try {
        const wsUrl = await getWebSocketUrl();
        console.info("[Waiter Orders WS] connecting", { url: wsUrl, branchId: activeBranchId });
        socket = new WebSocket(wsUrl);

        socket.onopen = () => {
          console.info("[Waiter Orders WS] connected", activeBranchId);
          if (!stopped) setPosSocketConnected(true);
        };

        socket.onmessage = (event) => {
          try {
            const payload = JSON.parse(event.data);
            const incoming = payload?.order as ApiOrder | undefined;
            if (!incoming?.id) return;
            if (incoming.branch_id && incoming.branch_id !== activeBranchId) return;

            const normalized = normalizeOrder(incoming, tables);
            const terminal = ["cancelled", "completed"].includes(
              String(incoming.status).toLowerCase(),
            );

            setOrders((current) => {
              const next = current.filter((item) => item.id !== incoming.id);
              return terminal ? next : [normalized, ...next];
            });

            setSelectedOrder((current) => {
              if (!current || current.id !== incoming.id) return current;
              return terminal ? null : normalized;
            });
          } catch {
            // Ignore malformed websocket messages.
          }
        };

        socket.onerror = (event) => {
          console.error("[Waiter Orders WS] error", event);
          setPosSocketConnected(false);
        };

        socket.onclose = (event) => {
          console.warn("[Waiter Orders WS] closed", { code: event.code, reason: event.reason });
          setPosSocketConnected(false);
          if (!stopped) {
            reconnectTimer = window.setTimeout(connect, 2500);
          }
        };
      } catch {
        if (!stopped) {
          reconnectTimer = window.setTimeout(connect, 2500);
        }
      }
    };

    void connect();

    return () => {
      stopped = true;
      if (reconnectTimer) window.clearTimeout(reconnectTimer);
      socket?.close();
    };
  }, [activeBranchId, branchReady, tables]);


  // Waiter sees the branch's live orders without status/type/search filters.
  const filteredOrders = orders;

  const statusCount = (status: OrderStatus) =>
    orders.filter((order) => order.status === status).length;

  const activeOrders = orders.filter(
    (order) =>
      !["completed", "cancelled"].includes(order.status),
  ).length;


  const openTakeOrder = useCallback((table?: PosTable | null) => {
    setTakeOrderTable(table ?? null);
    setWaiterCart([]);
    setMenuSearch("");
    setActiveMenuCategory("all");
    setError("");
    setTakeOrderOpen(true);
  }, []);

  const loadPOSMenu = useCallback(async () => {
    if (!activeBranchId) return;

    try {
      const response = await apiFetch<POSData>(
        `/pos?branch_id=${encodeURIComponent(activeBranchId)}`,
      );
      setPosMenu(response.menu?.items ?? []);
      setPosCategories(response.menu?.categories ?? []);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unable to load POS menu.");
    }
  }, [activeBranchId]);

  useEffect(() => {
    if (!takeOrderOpen || !activeBranchId) return;
    void loadPOSMenu();
  }, [takeOrderOpen, activeBranchId, loadPOSMenu]);

  const filteredMenu = useMemo(() => {
    const query = menuSearch.trim().toLowerCase();

    return posMenu.filter((item) => {
      const matchesCategory =
        activeMenuCategory === "all" || item.category_id === activeMenuCategory;
      const matchesSearch =
        !query ||
        item.name.toLowerCase().includes(query) ||
        item.description?.toLowerCase().includes(query);

      return matchesCategory && matchesSearch && item.is_available !== false;
    });
  }, [posMenu, menuSearch, activeMenuCategory]);

  const waiterCartTotal = useMemo(
    () => waiterCart.reduce((sum, item) => sum + item.price * item.quantity, 0),
    [waiterCart],
  );

  function addToWaiterCart(item: POSMenuItem) {
    setWaiterCart((current) => {
      const existing = current.find((cartItem) => cartItem.id === item.id);
      if (existing) {
        return current.map((cartItem) =>
          cartItem.id === item.id
            ? { ...cartItem, quantity: cartItem.quantity + 1 }
            : cartItem,
        );
      }

      return [
        ...current,
        {
          id: item.id,
          name: item.name,
          price: Number(item.price),
          tax: Number(item.tax_rate ?? 0),
          quantity: 1,
        },
      ];
    });
  }

  function changeWaiterCartQuantity(itemId: string, delta: number) {
    setWaiterCart((current) =>
      current
        .map((item) =>
          item.id === itemId
            ? { ...item, quantity: item.quantity + delta }
            : item,
        )
        .filter((item) => item.quantity > 0),
    );
  }

  async function confirmWaiterOrder() {
    if (!activeBranchId) {
      setError("No active branch is selected.");
      return;
    }

    if (!takeOrderTable) {
      setError("Select a table before confirming the order.");
      return;
    }

    if (!waiterCart.length) {
      setError("Add at least one menu item.");
      return;
    }

    try {
      setCreatingWaiterOrder(true);
      setError("");

      const result = await createPOSOrder({
        order_type: "dine_in",
        branch_id: activeBranchId,
        table_id: takeOrderTable.id,
        notes: null,
        discount: 0,
        items: waiterCart.map((item) => ({
          menu_item_id: item.id,
          quantity: item.quantity,
          unit_price: item.price,
          tax_rate: item.tax,
          notes: item.notes ?? null,
        })),
      });

      if (!result.order) {
        throw new Error("Order was created without order data.");
      }

      // Optimistic local update. The websocket will also deliver the canonical
      // order event, and the merge below prevents duplicates.
      const created = result.order as ApiOrder;
      setOrders((current) => [
        normalizeOrder(created, tables),
        ...current.filter((order) => order.id !== created.id),
      ]);

      setTakeOrderOpen(false);
      setTakeOrderTable(null);
      setWaiterCart([]);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unable to create order.");
    } finally {
      setCreatingWaiterOrder(false);
    }
  }

  async function handleServeOrder(order: Order) {
    if (order.status !== "ready") return;

    try {
      setServingOrderId(order.id);
      setError("");

      const response = await apiFetch<{ success: true; order: ApiOrder }>(
        `/pos/orders/${encodeURIComponent(order.id)}/serve`,
        {
          method: "POST",
          body: JSON.stringify({}),
        },
      );

      const updated = normalizeOrder(response.order, tables);

      setOrders((current) =>
        current.map((item) => (item.id === updated.id ? updated : item)),
      );
      setSelectedOrder((current) =>
        current?.id === updated.id ? updated : current,
      );
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Unable to mark the order as served.",
      );
    } finally {
      setServingOrderId(null);
    }
  }

  function displayOrderNumber(order: Order) {
    return `#${order.orderNumber}`;
  }

  return (
    <main className="min-h-screen bg-[#f6f8f5] text-[#17231d]">
      <section className="min-w-0 flex-1">
        <div className="w-full min-w-0 p-3 pb-6 sm:p-5 sm:pb-8 md:p-7 lg:p-8">
          <div className="flex items-center justify-between gap-3">
            <div className="min-w-0">
              <div className="hidden items-center gap-2 text-[11px] font-medium text-[#7a8880] sm:flex">
                <Link href="/dashboard" className="hover:text-[#176b45]">Overview</Link>
                <span>/</span>
                <span className="text-[#23342b]">Orders</span>
              </div>
              <div className="flex items-center gap-2 sm:mt-1">
                <h1 className="text-[27px] font-semibold tracking-[-0.045em] text-[#15221b] sm:text-[34px]">
                  Orders
                </h1>
                {refreshing && <RefreshCw size={15} className="animate-spin text-[#718079]" />}
              </div>
              <p className="mt-0.5 text-xs text-[#7b8981] sm:text-sm">
                Live restaurant orders at a glance.
              </p>
            </div>

            <button
              onClick={() => openTakeOrder()}
              aria-label="Take order"
              className="flex h-10 shrink-0 items-center justify-center gap-2 rounded-xl bg-[#173f2d] px-3 text-xs font-semibold text-white shadow-sm transition hover:bg-[#123524] sm:px-4 sm:text-sm"
            >
              <ShoppingBag size={15} />
              <span className="hidden sm:inline">Take order</span>
            </button>
          </div>

          {error && (
            <div className="mt-5 flex items-center justify-between gap-4 rounded-2xl border border-[#f0c8bf] bg-[#fff4f1] px-4 py-3 text-xs text-[#a24f40]">
              <span>{error}</span>
              <button
                onClick={() => setError("")}
                className="font-semibold"
              >
                Dismiss
              </button>
            </div>
          )}

          <div className="mt-4 rounded-2xl border border-[#e1e8e2] bg-white p-2.5 sm:mt-5 sm:p-3">
            <div className="mb-2 flex items-center justify-between px-1">
              <p className="text-[10px] font-semibold uppercase tracking-[0.12em] text-[#8a968f]">
                Live statistics
              </p>
              <span className="flex items-center gap-1.5 text-[10px] font-semibold text-[#6d7a73]">
                <span
                  className={`h-2 w-2 rounded-full ${
                    posSocketConnected ? "bg-[#2b9b65]" : "bg-[#d69b22]"
                  }`}
                />
                {posSocketConnected ? "Live" : "Connecting"}
              </span>
            </div>
            <div className="grid grid-cols-2 gap-2 sm:grid-cols-4 sm:gap-3">
              <QuickMetric label="Active" value={activeOrders.toString()} />
              <QuickMetric label="Preparing" value={statusCount("preparing").toString()} />
              <QuickMetric label="Ready" value={statusCount("ready").toString()} />
              <QuickMetric label="Served" value={statusCount("served").toString()} />
            </div>
          </div>

          <div className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[#e1e8e2] bg-white px-4 py-3 sm:px-5">
            <div>
              <p className="text-xs font-semibold uppercase tracking-[0.12em] text-[#7d8a83]">
                Waiter workspace
              </p>
              <p className="mt-1 text-sm font-semibold text-[#25352c]">
                Today&apos;s live orders
              </p>
            </div>
            <div className="flex items-center gap-2">
              <span className="rounded-full bg-[#eef7f1] px-2.5 py-1 text-[9px] font-semibold text-[#28764f]">
                Waiter only
              </span>
              <span className="flex h-8 items-center gap-2 rounded-xl border border-[#dfe6e1] bg-white px-2.5 text-[10px] font-semibold text-[#6d7a73]">
                <span
                  className={`h-2 w-2 rounded-full ${
                    posSocketConnected ? "bg-[#2b9b65]" : "bg-[#d69b22]"
                  }`}
                />
                {posSocketConnected ? "Live" : "Connecting"}
              </span>
            </div>
          </div>

          <div className="mt-4 overflow-hidden rounded-[22px] border border-[#e0e7e1] bg-white shadow-[0_10px_35px_rgba(20,55,38,0.025)]">
            <div className="flex items-center justify-between border-b border-[#e7ece8] px-4 py-3.5 sm:px-5">
              <div>
                <p className="text-sm font-semibold text-[#25352c]">Waiter orders</p>
                <p className="mt-0.5 text-xs text-[#8a968f]">
                  {filteredOrders.length} live today
                </p>
              </div>
            </div>

            {loading ? (
              <div className="flex min-h-[320px] flex-col items-center justify-center">
                <RefreshCw
                  size={20}
                  className="animate-spin text-[#43805f]"
                />
                <p className="mt-3 text-sm font-semibold text-[#425148]">
                  Loading orders...
                </p>
              </div>
            ) : (
              <>
                <div className="hidden overflow-x-auto lg:block">
                  <table className="w-full min-w-[940px]">
                    <thead>
                      <tr className="border-b border-[#edf0ee] bg-[#fafcfb] text-left">
                        {[
                          "Order",
                          "Customer",
                          "Type",
                          "Status",
                          "Amount",
                        ].map((heading, index) => (
                          <th
                            key={heading}
                            className={`px-4 py-3 text-[10px] font-semibold uppercase tracking-[0.12em] text-[#929c97] ${
                              index === 0 ? "pl-5" : ""
                            } ${index === 5 ? "text-right" : ""}`}
                          >
                            {heading}
                          </th>
                        ))}
                        <th className="px-5 py-3" />
                      </tr>
                    </thead>

                    <tbody>
                      {filteredOrders.map((order) => (
                        <OrderRow
                          key={order.id}
                          order={order}
                          onClick={() => setSelectedOrder(order)}
                          onServe={() => void handleServeOrder(order)}
                          serving={servingOrderId === order.id}
                        />
                      ))}
                    </tbody>
                  </table>
                </div>

                <div className="divide-y divide-[#edf0ee] lg:hidden">
                  {filteredOrders.map((order) => (
                    <div
                      key={order.id}
                      role="button"
                      tabIndex={0}
                      onClick={() => setSelectedOrder(order)}
                      onKeyDown={(event) => {
                        if (event.key === "Enter" || event.key === " ") {
                          event.preventDefault();
                          setSelectedOrder(order);
                        }
                      }}
                      className="w-full cursor-pointer p-3.5 text-left active:bg-[#fafcfb] sm:p-4"
                    >
                      <div className="flex min-w-0 items-start justify-between gap-3">
                        <div className="min-w-0">
                          <p className="text-sm font-semibold text-[#26362d]">
                            {displayOrderNumber(order)}
                          </p>
                          <p className="mt-1 text-xs text-[#89958f]">
                            {order.customer}
                            {order.table ? ` • Table ${order.table}` : ""}
                          </p>
                        </div>

                        <p className="text-sm font-semibold text-[#26362d]">
                          {currency.format(order.amount)}
                        </p>
                      </div>

                      <div className="mt-3 flex items-center justify-between gap-2">
                        <StatusBadge status={order.status} />
                        <div className="flex items-center gap-2">
                          <span className="text-[10px] text-[#8b9691]">
                            {order.time} • {order.type}
                          </span>
                          {order.status === "ready" && (
                            <button
                              type="button"
                              onClick={(event) => {
                                event.stopPropagation();
                                void handleServeOrder(order);
                              }}
                              disabled={servingOrderId === order.id}
                              className="rounded-lg bg-[#173f2d] px-2.5 py-1.5 text-[10px] font-semibold text-white disabled:opacity-50"
                            >
                              {servingOrderId === order.id ? "Serving..." : "Serve"}
                            </button>
                          )}
                        </div>
                      </div>
                    </div>
                  ))}
                </div>

                {filteredOrders.length === 0 && (
                  <div className="flex min-h-[260px] flex-col items-center justify-center px-5 text-center">
                    <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-[#f1f5f2] text-[#819089]">
                      <Search size={19} />
                    </div>
                    <p className="mt-4 text-sm font-semibold text-[#33433a]">
                      No orders found
                    </p>
                    <p className="mt-1 max-w-[300px] text-xs text-[#8a958f]">
                      New orders will appear here automatically when the connection is live.
                    </p>
                  </div>
                )}
              </>
            )}
          </div>

          <div className="mt-4 rounded-2xl border border-[#e1e8e2] bg-[#f8fbf9] px-4 py-3">
            <p className="text-xs font-semibold text-[#33433a]">Restaurant flow</p>
            <p className="mt-0.5 text-[10px] text-[#89958f]">
              Waiter takes orders • Kitchen prepares • Billing is handled separately • Live updates enabled
            </p>
          </div>
        </div>
      </section>

      {takeOrderOpen && (
        <div
          className="fixed inset-0 z-[60] flex items-end justify-end bg-[#10261b]/25 backdrop-blur-[2px] sm:items-center lg:items-stretch"
          onClick={() => !creatingWaiterOrder && setTakeOrderOpen(false)}
        >
          <div
            className="flex h-[100dvh] w-full max-w-[720px] flex-col overflow-hidden bg-[#f7f9f7] shadow-2xl sm:h-[96dvh] sm:rounded-2xl lg:h-full lg:rounded-none"
            onClick={(event) => event.stopPropagation()}
          >
            <div className="flex items-center justify-between gap-3 border-b border-[#e1e8e2] bg-white px-4 py-3.5 sm:px-6 sm:py-4">
              <div>
                <p className="text-[10px] font-semibold uppercase tracking-[0.14em] text-[#7d8a83]">
                  Waiter order
                </p>
                <h2 className="mt-1 text-xl font-semibold tracking-[-0.03em] text-[#17251d]">
                  {takeOrderTable
                    ? `Table ${getTableLabel(takeOrderTable.id, tables) ?? ""}`
                    : "Select a table"}
                </h2>
              </div>
              <button
                onClick={() => setTakeOrderOpen(false)}
                disabled={creatingWaiterOrder}
                className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#f2f5f3] text-[#65736b]"
              >
                <X size={17} />
              </button>
            </div>

            <div className="flex min-h-0 flex-1 flex-col lg:flex-row">
              <div className="min-h-0 min-w-0 flex-1 overflow-y-auto p-3 sm:p-5">
                <div className="mb-4">
                  <p className="mb-2 text-xs font-semibold text-[#33433a]">Table</p>
                  <div className="flex gap-2 overflow-x-auto pb-1">
                    {tables.map((table) => (
                      <button
                        key={table.id}
                        onClick={() => setTakeOrderTable(table)}
                        className={`shrink-0 rounded-xl border px-3 py-2 text-xs font-semibold transition ${
                          takeOrderTable?.id === table.id
                            ? "border-[#173f2d] bg-[#173f2d] text-white"
                            : "border-[#dfe6e1] bg-white text-[#5e6b64] hover:bg-[#f2f6f3]"
                        }`}
                      >
                        {getTableLabel(table.id, tables) ?? "Table"}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="flex gap-2 overflow-x-auto pb-2">
                  <button
                    onClick={() => setActiveMenuCategory("all")}
                    className={`shrink-0 rounded-full px-3 py-1.5 text-[10px] font-semibold ${
                      activeMenuCategory === "all"
                        ? "bg-[#173f2d] text-white"
                        : "bg-white text-[#68766f]"
                    }`}
                  >
                    All
                  </button>
                  {posCategories.map((category) => (
                    <button
                      key={category.id}
                      onClick={() => setActiveMenuCategory(category.id)}
                      className={`shrink-0 rounded-full px-3 py-1.5 text-[10px] font-semibold ${
                        activeMenuCategory === category.id
                          ? "bg-[#173f2d] text-white"
                          : "bg-white text-[#68766f]"
                      }`}
                    >
                      {category.name}
                    </button>
                  ))}
                </div>

                <div className="mt-2 flex h-10 items-center gap-2 rounded-xl border border-[#dfe6e1] bg-white px-3">
                  <Search size={14} className="text-[#8a958f]" />
                  <input
                    value={menuSearch}
                    onChange={(event) => setMenuSearch(event.target.value)}
                    placeholder="Search menu..."
                    className="min-w-0 flex-1 bg-transparent text-xs outline-none"
                  />
                </div>

                <div className="mt-4 grid grid-cols-2 gap-2 sm:grid-cols-3">
                  {filteredMenu.map((item) => (
                    <button
                      key={item.id}
                      onClick={() => addToWaiterCart(item)}
                      className="rounded-2xl border border-[#e1e8e2] bg-white p-3 text-left transition hover:border-[#b9d5c4] hover:bg-[#fbfdfb]"
                    >
                      <p className="break-words text-xs font-semibold leading-4 text-[#293930]">{item.name}</p>
                      <p className="mt-2 text-sm font-bold text-[#173f2d]">
                        {currency.format(Number(item.price))}
                      </p>
                      <span className="mt-2 inline-flex rounded-lg bg-[#eef7f1] px-2 py-1 text-[9px] font-semibold text-[#28764f]">
                        + Add
                      </span>
                    </button>
                  ))}
                </div>
              </div>

              <aside className="flex max-h-[42dvh] w-full shrink-0 flex-col border-t border-[#e1e8e2] bg-white lg:max-h-none lg:w-[300px] lg:border-l lg:border-t-0">
                <div className="border-b border-[#edf0ee] px-4 py-4">
                  <p className="text-sm font-semibold text-[#25352c]">Current order</p>
                  <p className="mt-1 text-[10px] text-[#8a968f]">
                    {takeOrderTable ? `Table ${getTableLabel(takeOrderTable.id, tables)}` : "Choose a table first"}
                  </p>
                </div>

                <div className="min-h-0 flex-1 overflow-y-auto p-4">
                  {waiterCart.length === 0 ? (
                    <div className="flex min-h-[180px] items-center justify-center rounded-2xl border border-dashed border-[#dfe7e1] text-center text-xs text-[#89958f]">
                      Add items from the menu.
                    </div>
                  ) : (
                    <div className="space-y-2">
                      {waiterCart.map((item) => (
                        <div key={item.id} className="rounded-xl border border-[#edf0ee] p-3">
                          <div className="flex items-center justify-between gap-2">
                            <p className="min-w-0 break-words text-xs font-semibold leading-4 text-[#34443b]">{item.name}</p>
                            <p className="text-xs font-semibold text-[#293930]">
                              {currency.format(item.price * item.quantity)}
                            </p>
                          </div>
                          <div className="mt-2 flex items-center gap-2">
                            <button
                              onClick={() => changeWaiterCartQuantity(item.id, -1)}
                              className="h-7 w-7 rounded-lg bg-[#f1f4f2] text-sm font-semibold"
                            >
                              −
                            </button>
                            <span className="w-6 text-center text-xs font-semibold">{item.quantity}</span>
                            <button
                              onClick={() => changeWaiterCartQuantity(item.id, 1)}
                              className="h-7 w-7 rounded-lg bg-[#f1f4f2] text-sm font-semibold"
                            >
                              +
                            </button>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                <div className="border-t border-[#e7ece8] p-4">
                  <div className="mb-3 flex items-center justify-between">
                    <span className="text-xs text-[#7c8982]">Order total</span>
                    <span className="text-lg font-semibold text-[#223229]">
                      {currency.format(waiterCartTotal)}
                    </span>
                  </div>
                  <button
                    onClick={() => void confirmWaiterOrder()}
                    disabled={creatingWaiterOrder || !takeOrderTable || waiterCart.length === 0}
                    className="flex h-11 w-full items-center justify-center gap-2 rounded-xl bg-[#173f2d] text-xs font-semibold text-white transition hover:bg-[#123524] disabled:cursor-not-allowed disabled:opacity-50"
                  >
                    {creatingWaiterOrder ? (
                      <RefreshCw size={14} className="animate-spin" />
                    ) : (
                      <CheckCircle2 size={14} />
                    )}
                    Confirm order
                  </button>
                </div>
              </aside>
            </div>
          </div>
        </div>
      )}

      {selectedOrder && (
        <div
          className="fixed inset-0 z-50 flex items-end justify-end bg-[#10261b]/20 backdrop-blur-[2px] sm:items-center lg:items-stretch"
          onClick={() => setSelectedOrder(null)}
        >
          <div
            className="h-[100dvh] w-full max-w-[470px] overflow-y-auto bg-white shadow-2xl sm:h-[96dvh] sm:rounded-2xl lg:h-full lg:rounded-none"
            onClick={(event) => event.stopPropagation()}
          >
            <div className="flex items-center justify-between gap-3 border-b border-[#e6ebe7] px-4 py-4 sm:px-6 sm:py-5">
              <div>
                <p className="text-xs font-medium text-[#89958f]">
                  Order details
                </p>
                <h2 className="mt-1 text-[25px] font-semibold tracking-[-0.04em] text-[#17251d]">
                  {displayOrderNumber(selectedOrder)}
                </h2>
              </div>

              <button
                onClick={() => setSelectedOrder(null)}
                className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#f3f6f4] text-[#66746c]"
              >
                <X size={17} />
              </button>
            </div>

            <div className="p-4 sm:p-6">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <StatusBadge status={selectedOrder.status} />
                <span className="text-[10px] text-[#89958f] sm:text-xs">
                  {selectedOrder.time} • {selectedOrder.elapsed}
                </span>
              </div>

              <div className="mt-5 rounded-2xl border border-[#e6ebe7] bg-[#fafcfb] p-4">
                <div className="flex items-center gap-3">
                  <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-[#e7f1eb] text-sm font-bold text-[#26724c]">
                    WC
                  </div>

                  <div>
                    <p className="text-sm font-semibold text-[#33433a]">
                      {selectedOrder.customer}
                    </p>
                    <p className="mt-1 text-xs text-[#8b9690]">
                      {selectedOrder.type}
                      {selectedOrder.table
                        ? ` • Table ${selectedOrder.table}`
                        : ""}
                    </p>
                  </div>
                </div>
              </div>

              <div className="mt-5 grid grid-cols-2 gap-3">
                <DetailBox
                  label="Items"
                  value={`${selectedOrder.items}`}
                  icon={ShoppingBag}
                />
                <DetailBox
                  label="Table"
                  value={selectedOrder.table ?? "—"}
                  icon={Utensils}
                />
                <DetailBox
                  label="Session"
                  value={
                    selectedOrder.sessionId ? "Open session" : "Standalone"
                  }
                  icon={Clock3}
                />
                <DetailBox
                  label="Created"
                  value={selectedOrder.time}
                  icon={Clock3}
                />
              </div>

              <div className="mt-6">
                <div className="flex items-center justify-between">
                  <p className="text-sm font-semibold text-[#2b3b32]">
                    Order items
                  </p>
                  <span className="text-xs text-[#89958f]">
                    {selectedOrder.items} qty
                  </span>
                </div>

                <div className="mt-3 space-y-2">
                  {selectedOrder.orderItems.length > 0 ? (
                    selectedOrder.orderItems.map((item) => (
                      <ItemRow
                        key={item.id}
                        name={item.item_name}
                        qty={Number(item.quantity)}
                        price={Number(item.unit_price)}
                        total={Number(item.total)}
                        notes={item.notes}
                      />
                    ))
                  ) : (
                    <div className="rounded-xl border border-dashed border-[#dfe7e1] p-4 text-xs text-[#89958f]">
                      No item details were returned by the API.
                    </div>
                  )}
                </div>

                {selectedOrder.notes && (
                  <div className="mt-3 rounded-xl bg-[#f7f9f8] p-3 text-xs text-[#66746c]">
                    <span className="font-semibold text-[#39483f]">Notes:</span>{" "}
                    {selectedOrder.notes}
                  </div>
                )}
              </div>

              <div className="mt-6 rounded-2xl border border-[#dfe9e2] bg-[#f7fbf8] p-4">
                <p className="text-xs font-semibold text-[#33433a]">Next action</p>
                <p className="mt-1 text-[10px] leading-5 text-[#89958f]">
                  {selectedOrder.status === "ready"
                    ? "Kitchen has marked this order ready. The waiter can serve it now."
                    : selectedOrder.status === "served"
                      ? "Order served. Continue to billing and payment when the table is ready to settle."
                      : "Take or add items for this table from POS. Billing and payment are handled separately."}
                </p>

                {selectedOrder.status === "ready" ? (
                  <button
                    type="button"
                    onClick={() => void handleServeOrder(selectedOrder)}
                    disabled={servingOrderId === selectedOrder.id}
                    className="mt-3 flex h-11 w-full items-center justify-center gap-2 rounded-xl bg-[#173f2d] text-xs font-semibold text-white transition hover:bg-[#123524] disabled:cursor-not-allowed disabled:opacity-60"
                  >
                    {servingOrderId === selectedOrder.id ? (
                      <RefreshCw size={14} className="animate-spin" />
                    ) : (
                      <Utensils size={14} />
                    )}
                    {servingOrderId === selectedOrder.id ? "Serving..." : "Serve order"}
                  </button>
                ) : selectedOrder.status === "served" ? (
                  <div className="mt-3 flex h-10 w-full items-center justify-center gap-2 rounded-xl bg-[#eef7f1] text-xs font-semibold text-[#28764f]">
                    <CheckCircle2 size={14} />
                    Order served
                  </div>
                ) : (
                  <button
                    type="button"
                    onClick={() => {
                      const table = selectedOrder.tableId
                        ? tables.find((item) => item.id === selectedOrder.tableId) ?? null
                        : null;
                      setSelectedOrder(null);
                      openTakeOrder(table);
                    }}
                    className="mt-3 flex h-10 w-full items-center justify-center gap-2 rounded-xl bg-[#173f2d] text-xs font-semibold text-white transition hover:bg-[#123524]"
                  >
                    <ShoppingBag size={14} />
                    {selectedOrder.table ? `Take order • ${selectedOrder.table}` : "Take order"}
                  </button>
                )}
              </div>

              <div className="mt-7">
                <p className="text-xs font-semibold uppercase tracking-[0.12em] text-[#8b9690]">
                  Order information
                </p>

                <div className="rounded-xl bg-[#f5f8f6] p-3 text-xs text-[#6e7b74]">
                  This screen is for waiter order-taking and order monitoring.
                  Billing and payment are intentionally kept out of the waiter flow.
                </div>              </div>
            </div>
          </div>
        </div>
      )}

    </main>
  );
}

function QuickMetric({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-2xl border border-[#e1e8e2] bg-white px-3.5 py-3 sm:px-4">
      <p className="text-[10px] font-medium text-[#89958f]">{label}</p>
      <p className="mt-1 text-xl font-semibold tracking-[-0.04em] text-[#213128]">
        {value}
      </p>
    </div>
  );
}

function StatusBadge({ status }: { status: OrderStatus }) {
  const config = statusConfig[status];
  const Icon = config.icon;

  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1.5 text-[10px] font-semibold ${config.bg} ${config.text}`}
    >
      <Icon size={11} />
      {config.label}
    </span>
  );
}

function OrderRow({
  order,
  onClick,
  onServe,
  serving,
}: {
  order: Order;
  onClick: () => void;
  onServe: () => void;
  serving: boolean;
}) {
  return (
    <tr
      onClick={onClick}
      className="cursor-pointer border-b border-[#edf0ee] transition last:border-b-0 hover:bg-[#fafcfb]"
    >
      <td className="px-5 py-4">
        <p className="text-sm font-semibold text-[#2c3c33]">
          #{order.orderNumber}
        </p>
        <p className="mt-1 text-[10px] text-[#909b95]">
          {order.time} • {order.elapsed}
        </p>
      </td>

      <td className="px-4 py-4">
        <p className="text-xs font-semibold text-[#3d4d44]">
          {order.customer}
        </p>
        <p className="mt-1 text-[10px] text-[#909b95]">
          {order.table ? `Table ${order.table}` : "No table"}
        </p>
      </td>

      <td className="px-4 py-4">
        <span className="text-xs font-medium text-[#68756e]">
          {order.type}
        </span>
      </td>

      <td className="px-4 py-4">
        <StatusBadge status={order.status} />
      </td>

      <td className="px-4 py-4 text-right">
        <p className="text-sm font-semibold text-[#293930]">
          {currency.format(order.amount)}
        </p>
        <p className="mt-1 text-[10px] text-[#909b95]">
          {order.items} qty
        </p>
      </td>

      <td className="px-5 py-4 text-right">
        <div className="flex items-center justify-end gap-2">
          {order.status === "ready" && (
            <button
              type="button"
              onClick={(event) => {
                event.stopPropagation();
                onServe();
              }}
              disabled={serving}
              className="rounded-lg bg-[#173f2d] px-2.5 py-1.5 text-[10px] font-semibold text-white transition hover:bg-[#123524] disabled:opacity-50"
            >
              {serving ? "Serving..." : "Serve"}
            </button>
          )}
          <button
            type="button"
            onClick={(event) => {
              event.stopPropagation();
              onClick();
            }}
            className="flex h-8 w-8 items-center justify-center rounded-lg text-[#89958f] hover:bg-[#f0f4f1]"
          >
            <MoreHorizontal size={16} />
          </button>
        </div>
      </td>
    </tr>
  );
}

function DetailBox({
  label,
  value,
  icon: Icon,
}: {
  label: string;
  value: string;
  icon: typeof Users;
}) {
  return (
    <div className="rounded-xl border border-[#e7ece9] bg-[#fafcfb] p-3">
      <div className="flex items-center gap-2 text-[#8a958f]">
        <Icon size={13} />
        <span className="text-[10px] font-medium">{label}</span>
      </div>
      <p className="mt-2 text-sm font-semibold text-[#34443b]">{value}</p>
    </div>
  );
}

function ItemRow({
  name,
  qty,
  price,
  total,
  notes,
}: {
  name: string;
  qty: number;
  price: number;
  total: number;
  notes?: string | null;
}) {
  return (
    <div className="rounded-xl border border-[#edf0ee] p-3">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="break-words text-xs font-semibold text-[#44534b]">{name}</p>
          <p className="mt-1 text-[10px] text-[#929c97]">
            Qty {qty} • {currency.format(price)} each
          </p>
        </div>
        <p className="shrink-0 text-xs font-semibold text-[#3a4a41]">
          {currency.format(total)}
        </p>
      </div>
      {notes && (
        <p className="mt-2 rounded-lg bg-[#f7f9f8] px-2.5 py-2 text-[10px] text-[#7f8b85]">
          {notes}
        </p>
      )}
    </div>
  );
}