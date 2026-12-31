
"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { createClient } from "@/lib/supabase/client";
import { createPOSOrder } from "@/lib/api/pos";
import OrdersHeader from "@/components/orders/OrdersHeader";
import OrdersStats from "@/components/orders/OrdersStats";
import OrdersTable from "@/components/orders/OrdersTable";
import TakeOrderDrawer from "@/components/orders/TakeOrderDrawer";
import OrderDetailsDrawer from "@/components/orders/OrderDetailsDrawer";
import { createStaffWebSocketTicket } from "@/lib/auth/websocket-ticket";
import type {
  ApiOrder,
  Order,
  OrderStatus,
  POSCategory,
  POSData,
  POSMenuItem,
  PosTable,
  WaiterCartItem,
} from "@/lib/orders/types";
import { API_URL } from "@/lib/orders/constants";
import { normalizeOrder } from "@/lib/orders/utils";

const supabase = createClient();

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

  const [takeOrderOpen, setTakeOrderOpen] = useState(false);
  const [takeOrderTable, setTakeOrderTable] = useState<PosTable | null>(null);
  const [posMenu, setPosMenu] = useState<POSMenuItem[]>([]);
  const [posCategories, setPosCategories] = useState<POSCategory[]>([]);
  const [menuSearch, setMenuSearch] = useState("");
  const [activeMenuCategory, setActiveMenuCategory] = useState("all");
  const [waiterCart, setWaiterCart] = useState<WaiterCartItem[]>([]);
  const [creatingWaiterOrder, setCreatingWaiterOrder] = useState(false);
  const [posSocketConnected, setPosSocketConnected] = useState(false);
  const [servingOrderId, setServingOrderId] = useState<string | null>(null);

  const loadOrders = useCallback(
    async (silent = false) => {
      if (!branchReady || !activeBranchId) return;

      if (silent) setRefreshing(true);
      else setLoading(true);

      try {
        setError("");

        const params = new URLSearchParams({
          period: "today",
          branch_id: activeBranchId,
        });

        const [ordersResponse, posResponse] = await Promise.all([
          apiFetch<{ success: true; orders: ApiOrder[] }>(
            `/pos/orders?${params.toString()}`,
          ),
          apiFetch<{
            success: true;
            branch?: { id: string };
            tables?: PosTable[];
          }>(`/pos?branch_id=${encodeURIComponent(activeBranchId)}`),
        ]);

        if (
          posResponse.branch?.id &&
          posResponse.branch.id !== activeBranchId
        ) {
          return;
        }

        const loadedTables = posResponse.tables ?? [];

        if (
          !loadedTables.every(
            (table) =>
              !table.branch_id || table.branch_id === activeBranchId,
          )
        ) {
          return;
        }

        setTables(loadedTables);

        const mapped = (ordersResponse.orders ?? [])
          .filter(
            (order) =>
              !order.branch_id || order.branch_id === activeBranchId,
          )
          .map((order) => normalizeOrder(order, loadedTables));

        setOrders(mapped);

        setSelectedOrder((current) =>
          current
            ? mapped.find((order) => order.id === current.id) ?? null
            : null,
        );
      } catch (err) {
        setError(
          err instanceof Error ? err.message : "Unable to load orders.",
        );
      } finally {
        setLoading(false);
        setRefreshing(false);
      }
    },
    [activeBranchId, branchReady],
  );

  useEffect(() => {
    const resolveBranch = () => {
      const branchId = window.localStorage.getItem("active_branch_id");
      setActiveBranchId(branchId);
      setBranchReady(Boolean(branchId));
    };

    resolveBranch();

    const clearBranchState = () => {
      setBranchReady(false);
      setOrders([]);
      setTables([]);
      setSelectedOrder(null);
      setError("");
    };

    const handleBranchChange = (event: Event) => {
      const customEvent = event as CustomEvent<{ branchId?: string }>;

      const branchId =
        customEvent.detail?.branchId ??
        window.localStorage.getItem("active_branch_id");

      clearBranchState();
      setActiveBranchId(branchId ?? null);

      window.setTimeout(() => {
        if (
          window.localStorage.getItem("active_branch_id") === branchId &&
          branchId
        ) {
          setBranchReady(true);
        }
      }, 0);
    };

    const handleStorage = (event: StorageEvent) => {
      if (event.key !== "active_branch_id") return;

      clearBranchState();
      setActiveBranchId(event.newValue);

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
    if (branchReady && activeBranchId) {
      void loadOrders();
    }
  }, [loadOrders, branchReady, activeBranchId]);

  // Keep the latest table list available to socket callbacks.
  const tablesRef = useMemo(() => ({ current: tables }), [tables]);
  tablesRef.current = tables;

  useEffect(() => {
    if (!branchReady || !activeBranchId) return;

    let socket: WebSocket | null = null;
    let reconnectTimer: number | null = null;
    let stopped = false;

    const connect = async () => {
      if (stopped) return;

      try {
        const base = process.env.NEXT_PUBLIC_POS_WS_URL?.replace(/\/$/, "");

        if (!base) {
          throw new Error(
            "NEXT_PUBLIC_POS_WS_URL is missing. Configure it in .env.local.",
          );
        }

        const ticket = await createStaffWebSocketTicket(
          activeBranchId,
          "pos",
        );

        if (stopped) return;

        const query = new URLSearchParams({
          branch_id: activeBranchId,
          ticket,
        });

        socket = new WebSocket(`${base}/ws/pos?${query.toString()}`);

        socket.onopen = () => {
          if (!stopped) setPosSocketConnected(true);
        };

        socket.onmessage = (event) => {
          try {
            const payload = JSON.parse(event.data);
            const incoming = payload?.order as ApiOrder | undefined;

            if (
              !incoming?.id ||
              (incoming.branch_id &&
                incoming.branch_id !== activeBranchId)
            ) {
              return;
            }

            const normalized = normalizeOrder(
              incoming,
              tablesRef.current,
            );

            const terminal = ["cancelled", "completed"].includes(
              String(incoming.status).toLowerCase(),
            );

            setOrders((current) => {
              const next = current.filter(
                (item) => item.id !== incoming.id,
              );

              return terminal ? next : [normalized, ...next];
            });

            setSelectedOrder((current) =>
              !current || current.id !== incoming.id
                ? current
                : terminal
                  ? null
                  : normalized,
            );
          } catch {
            // Ignore malformed websocket messages.
          }
        };

        socket.onerror = () => {
          if (!stopped) setPosSocketConnected(false);
        };

        socket.onclose = () => {
          if (stopped) return;

          setPosSocketConnected(false);
          reconnectTimer = window.setTimeout(connect, 2500);
        };
      } catch (error) {
        if (stopped) return;

        console.error("[POS WebSocket] Connection failed:", error);
        setPosSocketConnected(false);
        reconnectTimer = window.setTimeout(connect, 2500);
      }
    };

    void connect();

    return () => {
      stopped = true;

      if (reconnectTimer !== null) {
        window.clearTimeout(reconnectTimer);
      }

      socket?.close();
      setPosSocketConnected(false);
    };
  }, [activeBranchId, branchReady]);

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
      setError(
        err instanceof Error ? err.message : "Unable to load POS menu.",
      );
    }
  }, [activeBranchId]);

  useEffect(() => {
    if (takeOrderOpen && activeBranchId) {
      void loadPOSMenu();
    }
  }, [takeOrderOpen, activeBranchId, loadPOSMenu]);

  const addToWaiterCart = (item: POSMenuItem) => {
    setWaiterCart((current) => {
      const existing = current.find(
        (cartItem) => cartItem.id === item.id,
      );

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
  };

  const changeWaiterCartQuantity = (
    itemId: string,
    delta: number,
  ) => {
    setWaiterCart((current) =>
      current
        .map((item) =>
          item.id === itemId
            ? { ...item, quantity: item.quantity + delta }
            : item,
        )
        .filter((item) => item.quantity > 0),
    );
  };

  const confirmWaiterOrder = async () => {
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

      const created = result.order as ApiOrder;

      setOrders((current) => [
        normalizeOrder(created, tables),
        ...current.filter((order) => order.id !== created.id),
      ]);

      setTakeOrderOpen(false);
      setTakeOrderTable(null);
      setWaiterCart([]);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Unable to create order.",
      );
    } finally {
      setCreatingWaiterOrder(false);
    }
  };

  const handleServeOrder = async (order: Order) => {
    if (order.status !== "ready") return;

    try {
      setServingOrderId(order.id);
      setError("");

      const response = await apiFetch<{
        success: true;
        order: ApiOrder;
      }>(
        `/pos/orders/${encodeURIComponent(order.id)}/serve`,
        {
          method: "POST",
          body: JSON.stringify({}),
        },
      );

      const updated = normalizeOrder(response.order, tables);

      setOrders((current) =>
        current.map((item) =>
          item.id === updated.id ? updated : item,
        ),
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
  };

  return (
    <main className="app-workspace">
      <section className="app-main min-h-screen">
        <div className="app-content">
          <OrdersHeader
            refreshing={refreshing}
            onTakeOrder={() => openTakeOrder()}
          />

          {error && (
            <div
              role="alert"
              className="mt-5 flex items-center justify-between gap-4 rounded-md border border-[var(--err)]/30 bg-[var(--status-offline-bg)] px-4 py-3 text-xs text-[var(--err)]"
            >
              <span>{error}</span>
              <button
                onClick={() => setError("")}
                className="shrink-0 font-semibold hover:underline"
              >
                Dismiss
              </button>
            </div>
          )}

          <OrdersStats
            active={activeOrders}
            preparing={statusCount("preparing")}
            ready={statusCount("ready")}
            served={statusCount("served")}
            connected={posSocketConnected}
          />

          <div className="app-card mt-4 flex flex-wrap items-center justify-between gap-3">
            <div>
              <p className="app-muted text-xs font-semibold uppercase tracking-[0.12em]">
                Waiter workspace
              </p>
              <p className="mt-1 text-sm font-semibold text-[var(--ink)]">
                Today&apos;s live orders
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <span className="app-status app-status-online">
                Waiter only
              </span>

              <span
                className={`app-status ${posSocketConnected
                    ? "app-status-online"
                    : "app-status-warning"
                  }`}
              >
                {posSocketConnected ? "Live" : "Connecting"}
              </span>
            </div>
          </div>

          <OrdersTable
            orders={orders}
            loading={loading}
            servingOrderId={servingOrderId}
            onSelect={setSelectedOrder}
            onServe={(order) => void handleServeOrder(order)}
          />

          <div className="app-panel mt-4">
            <p className="app-card-title">Restaurant flow</p>
            <p className="app-muted mt-1 text-xs">
              Waiter takes orders • Kitchen prepares • Billing is handled
              separately • Live updates enabled
            </p>
          </div>
        </div>
      </section>

      {takeOrderOpen && (
        <TakeOrderDrawer
          tables={tables}
          categories={posCategories}
          menu={posMenu}
          selectedTable={takeOrderTable}
          cart={waiterCart}
          menuSearch={menuSearch}
          activeCategory={activeMenuCategory}
          creating={creatingWaiterOrder}
          onClose={() => setTakeOrderOpen(false)}
          onSelectTable={setTakeOrderTable}
          onSelectCategory={setActiveMenuCategory}
          onSearch={setMenuSearch}
          onAdd={addToWaiterCart}
          onQuantityChange={changeWaiterCartQuantity}
          onConfirm={() => void confirmWaiterOrder()}
        />
      )}

      {selectedOrder && (
        <OrderDetailsDrawer
          order={selectedOrder}
          tables={tables}
          serving={servingOrderId === selectedOrder.id}
          onClose={() => setSelectedOrder(null)}
          onServe={() => void handleServeOrder(selectedOrder)}
          onTakeOrder={(table) => {
            setSelectedOrder(null);
            openTakeOrder(table);
          }}
        />
      )}
    </main>
  );
}
