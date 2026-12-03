"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import {
  Check,
  ChevronRight,
  CreditCard,
  Minus,
  Plus,
  RefreshCw,
  Search,
  ShoppingBag,
  Utensils,
  X,
  ReceiptText,
} from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { createPOSOrder } from "@/lib/api/pos";
import { Toaster, toast } from "sonner";

type OrderType = "dine_in" | "takeaway" | "delivery";
type PaymentMethod = "cash" | "card" | "upi" | "other";

type POSTable = {
  id: string;
  branch_id: string;
  table_number: string;
  capacity: number;
  status: string;
  created_at?: string;
  updated_at?: string;
};

type POSCategory = {
  id: string;
  restaurant_id: string;
  name: string;
  description?: string | null;
  sort_order?: number;
  is_active?: boolean;
  created_at?: string;
  updated_at?: string;
};

type POSMenuItem = {
  id: string;
  restaurant_id: string;
  category_id: string;
  name: string;
  description?: string | null;
  price: number;
  tax_rate?: number | null;
  item_type?: string | null;
  image_url?: string | null;
  is_available?: boolean;
  is_popular?: boolean;
  sort_order?: number;
};

type POSData = {
  success?: boolean;
  restaurant: {
    id: string;
    name: string;
    currency?: string;
  };
  branch: {
    id: string;
    restaurant_id: string;
    name: string;
    code: string;
    is_active: boolean;
  };
  tables: POSTable[];
  menu: {
    categories: POSCategory[];
    items: POSMenuItem[];
  };
};

type CartItem = {
  id: string;
  name: string;
  price: number;
  tax: number;
  quantity: number;
  notes?: string;
  category?: string | null;
};

type ActiveOrder = {
  id: string;
  branch_id?: string | null;
  order_type?: OrderType | string | null;
  order_number: number | string;
  status: string;
  table_id?: string | null;
  session_id?: string | null;
  subtotal?: number;
  discount?: number;
  tax?: number;
  total?: number;
  payment_status?: "unpaid" | "partial" | "paid" | string | null;
  paid_amount?: number;
  remaining_amount?: number;
  payment_method?: PaymentMethod | string | null;
  notes?: string | null;
  items?: Array<{
    id?: string;
    item_name: string;
    quantity: number;
    unit_price: number;
    total?: number;
    notes?: string | null;
  }>;
  order_items?: Array<{
    id?: string;
    item_name: string;
    quantity: number;
    unit_price: number;
    total?: number;
    notes?: string | null;
  }>;
};

type TableSession = {
  id: string;
  restaurant_id: string;
  branch_id: string;
  table_id: string;
  customer_id?: string | null;
  customer_name?: string | null;
  customer_phone?: string | null;
  status: "open" | "closed" | string;
  opened_at?: string;
  closed_at?: string | null;
  created_by?: string;
};

type SessionResponse = {
  success: boolean;
  session: TableSession | null;
  orders: ActiveOrder[];
};

type SessionBill = {
  session: TableSession;
  orders: ActiveOrder[];
  items: Array<{
    id?: string;
    order_id?: string;
    order_number?: number | string;
    item_name: string;
    quantity: number;
    unit_price: number;
    total?: number;
    notes?: string | null;
  }>;
  subtotal: number;
  discount: number;
  tax: number;
  delivery_charge: number;
  total: number;
};

const API_URL = (
  process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:4000/api/v1"
).replace(/\/$/, "");

function money(value: number, currency = "INR") {
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency,
    maximumFractionDigits: 2,
  }).format(value);
}

function statusLabel(status: string) {
  return status.replace(/_/g, " ").replace(/\b\w/g, (c) => c.toUpperCase());
}

function paymentStatusLabel(status?: string | null) {
  switch ((status ?? "unpaid").toLowerCase()) {
    case "paid":
      return "Paid";
    case "partial":
      return "Partial";
    default:
      return "Unpaid";
  }
}

function paymentStatusClass(status?: string | null) {
  switch ((status ?? "unpaid").toLowerCase()) {
    case "paid":
      return "bg-emerald-100 text-emerald-700";
    case "partial":
      return "bg-amber-100 text-amber-700";
    default:
      return "bg-slate-100 text-slate-600";
  }
}

function enrichOrderPayment(order: ActiveOrder): ActiveOrder {
  const total = Math.max(0, Number(order.total ?? 0));
  const paid = Math.max(0, Number(order.paid_amount ?? 0));
  const remaining =
    order.remaining_amount != null
      ? Math.max(0, Number(order.remaining_amount))
      : Math.max(0, total - paid);

  const payment_status =
    order.payment_status ??
    (total > 0 && paid >= total
      ? "paid"
      : paid > 0
        ? "partial"
        : "unpaid");

  return {
    ...order,
    paid_amount: paid,
    remaining_amount: remaining,
    payment_status,
  };
}

async function authenticatedRequest<T>(
  endpoint: string,
  options: RequestInit = {},
): Promise<T> {
  const supabase = createClient();
  const {
    data: { session },
    error,
  } = await supabase.auth.getSession();

  if (error) throw new Error(error.message);
  if (!session?.access_token) {
    throw new Error("Your session has expired. Please sign in again.");
  }

  let response: Response;
  try {
    response = await fetch(`${API_URL}${endpoint}`, {
      ...options,
      headers: {
        Accept: "application/json",
        "Content-Type": "application/json",
        Authorization: `Bearer ${session.access_token}`,
        ...(options.headers ?? {}),
      },
    });
  } catch {
    throw new Error(
      "Unable to connect to the Bombay Desk backend. Make sure the API is running on port 4000.",
    );
  }

  const contentType = response.headers.get("content-type") ?? "";
  const payload: unknown = contentType.includes("application/json")
    ? await response.json()
    : await response.text();

  if (!response.ok) {
    const message =
      typeof payload === "object" &&
      payload !== null &&
      "message" in payload
        ? String(
            (payload as { message?: unknown }).message ??
              "Request failed",
          )
        : `Request failed with status ${response.status}`;

    throw new Error(message);
  }

  return payload as T;
}

async function getTableSession(
  tableId: string,
  branchId: string,
) {
  return authenticatedRequest<SessionResponse>(
    `/pos/tables/${encodeURIComponent(tableId)}/session?branch_id=${encodeURIComponent(branchId)}`,
  );
}

async function getPOSOrders(branchId: string) {
  return authenticatedRequest<{ success: boolean; orders: ActiveOrder[] }>(
    `/pos/kitchen/orders?branch_id=${encodeURIComponent(branchId)}`,
  );
}

async function getOrderBill(orderId: string, branchId: string) {
  return authenticatedRequest<{
    success: boolean;
    bill: {
      orders: ActiveOrder[];
      subtotal: number;
      discount: number;
      tax: number;
      delivery_charge: number;
      total: number;
      payment_status?: "unpaid" | "partial" | "paid" | string | null;
      paid_amount?: number;
      remaining_amount?: number;
      payment_method?: PaymentMethod | string | null;
    };
  }>(
    `/pos/orders/${encodeURIComponent(orderId)}/bill?branch_id=${encodeURIComponent(branchId)}`,
  );
}

async function payOrder(
  orderId: string,
  branchId: string,
  payload: {
    method: PaymentMethod;
    amount: number;
    reference?: string | null;
  },
) {
  return authenticatedRequest<{
    success: boolean;
    message: string;
    total: number;
    paid: number;
    remaining?: number;
    change: number;
    payment_status?: "unpaid" | "partial" | "paid" | string;
  }>(`/pos/orders/${encodeURIComponent(orderId)}/payment`, {
    method: "POST",
    body: JSON.stringify({
      branch_id: branchId,
      ...payload,
    }),
  });
}

async function getSessionBill(
  sessionId: string,
  branchId: string,
) {
  return authenticatedRequest<{ success: boolean; bill: SessionBill }>(
    `/pos/sessions/${encodeURIComponent(sessionId)}/bill?branch_id=${encodeURIComponent(branchId)}`,
  );
}

async function paySession(
  sessionId: string,
  branchId: string,
  payload: {
    method: PaymentMethod;
    amount: number;
    reference?: string | null;
  },
) {
  return authenticatedRequest<{
    success: boolean;
    message: string;
    total: number;
    paid: number;
    change: number;
    table?: POSTable | null;
  }>(`/pos/sessions/${encodeURIComponent(sessionId)}/payment`, {
    method: "POST",
    body: JSON.stringify({
      branch_id: branchId,
      ...payload,
    }),
  });
}

export default function POSPage() {
  const [activeBranchId, setActiveBranchId] = useState<string | null>(null);
  const [branchInitialized, setBranchInitialized] = useState(false);

  const [data, setData] = useState<POSData | null>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [activeCategory, setActiveCategory] = useState("all");
  const [search, setSearch] = useState("");
  const [cart, setCart] = useState<CartItem[]>([]);
  const [orderType, setOrderType] = useState<OrderType>("dine_in");
  const [selectedTable, setSelectedTable] = useState<POSTable | null>(null);
  const [tableSession, setTableSession] = useState<TableSession | null>(null);
  const [sessionOrders, setSessionOrders] = useState<ActiveOrder[]>([]);
  const [posOrders, setPosOrders] = useState<ActiveOrder[]>([]);
  const [selectedOrder, setSelectedOrder] = useState<ActiveOrder | null>(null);
  const [orderBillOpen, setOrderBillOpen] = useState(false);
  const [loadingOrders, setLoadingOrders] = useState(false);
  const [posSocketStatus, setPosSocketStatus] = useState<"connecting" | "connected" | "disconnected">("disconnected");
  const [loadingSession, setLoadingSession] = useState(false);

  const [discount, setDiscount] = useState(0);
  const [notes, setNotes] = useState("");
  const [creatingOrder, setCreatingOrder] = useState(false);

  const [billOpen, setBillOpen] = useState(false);
  const [bill, setBill] = useState<SessionBill | null>(null);
  const [paymentMethod, setPaymentMethod] =
    useState<PaymentMethod>("cash");
  const [paymentReference, setPaymentReference] = useState("");
  const [processingPayment, setProcessingPayment] = useState(false);
  const [liveOrdersOpen, setLiveOrdersOpen] = useState(false);
  const [cartOpen, setCartOpen] = useState(false);
  const [cartView, setCartView] = useState<"order" | "bill">("order");
  const [orderBill, setOrderBill] = useState<{
    orders: ActiveOrder[];
    subtotal: number;
    discount: number;
    tax: number;
    delivery_charge: number;
    total: number;
    payment_status?: "unpaid" | "partial" | "paid" | string | null;
    paid_amount?: number;
    remaining_amount?: number;
    payment_method?: PaymentMethod | string | null;
  } | null>(null);
  const [loadingOrderBill, setLoadingOrderBill] = useState(false);

  const loadPOS = useCallback(async (refresh = false) => {
    if (!activeBranchId) {
      setData(null);
      setLoading(false);
      setRefreshing(false);
      return;
    }

    try {
      if (refresh) setRefreshing(true);
      else setLoading(true);

      setError(null);

      const result = await authenticatedRequest<POSData>(
        `/pos?branch_id=${encodeURIComponent(activeBranchId)}`,
      );

      if (!result?.branch?.id) {
        throw new Error(
          "POS loaded, but no active branch was returned by the backend.",
        );
      }

      if (result.branch.id !== activeBranchId) {
        throw new Error(
          "POS returned data for a different branch. Please refresh and try again.",
        );
      }

      setData({
        success: result.success,
        restaurant: result.restaurant,
        branch: result.branch,
        tables: Array.isArray(result.tables) ? result.tables : [],
        menu: {
          categories: Array.isArray(result.menu?.categories)
            ? result.menu.categories
            : [],
          items: Array.isArray(result.menu?.items)
            ? result.menu.items
            : [],
        },
      });
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unable to load POS.");
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [activeBranchId]);

  const loadPOSOrders = useCallback(async (silent = false) => {
    if (!activeBranchId) {
      setPosOrders([]);
      return;
    }

    try {
      if (!silent) setLoadingOrders(true);
      const result = await getPOSOrders(activeBranchId);
      setPosOrders(
        (result.orders ?? [])
          .filter(
            (order) =>
              !order.branch_id || order.branch_id === activeBranchId,
          )
          .map(enrichOrderPayment),
      );
    } catch (err) {
      if (!silent) {
        setError(
          err instanceof Error ? err.message : "Unable to load POS orders.",
        );
      }
    } finally {
      if (!silent) setLoadingOrders(false);
    }
  }, [activeBranchId]);

  const loadTableSession = useCallback(
    async (tableId: string, branchId: string) => {
      try {
      setLoadingSession(true);
      setError(null);

        const result = await getTableSession(tableId, branchId);

        if (result.session && result.session.branch_id !== branchId) {
          throw new Error(
            "The selected table session belongs to another branch.",
          );
        }

        setTableSession(result.session);
        setSessionOrders(result.orders ?? []);
      } catch (err) {
        setTableSession(null);
        setSessionOrders([]);
        setError(
          err instanceof Error
            ? err.message
            : "Unable to load table session.",
        );
      } finally {
        setLoadingSession(false);
      }
    },
    [],
  );

  /*
   * Branch selection is owned by the sidebar.
   * The sidebar persists active_branch_id in localStorage and dispatches
   * a "branch-changed" event. POS listens to both so branch switching
   * works without requiring a separate BranchContext provider.
   */
  useEffect(() => {
    const readBranch = () => {
      const branchId = window.localStorage.getItem("active_branch_id");

      setActiveBranchId(branchId || null);
      setBranchInitialized(true);
    };

    readBranch();

    const handleBranchChanged = (
      event: Event,
    ) => {
      const customEvent =
        event as CustomEvent<{
          branchId?: string;
          restaurantId?: string;
        }>;

      const branchId =
        customEvent.detail?.branchId ||
        window.localStorage.getItem("active_branch_id");

      setActiveBranchId(branchId || null);
      setBranchInitialized(true);
    };

    window.addEventListener(
      "branch-changed",
      handleBranchChanged,
    );

    window.addEventListener(
      "storage",
      readBranch,
    );

    return () => {
      window.removeEventListener(
        "branch-changed",
        handleBranchChanged,
      );

      window.removeEventListener(
        "storage",
        readBranch,
      );
    };
  }, []);

  useEffect(() => {
    if (!branchInitialized || !activeBranchId) {
      if (branchInitialized) {
        setData(null);
        setLoading(false);
      }
      return;
    }

    setSelectedTable(null);
    setTableSession(null);
    setSessionOrders([]);
    setBill(null);
    setBillOpen(false);
    setCart([]);
    setDiscount(0);
    setNotes("");
    setError(null);
    

    void loadPOS();
    void loadPOSOrders();
  }, [branchInitialized, activeBranchId, loadPOS, loadPOSOrders]);


  /*
   * POS realtime channel.
   *
   * The POS listens to /api/v1/ws/pos for branch-scoped order events.
   * REST is used only for the initial snapshot and manual refresh; order
   * updates are driven by WebSocket events.
   */
  useEffect(() => {
    if (!branchInitialized || !activeBranchId) return;

    let socket: WebSocket | null = null;
    let reconnectTimer: number | null = null;
    let stopped = false;

    setPosSocketStatus("connecting");

    const getWebSocketUrl = async () => {
      const supabase = createClient();
      const {
        data: { session },
      } = await supabase.auth.getSession();

      const explicit = process.env.NEXT_PUBLIC_POS_WS_URL?.replace(/\/$/, "");
      const base = explicit
        ? explicit
        : API_URL.replace(/^https?:/i, (protocol) => protocol.toLowerCase() === "https:" ? "wss:" : "ws:");

      const query = new URLSearchParams({
        branch_id: activeBranchId,
      });

      if (session?.access_token) {
        query.set("token", session.access_token);
      }

      return `${base}/ws/pos?${query.toString()}`;
    };

    const connect = async () => {
      if (stopped) return;

      try {
        const url = await getWebSocketUrl();
        socket = new WebSocket(url);

        socket.onopen = () => {
          if (stopped) return;
          setPosSocketStatus("connected");
        };

        socket.onmessage = (event) => {
          try {
            const payload = JSON.parse(event.data);
            const eventType = payload?.type ?? payload?.event;
            const order = payload?.order as ActiveOrder | undefined;

            if (!order?.id) return;

            if (order.branch_id && order.branch_id !== activeBranchId) return;

            setPosOrders((current) => {
              const next = current.filter((item) => item.id !== order.id);

              if (
                ["cancelled", "completed", "paid"].includes(
                  String(order.status).toLowerCase(),
                )
              ) {
                return next;
              }

              const existing = current.find((item) => item.id === order.id);
              const mergedOrder = enrichOrderPayment({
                ...(existing ?? {}),
                ...order,
                payment_status:
                  order.payment_status ?? existing?.payment_status,
                paid_amount: order.paid_amount ?? existing?.paid_amount,
                remaining_amount:
                  order.remaining_amount ?? existing?.remaining_amount,
                payment_method:
                  order.payment_method ?? existing?.payment_method,
              } as ActiveOrder);

              return [mergedOrder, ...next];
            });

            const label =
              order.order_type === "takeaway"
                ? "Takeaway"
                : order.order_type === "delivery"
                  ? "Delivery"
                  : "Dine-in";

            if (
              eventType === "order.confirmed" ||
              eventType === "order.created"
            ) {
              toast.success(
                `#${order.order_number} · ${label} order is confirmed.`,
              );
            } else if (
              eventType === "order.preparing" ||
              eventType === "order.ready" ||
              eventType === "order.status_changed"
            ) {
              toast.info(
                `#${order.order_number} · ${statusLabel(order.status)}.`,
              );
            }
          } catch {
            // Ignore malformed websocket messages.
          }
        };

        socket.onerror = () => {
          setPosSocketStatus("disconnected");
        };

        socket.onclose = () => {
          setPosSocketStatus("disconnected");

          if (!stopped) {
            reconnectTimer = window.setTimeout(connect, 2500);
          }
        };
      } catch {
          setPosSocketStatus("disconnected");
        if (!stopped) {
          reconnectTimer = window.setTimeout(connect, 2500);
        }
      }
    };

    void connect();

    return () => {
      stopped = true;
      setPosSocketStatus("disconnected");

      if (reconnectTimer !== null) {
        window.clearTimeout(reconnectTimer);
      }

      socket?.close();
    };
  }, [branchInitialized, activeBranchId]);

  const categories = data?.menu?.categories ?? [];
  const menuItems = data?.menu?.items ?? [];
  const tables = data?.tables ?? [];
  const currency = data?.restaurant?.currency ?? "INR";

  const filteredItems = useMemo(() => {
    const q = search.trim().toLowerCase();

    return menuItems.filter((item) => {
      const available = item.is_available ?? true;

      const categoryMatch =
        activeCategory === "all" ||
        item.category_id === activeCategory;

      const searchMatch =
        !q ||
        item.name.toLowerCase().includes(q) ||
        (item.description ?? "").toLowerCase().includes(q);

      return available && categoryMatch && searchMatch;
    });
  }, [menuItems, activeCategory, search]);

  const subtotal = useMemo(
    () => cart.reduce((sum, item) => sum + item.price * item.quantity, 0),
    [cart],
  );

  const tax = useMemo(
    () =>
      cart.reduce(
        (sum, item) =>
          sum + item.price * item.quantity * (item.tax / 100),
        0,
      ),
    [cart],
  );

  const total = Math.max(
    0,
    subtotal + tax - Math.max(0, discount),
  );

  const sessionTotal = useMemo(
    () =>
      sessionOrders.reduce(
        (sum, order) => sum + Number(order.total ?? 0),
        0,
      ),
    [sessionOrders],
  );

  const orderTypeLabel = useMemo(() => {
    if (orderType === "takeaway") return "Takeaway Order";
    if (orderType === "delivery") return "Delivery Order";
    return selectedTable
      ? `Table ${selectedTable.table_number}`
      : "Dine-in Order";
  }, [orderType, selectedTable]);

  function addToCart(item: POSMenuItem) {
    setError(null);

    setCart((current) => {
      const existing = current.find((x) => x.id === item.id);

      if (existing) {
        return current.map((x) =>
          x.id === item.id
            ? { ...x, quantity: x.quantity + 1 }
            : x,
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
          category:
            categories.find(
              (category) => category.id === item.category_id,
            )?.name ?? null,
        },
      ];
    });
  }

  function changeQuantity(id: string, delta: number) {
    setCart((current) =>
      current
        .map((item) =>
          item.id === id
            ? { ...item, quantity: item.quantity + delta }
            : item,
        )
        .filter((item) => item.quantity > 0),
    );
  }

  function resetCart() {
    setCart([]);
    setDiscount(0);
    setNotes("");
    setCartView("order");
    setCartOpen(false);
  }

  function handleTableSelect(table: POSTable) {
    if (!activeBranchId || table.branch_id !== activeBranchId) {
      setError("This table does not belong to the active branch.");
      return;
    }

    setError(null);
    
    setSelectedTable(table);

    if (table.status === "occupied") {
      void loadTableSession(table.id, activeBranchId);
    } else {
      setTableSession(null);
      setSessionOrders([]);
    }
  }

  async function handleCreateOrder() {
    if (!activeBranchId) {
      setError("No active branch is selected.");
      return;
    }

    if (!cart.length) {
      setError("Add at least one menu item.");
      return;
    }

    if (orderType === "dine_in" && !selectedTable) {
      setError("Select a table for dine-in.");
      return;
    }

    try {
      setCreatingOrder(true);
      setError(null);
      

      const result = await createPOSOrder({
        order_type: orderType,
        branch_id: activeBranchId,
        table_id:
          orderType === "dine_in"
            ? selectedTable?.id ?? null
            : null,
        notes: notes.trim() || null,
        discount: Math.max(0, Number(discount) || 0),
        items: cart.map((item) => ({
          menu_item_id: item.id,
          quantity: item.quantity,
          unit_price: item.price,
          tax_rate: item.tax,
          notes: item.notes ?? null,
        })),
      });

      if (!result.order) {
        throw new Error(
          "Order was created without order data.",
        );
      }

      
      setPosOrders((current) => [
        result.order as ActiveOrder,
        ...current.filter((order) => order.id !== result.order!.id),
      ]);
      toast.success(
        `#${result.order.order_number} confirmed successfully.`,
      );

      resetCart();

      if (orderType === "dine_in" && selectedTable) {
        const refreshedTable =
          selectedTable;

        setSelectedTable({
          ...refreshedTable,
          branch_id: activeBranchId,
          status: "occupied",
        });

        await loadTableSession(selectedTable.id, activeBranchId);
      }
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Unable to create order.",
      );
    } finally {
      setCreatingOrder(false);
    }
  }


  async function openOrderBill(order: ActiveOrder) {
    if (!activeBranchId) {
      setError("No active branch is selected.");
      return;
    }

    try {
      // Prevent the cart and payment sheet from overlapping.
      setCartOpen(false);
      setLiveOrdersOpen(false);
      setLoadingOrderBill(true);
      setError(null);

      // Dine-in orders use the same cart surface for the table-session bill.
      // This keeps the POS flow: current order -> bill -> payment.
      if (order.session_id) {
        const sessionResult = await getSessionBill(
          order.session_id,
          activeBranchId,
        );

        const session = sessionResult.bill.session;

        setSelectedOrder(enrichOrderPayment(order));
        setTableSession(session);
        setSessionOrders(sessionResult.bill.orders ?? []);
        setBill(sessionResult.bill);
        setCartView("bill");
        setCartOpen(true);

        const sessionTable = tables.find(
          (table) => table.id === session.table_id,
        );

        if (sessionTable) {
          setSelectedTable(sessionTable);
          setOrderType("dine_in");
        }

        return;
      }

      const result = await getOrderBill(order.id, activeBranchId);
      const billOrder = result.bill.orders?.[0]
        ? enrichOrderPayment(result.bill.orders[0])
        : enrichOrderPayment(order);

      setSelectedOrder(billOrder);
      setOrderBill({
        ...result.bill,
        payment_status:
          result.bill.payment_status ?? billOrder.payment_status,
        paid_amount:
          result.bill.paid_amount ?? billOrder.paid_amount,
        remaining_amount:
          result.bill.remaining_amount ?? billOrder.remaining_amount,
        payment_method:
          result.bill.payment_method ?? billOrder.payment_method,
      });
      setOrderBillOpen(true);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Unable to load order bill.",
      );
    } finally {
      setLoadingOrderBill(false);
    }
  }

  async function handlePayment() {
    if (!tableSession || !bill || !activeBranchId) {
      setError("No active table session is available for payment.");
      return;
    }

    const amount = Math.max(0, Number(bill.total ?? 0));
    if (amount <= 0) {
      setError("There is no amount due for this table.");
      return;
    }

    try {
      setProcessingPayment(true);
      setError(null);
      

      await paySession(tableSession.id, activeBranchId, {
        method: paymentMethod,
        amount,
        reference: paymentReference.trim() || null,
      });
      toast.success(`Payment completed for Table ${selectedTable?.table_number ?? "—"}.`);
      setBillOpen(false);
      setCartOpen(false);
      setCartView("order");
      setBill(null);
      setPaymentReference("");
      setPaymentMethod("cash");
      setTableSession(null);
      setSessionOrders([]);
      setSelectedTable(null);

      // Refresh table/session state and live POS orders immediately.
      await Promise.all([
        loadPOS(true),
        loadPOSOrders(true),
      ]);
    } catch (err) {
      toast.error(
        err instanceof Error
          ? err.message
          : "Unable to complete table payment.",
      );
    } finally {
      setProcessingPayment(false);
    }
  }

  async function handleOrderPayment() {
    if (!selectedOrder || !orderBill || !activeBranchId) return;

    try {
      setProcessingPayment(true);
      setError(null);

      const remainingAmount = Math.max(
        0,
        Number(
          orderBill.remaining_amount ??
            selectedOrder.remaining_amount ??
            orderBill.total ??
            selectedOrder.total ??
            0,
        ),
      );

      if (remainingAmount <= 0) {
        setOrderBillOpen(false);
        setOrderBill(null);
        setSelectedOrder(null);
        await loadPOSOrders(true);
        return;
      }

      const result = await payOrder(
        selectedOrder.id,
        activeBranchId,
        {
          method: paymentMethod,
          amount: remainingAmount,
          reference: paymentReference.trim() || null,
        },
      );

      // Remove the paid order immediately from the live POS list.
      setPosOrders((current) =>
        current.filter((order) => order.id !== selectedOrder.id),
      );

      setOrderBillOpen(false);
      setOrderBill(null);
      setSelectedOrder(null);
      setPaymentReference("");

      toast.success(
        result.change > 0
          ? `#${selectedOrder.order_number} paid. Change: ${money(result.change, currency)}.`
          : `#${selectedOrder.order_number} paid successfully.`,
      );

      // WebSocket updates the live-order list immediately.
      void loadPOS(true);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Unable to complete payment.",
      );
    } finally {
      setProcessingPayment(false);
    }
  }

  async function openSessionBill() {
    if (!tableSession) {
      setError("No active table session.");
      return;
    }

    if (!activeBranchId || tableSession.branch_id !== activeBranchId) {
      setError("This table session belongs to another branch. Please select the correct branch.");
      return;
    }

    setError(null);

    const instantItems = sessionOrders.flatMap((order) =>
      (order.order_items ?? order.items ?? []).map((item) => ({
        id: item.id,
        order_id: order.id,
        order_number: order.order_number,
        item_name: item.item_name,
        quantity: Number(item.quantity ?? 0),
        unit_price: Number(item.unit_price ?? 0),
        total: Number(item.total ?? Number(item.unit_price ?? 0) * Number(item.quantity ?? 0)),
        notes: item.notes ?? null,
      })),
    );

    const instantBill: SessionBill = {
      session: tableSession,
      orders: sessionOrders,
      items: instantItems,
      subtotal: sessionOrders.reduce((sum, order) => sum + Number(order.subtotal ?? order.total ?? 0), 0),
      discount: sessionOrders.reduce((sum, order) => sum + Number(order.discount ?? 0), 0),
      tax: sessionOrders.reduce((sum, order) => sum + Number(order.tax ?? 0), 0),
      delivery_charge: 0,
      total: sessionTotal,
    };

    setBill(instantBill);
    setCartView("bill");
    setCartOpen(true);

    try {
      const result = await getSessionBill(tableSession.id, activeBranchId);
      if (result.bill) setBill(result.bill);
    } catch (err) {
      setError(
        err instanceof Error
          ? `Bill refresh failed. Showing the current order total. ${err.message}`
          : "Bill refresh failed. Showing the current order total.",
      );
    }
  }

  function returnToCurrentOrder() {
    setCartView("order");
    setBill(null);
  }

  // The cart is intentionally a single two-state surface:
  // order -> bill. Printing always goes to the local thermal Print Agent;
  // the browser print dialog is never opened.


  async function printBillToThermal(targetBill: SessionBill) {
    if (!activeBranchId) return;

    try {
      const printResult = await authenticatedRequest<{
        success: boolean;
        jobId?: string;
        message?: string;
        printerName?: string;
      }>("/print/bill", {
        method: "POST",
        body: JSON.stringify({
          branchId: activeBranchId,
          restaurantName: data?.restaurant?.name ?? "RESTOPOS",
          branchName: data?.branch?.name ?? null,
          orderType: "dine_in",
          tableNumber: selectedTable?.table_number ?? null,
          sessionId: targetBill.session?.id ?? tableSession?.id ?? null,
          orderNumbers: targetBill.orders.map((order) => order.order_number),
          createdAt: new Date().toISOString(),
          items: bill.items.map((item) => ({
            name: item.item_name,
            quantity: Number(item.quantity ?? 0),
            unitPrice: Number(item.unit_price ?? 0),
            total: Number(
              item.total ??
                Number(item.unit_price ?? 0) * Number(item.quantity ?? 0),
            ),
            orderNumber: item.order_number ?? null,
            note: item.notes ?? null,
          })),
          subtotal: Number(targetBill.subtotal ?? 0),
          tax: Number(targetBill.tax ?? 0),
          discount: Number(targetBill.discount ?? 0),
          deliveryCharge: Number(targetBill.delivery_charge ?? 0),
          total: Number(targetBill.total ?? 0),
          copies: 1,
        }),
      });

      toast.success(
        printResult.message ?? "Bill sent to the thermal printer.",
      );
    } catch (err) {
      toast.error(
        err instanceof Error ? err.message : "Unable to print bill.",
      );
    }
  }

  async function handlePrintBill() {
    if (!bill) return;
    await printBillToThermal(bill);
  }

  if (loading || !branchInitialized) {
    return (
      <main className="min-h-screen bg-[#f6f8f5] flex items-center justify-center">
        <div className="rounded-3xl border border-[#e0e7e2] bg-white px-10 py-8 text-center shadow-sm">
          <RefreshCw className="mx-auto animate-spin text-[#7C3AED]" />
          <p className="mt-3 text-sm text-slate-500">Loading POS…</p>
        </div>
      </main>
    );
  }

  return (
    <>
      <Toaster
        position="top-right"
        richColors
        closeButton
        duration={3200}
        visibleToasts={3}
        expand={false}
        toastOptions={{
          className: "font-sans rounded-2xl shadow-xl border",
        }}
      />
      <main className="min-h-screen bg-[#f4f2ee] pb-24 text-[#292824] lg:pb-6">
      <div className="mx-auto min-h-screen max-w-[1900px]">
        <div className="mx-auto max-w-[1840px] px-3 py-3 sm:px-5 sm:py-4 lg:px-6 lg:py-5">
          {/* POS header */}
          <header className="mb-3 flex items-center justify-between gap-3 rounded-2xl border border-[#e2ded7] bg-[#faf9f6] px-3 py-2.5 shadow-[0_4px_18px_rgba(42,39,34,0.05)] sm:px-4">
            <div className="flex min-w-0 items-center gap-3">
              <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#1F1B2D] text-white">
                <ReceiptText size={17} />
              </div>
              <div className="min-w-0">
                <div className="flex items-center gap-2">
                  <h1 className="truncate text-[15px] font-black tracking-[-0.02em] text-[#292824] sm:text-base">
                    Bombay Desk POS
                  </h1>
                  <span className="hidden rounded-full bg-[#efede8] px-2 py-0.5 text-[8px] font-bold uppercase tracking-wider text-[#72837b] sm:inline">
                    Cashier
                  </span>
                </div>
                <p className="mt-0.5 truncate text-[9px] font-semibold text-[#9b948b]">
                  {data?.branch?.name ?? "Main Branch"} · {data?.restaurant?.name ?? "Restaurant"}
                </p>
              </div>
            </div>

            <div className="flex shrink-0 items-center gap-2">
              <div
                className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1.5 text-[9px] font-extrabold sm:px-3 ${
                  posSocketStatus === "connected"
                    ? "border-emerald-200 bg-emerald-50 text-emerald-700"
                    : posSocketStatus === "connecting"
                      ? "border-amber-200 bg-amber-50 text-amber-700"
                      : "border-red-200 bg-red-50 text-red-700"
                }`}
                title={
                  posSocketStatus === "connected"
                    ? "POS realtime connection is active"
                    : posSocketStatus === "connecting"
                      ? "Connecting to POS realtime server"
                      : "POS realtime connection is disconnected"
                }
              >
                <span
                  className={`h-1.5 w-1.5 rounded-full ${
                    posSocketStatus === "connected"
                      ? "bg-emerald-500"
                      : posSocketStatus === "connecting"
                        ? "bg-amber-500 animate-pulse"
                        : "bg-red-500"
                  }`}
                />
                <span className="hidden sm:inline">
                  {posSocketStatus === "connected"
                    ? "WebSocket Connected"
                    : posSocketStatus === "connecting"
                      ? "WebSocket Connecting"
                      : "WebSocket Disconnected"}
                </span>
                <span className="sm:hidden">
                  {posSocketStatus === "connected"
                    ? "Connected"
                    : posSocketStatus === "connecting"
                      ? "Connecting"
                      : "Disconnected"}
                </span>
              </div>

              <button
                type="button"
                onClick={() => setLiveOrdersOpen(true)}
                className="relative flex h-9 items-center gap-1.5 rounded-xl border border-[#e2ded7] bg-white px-2.5 text-[9px] font-extrabold text-[#575149] shadow-sm transition hover:bg-[#f6f4f0] active:scale-[0.98]"
              >
                <ReceiptText size={14} />
                <span className="hidden sm:inline">Live Orders</span>
                {posOrders.length > 0 && (
                  <span className="flex h-4.5 min-w-4.5 items-center justify-center rounded-full bg-[#1F1B2D] px-1 text-[8px] font-black text-white">
                    {posOrders.length > 99 ? "99+" : posOrders.length}
                  </span>
                )}
              </button>
            </div>
          </header>

          {error && (
            <div className="mb-3 flex items-center justify-between gap-3 rounded-xl border border-red-200 bg-[#fff5f3] px-3.5 py-2.5 text-xs text-red-700 shadow-sm">
              <span className="min-w-0">{error}</span>
              <button
                type="button"
                onClick={() => setError(null)}
                className="shrink-0 rounded-lg p-1 hover:bg-red-100"
              >
                <X size={15} />
              </button>
            </div>
          )}

          {/* Order context: choose service first, then table when needed. */}
          <section className="rounded-2xl border border-[#e2ded7] bg-white p-3 shadow-[0_4px_18px_rgba(10,75,59,0.045)] sm:p-4">
            <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:gap-5">
              <div className="shrink-0">
                <p className="text-[8px] font-black uppercase tracking-[0.18em] text-[#9b948b]">
                  New order
                </p>
                <p className="mt-0.5 text-sm font-black tracking-[-0.02em] text-[#292824]">
                  {orderTypeLabel}
                </p>
              </div>

              <div className="flex min-w-0 flex-1 flex-col gap-2.5 sm:flex-row sm:items-center">
                <div className="flex shrink-0 rounded-xl bg-[#ece9e3] p-1">
                  {(["dine_in", "takeaway", "delivery"] as OrderType[]).map((type) => (
                    <button
                      key={type}
                      type="button"
                      onClick={() => {
                        setOrderType(type);
                        if (type !== "dine_in") {
                          setSelectedTable(null);
                          setTableSession(null);
                          setSessionOrders([]);
                        }
                      }}
                      className={`min-h-9 rounded-lg px-3 text-[10px] font-black transition sm:px-4 ${
                        orderType === type
                          ? "bg-[#173f2d] text-white shadow-sm"
                          : "text-[#746e65] hover:bg-white"
                      }`}
                    >
                      {type === "dine_in"
                        ? "Dine-in"
                        : type === "takeaway"
                          ? "Takeaway"
                          : "Delivery"}
                    </button>
                  ))}
                </div>

                {orderType === "dine_in" ? (
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-1.5 overflow-x-auto pb-0.5 [scrollbar-width:none]">
                      <span className="mr-1 shrink-0 text-[9px] font-black uppercase tracking-wider text-[#a49e96]">
                        Table
                      </span>
                      {tables.map((table) => {
                        const disabled =
                          table.status === "cleaning" ||
                          table.status === "out_of_service" ||
                          table.status === "reserved";
                        const selected = selectedTable?.id === table.id;
                        return (
                          <button
                            key={table.id}
                            type="button"
                            disabled={disabled}
                            onClick={() => handleTableSelect(table)}
                            className={`relative flex h-11 min-w-[64px] shrink-0 flex-col items-center justify-center rounded-xl border px-2 text-[10px] font-black transition active:scale-95 ${
                              selected
                                ? "border-[#252421] bg-[#1F1B2D] text-white shadow-sm"
                                : table.status === "available"
                                  ? "border-[#cfe5d5] bg-[#f5fbf6] text-[#575149] hover:border-[#9fc9aa]"
                                  : table.status === "occupied"
                                    ? "border-[#f0d0ca] bg-[#fff7f5] text-[#a34f40] hover:border-[#dca89e]"
                                    : table.status === "cleaning"
                                      ? "cursor-not-allowed border-[#ddd2ee] bg-[#faf7ff] text-[#7956a6]"
                                      : table.status === "reserved"
                                        ? "cursor-not-allowed border-[#ead9ac] bg-[#fffaf0] text-[#a1771f]"
                                        : "cursor-not-allowed border-[#e1e5e2] bg-[#f5f7f5] text-[#8d9993]"
                            }`}
                            title={`${table.table_number} · ${statusLabel(table.status)}`}
                          >
                            <span className="flex items-center gap-1.5">
                              <span className={`h-2 w-2 rounded-full ring-2 ${
                                table.status === "available"
                                  ? "bg-emerald-500 ring-emerald-100"
                                  : table.status === "occupied"
                                    ? "bg-red-500 ring-red-100"
                                    : table.status === "cleaning"
                                      ? "bg-violet-500 ring-violet-100"
                                      : table.status === "reserved"
                                        ? "bg-amber-500 ring-amber-100"
                                        : "bg-slate-400 ring-slate-100"
                              }`} />
                              {table.table_number}
                            </span>
                            <span className={`mt-0.5 text-[7px] font-black uppercase tracking-[0.06em] ${
                              selected ? "text-white/70" : table.status === "available" ? "text-emerald-700" : table.status === "occupied" ? "text-red-700" : table.status === "cleaning" ? "text-violet-700" : table.status === "reserved" ? "text-amber-700" : "text-slate-500"
                            }`}>
                              {table.status === "out_of_service" ? "Offline" : statusLabel(table.status)}
                            </span>
                          </button>
                        );
                      })}
                      {tables.length === 0 && (
                        <span className="text-[10px] text-[#9aa59f]">No tables available</span>
                      )}
                    </div>
                  </div>
                ) : (
                  <div className="min-w-0 flex-1 rounded-xl bg-[#f6f4f0] px-3 py-2">
                    <p className="text-[9px] font-semibold text-[#817a72]">
                      No table required for {orderType === "takeaway" ? "takeaway" : "delivery"}.
                      Add items and confirm the order.
                    </p>
                  </div>
                )}
              </div>

              {selectedTable && orderType === "dine_in" && (
                <div className="hidden shrink-0 rounded-xl bg-[#173f2d] text-white px-5 py-2 text-right sm:block">
                  <p className="text-[8px] font-black uppercase tracking-wider text-white">Selected</p>
                  <p className="text-xs font-black text-white">Table {selectedTable.table_number}</p>
                </div>
              )}
            </div>
          </section>

         

          {/* Main fast-order workspace */}
          <section id="pos-new-order" className="mt-3 scroll-mt-24">
            <div className="grid gap-3 lg:grid-cols-[minmax(0,1fr)_360px] xl:grid-cols-[minmax(0,1fr)_400px]">
              {/* Menu */}
              <div className="min-w-0 rounded-2xl border border-[#e2ded7] bg-white shadow-[0_4px_18px_rgba(10,75,59,0.045)]">
                <div className="border-b border-[#e8e4dd] p-3 sm:p-4">
                  <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                    <div>
                      <p className="text-[8px] font-black uppercase tracking-[0.18em] text-[#9b948b]">
                        Menu
                      </p>
                      <h2 className="mt-0.5 text-lg font-black tracking-[-0.03em] text-[#292824]">
                        Quick add items
                      </h2>
                    </div>

                    <div className="relative w-full sm:max-w-[280px]">
                      <Search
                        size={14}
                        className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-[#9b948b]"
                      />
                      <input
                        value={search}
                        onChange={(event) => setSearch(event.target.value)}
                        placeholder="Search menu..."
                        className="h-10 w-full rounded-xl border border-[#e2ded7] bg-[#f7f5f1] pl-9 pr-3 text-xs font-semibold text-[#35322e] outline-none transition placeholder:text-[#aaa39b] focus:border-[#9ebcac] focus:bg-white"
                      />
                    </div>
                  </div>

                  <div className="mt-3 flex gap-1.5 overflow-x-auto pb-0.5 [scrollbar-width:none]">
                    <button
                      type="button"
                      onClick={() => setActiveCategory("all")}
                      className={`min-h-8 shrink-0 rounded-lg px-3 text-[9px] font-black transition ${
                        activeCategory === "all"
                          ? "bg-[#1F1B2D] text-white"
                          : "bg-[#efede8] text-[#746e65] hover:bg-[#eaf0e9]"
                      }`}
                    >
                      All items
                    </button>
                    {categories.map((category) => (
                      <button
                        key={category.id}
                        type="button"
                        onClick={() => setActiveCategory(category.id)}
                        className={`min-h-8 shrink-0 rounded-lg px-3 text-[9px] font-black transition ${
                          activeCategory === category.id
                            ? "bg-[#1F1B2D] text-white"
                            : "bg-[#efede8] text-[#746e65] hover:bg-[#eaf0e9]"
                        }`}
                      >
                        {category.name}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="p-3 sm:p-4">
                  <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 xl:grid-cols-4 2xl:grid-cols-5">
                    {filteredItems.map((item) => {
                      const inCart = cart.find((x) => x.id === item.id);
                      return (
                        <button
                          key={item.id}
                          type="button"
                          onClick={() => addToCart(item)}
                          className="group min-h-[150px] overflow-hidden rounded-2xl border border-[#e2ded7] bg-[#faf9f6] text-left transition hover:-translate-y-0.5 hover:border-[#b8d0c0] hover:bg-white hover:shadow-[0_8px_24px_rgba(10,75,59,0.09)] active:scale-[0.985] sm:min-h-[172px]"
                        >
                          <div className="flex h-full flex-col">
                            {item.image_url ? (
                              <div className="relative h-[82px] w-full overflow-hidden bg-[#eef2ed] sm:h-[96px]">
                                <img
                                  src={item.image_url}
                                  alt=""
                                  className="h-full w-full object-cover transition duration-300 group-hover:scale-[1.03]"
                                />
                                {inCart && (
                                  <span className="absolute right-2 top-2 flex h-6 min-w-6 items-center justify-center rounded-full bg-[#1F1B2D] px-1.5 text-[9px] font-black text-white shadow-sm">
                                    {inCart.quantity}
                                  </span>
                                )}
                              </div>
                            ) : (
                              <div className="relative flex h-[82px] items-center justify-center bg-[#eef8f4] text-black sm:h-[96px]">
                                <Utensils size={24} />
                                {inCart && (
                                  <span className="absolute right-2 top-2 flex h-6 min-w-6 items-center justify-center rounded-full bg-[#1F1B2D] px-1.5 text-[9px] font-black text-white">
                                    {inCart.quantity}
                                  </span>
                                )}
                              </div>
                            )}

                            <div className="flex min-h-0 flex-1 flex-col justify-between p-2.5 sm:p-3">
                              <div className="min-w-0">
                                <h3 className="line-clamp-2 text-[11px] font-black leading-4 text-[#35322e] sm:text-xs">
                                  {item.name}
                                </h3>
                                {item.description && (
                                  <p className="mt-1 hidden line-clamp-1 text-[9px] leading-4 text-[#93a099] xl:block">
                                    {item.description}
                                  </p>
                                )}
                              </div>

                              <div className="mt-2 flex items-center justify-between gap-2">
                                <span className="text-xs font-black text-[#292824] sm:text-sm">
                                  {money(Number(item.price), currency)}
                                </span>
                                <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-[#eef3ed] text-[#575149] transition group-hover:bg-[#1F1B2D] group-hover:text-white">
                                  <Plus size={14} />
                                </span>
                              </div>
                            </div>
                          </div>
                        </button>
                      );
                    })}
                  </div>

                  {filteredItems.length === 0 && (
                    <div className="rounded-2xl border border-dashed border-[#ddd8d0] bg-[#faf9f6] py-16 text-center">
                      <Search className="mx-auto text-[#bdc8c2]" />
                      <p className="mt-3 text-sm font-bold text-[#69635a]">No menu items found</p>
                      <p className="mt-1 text-xs text-[#a29b93]">Try another search or category.</p>
                    </div>
                  )}
                </div>
              </div>

              {/* Desktop / tablet current order */}
              <aside className="hidden min-w-0 lg:block">
                <div className="sticky top-3 overflow-hidden rounded-2xl border border-[#e2ded7] bg-white shadow-[0_4px_18px_rgba(10,75,59,0.06)]">
                  {cartView === "bill" && bill ? (
                    <div className="flex max-h-[calc(100vh-110px)] flex-col">
                      <div className="flex items-center justify-between gap-3 border-b border-[#e8e4dd] bg-[#faf9f6] px-4 py-3.5">
                        <div><p className="text-[8px] font-black uppercase tracking-[0.18em] text-[#9b948b]">Table bill</p><h2 className="mt-0.5 text-lg font-black text-[#292824]">Table {selectedTable?.table_number ?? "—"}</h2></div>
                        <button type="button" onClick={returnToCurrentOrder} className="rounded-lg bg-white px-2.5 py-1.5 text-[9px] font-black text-[#69635a] ring-1 ring-[#e2ded7]">Back</button>
                      </div>
                      <div className="flex-1 overflow-y-auto p-3.5">
                        <div className="space-y-2">
                          {bill.items.map((item, index) => (
                            <div key={`${item.order_id ?? "item"}-${item.id ?? index}`} className="flex items-center justify-between gap-3 rounded-xl border border-[#e5e1da] bg-[#f7f5f1] p-2.5 text-[10px]">
                              <div className="min-w-0"><p className="font-black text-[#35322e]">{item.quantity} × {item.item_name}</p>{item.order_number && <p className="mt-0.5 text-[8px] text-[#938c84]">Order #{item.order_number}</p>}</div>
                              <span className="shrink-0 font-black">{money(Number(item.total ?? item.unit_price * item.quantity), currency)}</span>
                            </div>
                          ))}
                        </div>
                        <div className="mt-4 space-y-1.5 border-t border-[#e8e4dd] pt-3 text-[10px]">
                          <div className="flex justify-between text-[#817a72]"><span>Subtotal</span><span>{money(bill.subtotal, currency)}</span></div>
                          <div className="flex justify-between text-[#817a72]"><span>Tax</span><span>{money(bill.tax, currency)}</span></div>
                          <div className="flex justify-between text-[#817a72]"><span>Discount</span><span>- {money(bill.discount, currency)}</span></div>
                          <div className="flex justify-between border-t border-[#e8e4dd] pt-2.5 text-lg font-black text-[#292824]"><span>Total</span><span>{money(bill.total, currency)}</span></div>
                        </div>
                        <div className="mt-4 rounded-xl border border-[#e5e1da] bg-[#faf9f6] p-3">
                          <p className="mb-2 text-[8px] font-black uppercase tracking-wider text-[#9b948b]">Payment method</p>
                          <div className="grid grid-cols-2 gap-1.5">
                            {(["cash", "card", "upi", "other"] as PaymentMethod[]).map((method) => (
                              <button key={method} type="button" onClick={() => setPaymentMethod(method)} className={`min-h-9 rounded-lg px-2 text-[9px] font-black ${paymentMethod === method ? "bg-[#7C3AED] text-white" : "bg-white text-[#746e65] ring-1 ring-[#e2ded7]"}`}>{statusLabel(method)}</button>
                            ))}
                          </div>
                          <input value={paymentReference} onChange={(event) => setPaymentReference(event.target.value)} placeholder="Transaction/reference (optional)" className="mt-2 h-9 w-full rounded-lg border border-[#e2ded7] px-2.5 text-[9px] outline-none focus:border-[#7C3AED]" />
                        </div>
                      </div>
                      <div className="border-t border-[#e8e4dd] bg-white p-3">
                        <div className="grid grid-cols-2 gap-2">
                          <button type="button" onClick={() => void handlePrintBill()} className="flex h-11 items-center justify-center gap-2 rounded-xl border border-[#e2ded7] bg-white text-[10px] font-black text-[#575149]"><ReceiptText size={14} /> Print Bill</button>
                          <button type="button" disabled={processingPayment} onClick={() => void handlePayment()} className="flex h-11 items-center justify-center gap-2 rounded-xl bg-[#7C3AED] text-[10px] font-black text-white disabled:opacity-50">{processingPayment ? <RefreshCw size={14} className="animate-spin" /> : <CreditCard size={14} />} Pay {money(bill.total, currency)}</button>
                        </div>
                      </div>
                    </div>
                  ) : (
                  <>
                  <div className="border-b border-[#e8e4dd] bg-[#faf9f6] px-4 py-3.5">
                    <div className="flex items-center justify-between gap-3">
                      <div className="min-w-0">
                        <p className="text-[8px] font-black uppercase tracking-[0.18em] text-[#9b948b]">
                          Current order
                        </p>
                        <h2 className="mt-0.5 truncate text-lg font-black tracking-[-0.03em] text-[#292824]">
                          {orderTypeLabel}
                        </h2>
                      </div>
                      {cart.length > 0 && (
                        <button
                          type="button"
                          onClick={resetCart}
                          className="shrink-0 rounded-lg px-2 py-1.5 text-[9px] font-black text-red-500 hover:bg-red-50"
                        >
                          Clear
                        </button>
                      )}
                    </div>
                  </div>

                  <div className="max-h-[calc(100vh-330px)] overflow-y-auto p-3.5">


              

                    <div className="space-y-2">
                      {cart.length === 0 ? (
                        <div className="rounded-xl border border-dashed border-[#d8e2da] bg-[#faf9f6] py-10 text-center">
                          <ShoppingBag className="mx-auto text-[#c0cbc5]" size={22} />
                          <p className="mt-2 text-xs font-black text-[#69635a]">Start adding items</p>
                          <p className="mt-1 px-5 text-[9px] leading-4 text-[#a29b93]">
                            Tap any menu item to add it to this order.
                          </p>
                        </div>
                      ) : (
                        cart.map((item) => (
                          <div
                            key={item.id}
                            className="rounded-xl border border-[#e5e1da] bg-[#f7f5f1] p-2.5"
                          >
                            <div className="flex items-start justify-between gap-2">
                              <div className="min-w-0">
                                <p className="truncate text-[11px] font-black text-[#35322e]">
                                  {item.name}
                                </p>
                                <p className="mt-0.5 text-[9px] text-[#938c84]">
                                  {money(item.price, currency)} × {item.quantity}
                                </p>
                              </div>
                              <p className="shrink-0 text-[11px] font-black text-[#35322e]">
                                {money(item.price * item.quantity, currency)}
                              </p>
                            </div>

                            <div className="mt-2 flex items-center justify-end gap-1.5">
                              <button
                                type="button"
                                onClick={() => changeQuantity(item.id, -1)}
                                className="flex h-7 w-7 items-center justify-center rounded-lg bg-white ring-1 ring-[#e2ded7] active:scale-95"
                              >
                                <Minus size={12} />
                              </button>
                              <span className="w-5 text-center text-[10px] font-black">{item.quantity}</span>
                              <button
                                type="button"
                                onClick={() => changeQuantity(item.id, 1)}
                                className="flex h-7 w-7 items-center justify-center rounded-lg bg-white ring-1 ring-[#e2ded7] active:scale-95"
                              >
                                <Plus size={12} />
                              </button>
                            </div>
                          </div>
                        ))
                      )}
                    </div>

                    <textarea
                      value={notes}
                      onChange={(event) => setNotes(event.target.value)}
                      placeholder="Order note..."
                      rows={2}
                      className="mt-3 w-full resize-none rounded-xl border border-[#e2ded7] bg-white p-2.5 text-[10px] outline-none focus:border-[#7C3AED]"
                    />

                    <div className="mt-2 flex items-center justify-between gap-3">
                      <label className="text-[9px] font-black text-[#7c766e]">Discount</label>
                      <input
                        type="number"
                        min={0}
                        value={discount || ""}
                        onChange={(event) => setDiscount(Number(event.target.value) || 0)}
                        placeholder="0"
                        className="h-8 w-24 rounded-lg border border-[#e2ded7] px-2.5 text-right text-[10px] outline-none focus:border-[#7C3AED]"
                      />
                    </div>

                    {/* Table is selected once in the Dine-in order context above. */}

                    <div className="mt-3 space-y-1.5 border-t border-[#e8e4dd] pt-3 text-[10px]">
                      <div className="flex justify-between text-[#817a72]">
                        <span>Subtotal</span>
                        <span>{money(subtotal, currency)}</span>
                      </div>
                      <div className="flex justify-between text-[#817a72]">
                        <span>Tax</span>
                        <span>{money(tax, currency)}</span>
                      </div>
                      <div className="flex justify-between text-[#817a72]">
                        <span>Discount</span>
                        <span>- {money(discount, currency)}</span>
                      </div>
                      <div className="flex justify-between border-t border-[#e8e4dd] pt-2.5 text-base font-black text-[#292824]">
                        <span>Total</span>
                        <span>{money(total, currency)}</span>
                      </div>
                    </div>

                    <button
                      type="button"
                      disabled={
                        creatingOrder ||
                        !cart.length ||
                        (orderType === "dine_in" && !selectedTable)
                      }
                      onClick={() => void handleCreateOrder()}
                      className="mt-3 flex min-h-12 w-full items-center justify-center gap-2 rounded-xl bg-[#6d7a73] text-xs font-black text-white shadow-[0_8px_22px_rgba(10,75,59,0.14)] transition hover:bg-[#173f2d] active:scale-[0.99] disabled:cursor-not-allowed disabled:opacity-40"
                    >
                      {creatingOrder ? (
                        <RefreshCw size={15} className="animate-spin" />
                      ) : (
                        <ChevronRight size={15} />
                      )}
                      {orderType === "dine_in"
                        ? "Confirm & Send to Kitchen"
                        : orderType === "takeaway"
                          ? "Confirm Takeaway"
                          : "Confirm Delivery"}
                    </button>

                    {tableSession && sessionOrders.length > 0 && !cart.length && (
                      <button
                        type="button"
                        disabled={loadingSession}
                        onClick={() => void openSessionBill()}
                        className="mt-2.5 flex min-h-11 w-full items-center justify-between rounded-xl border border-[#ddd8d0] bg-[#173f2d] px-3.5 text-left text-[10px] font-black text- transition hover:bg-[#EDE9FE] disabled:opacity-40"
                      >
                        <span className="flex items-center gap-2"><CreditCard size={14} /> Make payment</span>
                        <span>{money(sessionTotal, currency)} <ChevronRight className="inline" size={13} /></span>
                      </button>
                    )}
                  </div>
                  </>
                  )}
                </div>
              </aside>
            </div>
          </section>
        </div>
      </div>

      {/* Mobile current-order bar */}
      <div className="fixed inset-x-3 bottom-[76px] z-40 lg:hidden">
        <button
          type="button"
          onClick={() => setCartOpen(true)}
          className="flex min-h-[58px] w-full items-center justify-between gap-3 rounded-2xl border border-[#ddd8d0] bg-[#1F1B2D] px-3.5 text-white shadow-[0_14px_40px_rgba(10,75,59,0.25)] active:scale-[0.99]"
        >
          <span className="flex min-w-0 items-center gap-2.5">
            <span className="relative flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#EDE9FE] text-[#7C3AED]">
              <ShoppingBag size={17} />
              {cart.length > 0 && (
                <span className="absolute -right-1 -top-1 flex h-5 min-w-5 items-center justify-center rounded-full bg-[#f6c75a] px-1 text-[8px] font-black text-[#35322e] ring-2 ring-[#252421]">
                  {cart.reduce((sum, item) => sum + item.quantity, 0)}
                </span>
              )}
            </span>
            <span className="min-w-0 text-left">
              <span className="block truncate text-[11px] font-black">
                {selectedTable ? `Table ${selectedTable.table_number}` : orderType === "dine_in" ? "Select a table" : orderTypeLabel}
              </span>
              <span className="block truncate text-[9px] text-white/65">
                {cart.length > 0
                  ? `${cart.reduce((sum, item) => sum + item.quantity, 0)} items · ${money(total, currency)}`
                  : "Tap to review current order"}
              </span>
            </span>
          </span>
          <span className="flex shrink-0 items-center gap-1 text-[10px] font-black">
            View order <ChevronRight size={14} />
          </span>
        </button>
      </div>

      {/* Mobile bottom navigation */}
      <nav className="fixed inset-x-0 bottom-0 z-50 border-t border-[#e2ded7] bg-[#faf9f6]/95 px-2 pb-[max(7px,env(safe-area-inset-bottom))] pt-1.5 shadow-[0_-8px_30px_rgba(10,75,59,0.08)] backdrop-blur-xl lg:hidden">
        <div className="mx-auto grid max-w-md grid-cols-4 gap-1">
          <button
            type="button"
            onClick={() => window.scrollTo({ top: 0, behavior: "smooth" })}
            className="flex min-h-[48px] flex-col items-center justify-center gap-0.5 rounded-xl bg-[#EDE9FE] text-[8px] font-black text-[#7C3AED]"
          >
            <ReceiptText size={17} />
            POS
          </button>
          <button
            type="button"
            onClick={() => document.getElementById("pos-new-order")?.scrollIntoView({ behavior: "smooth" })}
            className="flex min-h-[48px] flex-col items-center justify-center gap-0.5 rounded-xl text-[8px] font-black text-[#7b8a83]"
          >
            <Utensils size={17} />
            Menu
          </button>
          <button
            type="button"
            onClick={() => setLiveOrdersOpen(true)}
            className="relative flex min-h-[48px] flex-col items-center justify-center gap-0.5 rounded-xl text-[8px] font-black text-[#7b8a83]"
          >
            <ReceiptText size={17} />
            Orders
            {posOrders.length > 0 && (
              <span className="absolute right-[calc(50%-18px)] top-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-[#1F1B2D] px-1 text-[7px] font-black text-white">
                {posOrders.length > 9 ? "9+" : posOrders.length}
              </span>
            )}
          </button>
          <button
            type="button"
            onClick={() => setCartOpen(true)}
            className="flex min-h-[48px] flex-col items-center justify-center gap-0.5 rounded-xl text-[8px] font-black text-[#7b8a83]"
          >
            <ShoppingBag size={17} />
            Cart
          </button>
        </div>
      </nav>

      {/* Mobile current-order drawer */}
      {cartOpen && (
        <>
          <button
            type="button"
            aria-label="Close current order"
            onClick={() => setCartOpen(false)}
            className="fixed inset-0 z-[54] bg-[#10251b]/25 backdrop-blur-[1px] lg:hidden"
          />
          <aside className="fixed inset-x-2 bottom-2 z-[55] max-h-[86vh] overflow-y-auto rounded-[26px] border border-[#e2ded7] bg-white shadow-[0_24px_70px_rgba(10,75,59,0.24)] lg:hidden">
            <div className="p-4 sm:p-5">
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <p className="text-[8px] font-black uppercase tracking-[0.18em] text-[#9b948b]">
                    Current order
                  </p>
                  <h2 className="mt-0.5 truncate text-xl font-black tracking-[-0.03em] text-[#292824]">
                    {orderTypeLabel}
                  </h2>
                </div>
                <button
                  type="button"
                  onClick={() => setCartOpen(false)}
                  className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#ece9e3] text-[#61756c]"
                  aria-label="Close current order"
                >
                  <X size={16} />
                </button>
              </div>

              {cartView === "bill" && bill ? (
                <div className="mt-3 flex max-h-[70vh] flex-col">
                  <div className="flex items-center justify-between rounded-xl bg-[#f6f4f0] px-3 py-2"><div><p className="text-[8px] font-black uppercase tracking-wider text-[#9b948b]">Table bill</p><p className="text-sm font-black text-[#292824]">Table {selectedTable?.table_number ?? "—"}</p></div><button type="button" onClick={returnToCurrentOrder} className="rounded-lg bg-white px-2.5 py-1.5 text-[9px] font-black text-[#69635a] ring-1 ring-[#e2ded7]">Back</button></div>
                  <div className="mt-3 max-h-[38vh] space-y-2 overflow-y-auto">
                    {bill.items.map((item, index) => (<div key={`${item.order_id ?? "item"}-${item.id ?? index}`} className="flex items-center justify-between gap-3 rounded-xl border border-[#e5e1da] bg-[#f7f5f1] p-3 text-[10px]"><div className="min-w-0"><p className="font-black text-[#35322e]">{item.quantity} × {item.item_name}</p>{item.order_number && <p className="mt-0.5 text-[8px] text-[#938c84]">Order #{item.order_number}</p>}</div><span className="shrink-0 font-black">{money(Number(item.total ?? item.unit_price * item.quantity), currency)}</span></div>))}
                  </div>
                  <div className="mt-3 space-y-1.5 border-t border-[#e8e4dd] pt-3 text-[10px]"><div className="flex justify-between text-[#817a72]"><span>Subtotal</span><span>{money(bill.subtotal, currency)}</span></div><div className="flex justify-between text-[#817a72]"><span>Tax</span><span>{money(bill.tax, currency)}</span></div><div className="flex justify-between text-[#817a72]"><span>Discount</span><span>- {money(bill.discount, currency)}</span></div><div className="flex justify-between border-t border-[#e8e4dd] pt-2.5 text-lg font-black text-[#292824]"><span>Total</span><span>{money(bill.total, currency)}</span></div></div>
                  <div className="mt-3"><p className="mb-2 text-[8px] font-black uppercase tracking-wider text-[#9b948b]">Payment method</p><div className="grid grid-cols-2 gap-1.5">{(["cash", "card", "upi", "other"] as PaymentMethod[]).map((method) => (<button key={method} type="button" onClick={() => setPaymentMethod(method)} className={`min-h-10 rounded-xl px-2 text-[10px] font-black ${paymentMethod === method ? "bg-[#7C3AED] text-white" : "bg-[#ece9e3] text-[#746e65]"}`}>{statusLabel(method)}</button>))}</div><input value={paymentReference} onChange={(event) => setPaymentReference(event.target.value)} placeholder="Transaction/reference (optional)" className="mt-2 h-10 w-full rounded-xl border border-[#e2ded7] px-3 text-[10px] outline-none focus:border-[#7C3AED]" /></div>
                  <div className="mt-3 grid grid-cols-2 gap-2"><button type="button" onClick={() => void handlePrintBill()} className="flex h-11 items-center justify-center gap-2 rounded-xl border border-[#e2ded7] bg-white text-[10px] font-black text-[#575149]"><ReceiptText size={14} /> Print Bill</button><button type="button" disabled={processingPayment} onClick={() => void handlePayment()} className="flex h-11 items-center justify-center gap-2 rounded-xl bg-[#7C3AED] text-[10px] font-black text-white disabled:opacity-50">{processingPayment ? <RefreshCw size={14} className="animate-spin" /> : <CreditCard size={14} />} Pay {money(bill.total, currency)}</button></div>
                </div>
              ) : (
              <>

              <div className="mt-3 space-y-2">
                {cart.length === 0 ? (
                  <div className="rounded-2xl bg-[#f6f8f5] py-10 text-center">
                    <ShoppingBag className="mx-auto text-[#bdc8c2]" />
                    <p className="mt-2 text-sm font-black text-[#69635a]">Cart is empty</p>
                    <p className="mt-1 text-[10px] text-[#a29b93]">Close this panel and tap menu items.</p>
                  </div>
                ) : (
                  cart.map((item) => (
                    <div key={item.id} className="rounded-2xl border border-[#e5e1da] bg-[#f7f5f1] p-3">
                      <div className="flex items-start justify-between gap-3">
                        <div className="min-w-0">
                          <p className="truncate text-sm font-black text-[#35322e]">{item.name}</p>
                          <p className="mt-1 text-[10px] text-[#938c84]">
                            {money(item.price, currency)} × {item.quantity}
                          </p>
                        </div>
                        <p className="shrink-0 text-sm font-black text-[#35322e]">
                          {money(item.price * item.quantity, currency)}
                        </p>
                      </div>
                      <div className="mt-2 flex items-center justify-end gap-2">
                        <button
                          type="button"
                          onClick={() => changeQuantity(item.id, -1)}
                          className="flex h-9 w-9 items-center justify-center rounded-xl bg-white ring-1 ring-[#e2ded7] active:scale-95"
                        >
                          <Minus size={13} />
                        </button>
                        <span className="w-6 text-center text-xs font-black">{item.quantity}</span>
                        <button
                          type="button"
                          onClick={() => changeQuantity(item.id, 1)}
                          className="flex h-9 w-9 items-center justify-center rounded-xl bg-white ring-1 ring-[#e2ded7] active:scale-95"
                        >
                          <Plus size={13} />
                        </button>
                      </div>
                    </div>
                  ))
                )}
              </div>

              <textarea
                value={notes}
                onChange={(event) => setNotes(event.target.value)}
                placeholder="Order note..."
                rows={2}
                className="mt-3 w-full resize-none rounded-xl border border-[#e2ded7] p-3 text-xs outline-none focus:border-[#7C3AED]"
              />

              <div className="mt-3 flex items-center justify-between gap-3">
                <label className="text-[10px] font-black text-[#7c766e]">Discount</label>
                <input
                  type="number"
                  min={0}
                  value={discount || ""}
                  onChange={(event) => setDiscount(Number(event.target.value) || 0)}
                  placeholder="0"
                  className="h-9 w-24 rounded-xl border border-[#e2ded7] px-3 text-right text-xs outline-none focus:border-[#7C3AED]"
                />
              </div>

              <div className="mt-4 space-y-2 border-t border-[#e8e4dd] pt-4 text-xs">
                <div className="flex justify-between text-[#817a72]">
                  <span>Subtotal</span><span>{money(subtotal, currency)}</span>
                </div>
                <div className="flex justify-between text-[#817a72]">
                  <span>Tax</span><span>{money(tax, currency)}</span>
                </div>
                <div className="flex justify-between text-[#817a72]">
                  <span>Discount</span><span>- {money(discount, currency)}</span>
                </div>
                <div className="flex justify-between border-t border-[#e8e4dd] pt-3 text-lg font-black text-[#292824]">
                  <span>Total</span><span>{money(total, currency)}</span>
                </div>
              </div>

              <button
                type="button"
                disabled={creatingOrder || !cart.length || (orderType === "dine_in" && !selectedTable)}
                onClick={() => void handleCreateOrder()}
                className="mt-4 flex min-h-[52px] w-full items-center justify-center gap-2 rounded-2xl bg-[#1F1B2D] text-sm font-black text-white shadow-[0_10px_25px_rgba(10,75,59,0.14)] disabled:cursor-not-allowed disabled:opacity-40"
              >
                {creatingOrder ? <RefreshCw size={16} className="animate-spin" /> : <ChevronRight size={16} />}
                {orderType === "dine_in"
                  ? "Confirm & Send to Kitchen"
                  : orderType === "takeaway"
                    ? "Confirm Takeaway"
                    : "Confirm Delivery"}
              </button>

              {tableSession && sessionOrders.length > 0 && !cart.length && (
                <button
                  type="button"
                  disabled={loadingSession}
                  onClick={() => void openSessionBill()}
                  className="mt-2.5 flex min-h-12 w-full items-center justify-between rounded-2xl border border-[#ddd8d0] bg-[#F5F3FF] px-4 text-left text-xs font-black text-[#1F1B2D] disabled:opacity-40"
                >
                  <span className="flex items-center gap-2.5"><CreditCard size={15} /> Make payment</span>
                  <span>{money(sessionTotal, currency)} <ChevronRight className="inline" size={14} /></span>
                </button>
              )}
              </>
              )}
            </div>
          </aside>
        </>
      )}

      {/* Live orders drawer */}
      {liveOrdersOpen && (
        <>
          <button
            type="button"
            aria-label="Close live orders"
            onClick={() => setLiveOrdersOpen(false)}
            className="fixed inset-0 z-[56] bg-[#10251b]/25 backdrop-blur-[2px]"
          />
          <section
            className="fixed inset-x-2 bottom-2 z-[57] max-h-[78vh] overflow-hidden rounded-[26px] border border-[#e2ded7] bg-[#faf9f6] shadow-[0_24px_70px_rgba(10,75,59,0.22)] sm:left-auto sm:right-4 sm:w-[min(430px,calc(100vw-2rem))] lg:bottom-4"
          >
            <div className="flex items-center justify-between gap-3 border-b border-[#e4ebe5] bg-white px-4 py-3.5">
              <div className="min-w-0">
                <div className="flex items-center gap-2">
                  <h3 className="font-serif text-xl font-semibold tracking-[-0.03em] text-[#292824]">
                    Live orders
                  </h3>
                  <span className={`h-2 w-2 rounded-full ${
                    posSocketStatus === "connected"
                      ? "bg-emerald-500"
                      : posSocketStatus === "connecting"
                        ? "bg-amber-500 animate-pulse"
                        : "bg-red-500"
                  }`} />
                </div>
                <p className="mt-0.5 text-[9px] text-[#938c84]">
                  {posSocketStatus === "connected"
                    ? "Realtime updates active"
                    : posSocketStatus === "connecting"
                      ? "Connecting to realtime..."
                      : "Realtime disconnected"}
                </p>
              </div>
              <div className="flex shrink-0 items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => void loadPOSOrders()}
                  className="flex h-9 items-center gap-1.5 rounded-xl border border-[#e2ded7] bg-white px-2.5 text-[9px] font-black text-[#69635a]"
                >
                  <RefreshCw size={13} className={loadingOrders ? "animate-spin" : ""} />
                  Refresh
                </button>
                <button
                  type="button"
                  onClick={() => setLiveOrdersOpen(false)}
                  className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#ece9e3] text-[#61756c]"
                  aria-label="Close"
                >
                  <X size={16} />
                </button>
              </div>
            </div>

            <div className="max-h-[calc(78vh-72px)] overflow-y-auto p-3">
              {loadingOrders && posOrders.length === 0 ? (
                <div className="rounded-2xl bg-white p-8 text-center text-sm text-[#938c84]">
                  <RefreshCw className="mx-auto animate-spin text-[#7C3AED]" size={20} />
                  <p className="mt-2">Loading orders...</p>
                </div>
              ) : posOrders.length === 0 ? (
                <div className="rounded-2xl border border-dashed border-[#d8e2da] bg-white p-8 text-center">
                  <ShoppingBag className="mx-auto text-[#c0cbc5]" size={22} />
                  <p className="mt-2 text-sm font-black text-[#34564a]">No active orders</p>
                  <p className="mt-1 text-xs text-[#95a19c]">New confirmed orders will appear here automatically.</p>
                </div>
              ) : (
                <div className="space-y-2">
                  {posOrders.map((order) => {
                    const type =
                      order.order_type === "takeaway"
                        ? "Takeaway"
                        : order.order_type === "delivery"
                          ? "Delivery"
                          : "Dine-in";
                    const items = order.order_items ?? order.items ?? [];
                    const remaining = Number(
                      order.remaining_amount ??
                        Math.max(0, Number(order.total ?? 0) - Number(order.paid_amount ?? 0)),
                    );

                    return (
                      <button
                        key={order.id}
                        type="button"
                        onClick={() => {
                          setLiveOrdersOpen(false);
                          setCartOpen(false);
                          void openOrderBill(order);
                        }}
                        className="w-full rounded-2xl border border-[#e2ded7] bg-white p-3.5 text-left transition active:scale-[0.99] hover:border-[#b9d2c2] hover:shadow-sm"
                      >
                        <div className="flex items-start justify-between gap-3">
                          <div className="min-w-0">
                            <div className="flex items-center gap-2">
                              <span className="text-sm font-black text-[#292824]">#{order.order_number}</span>
                              <span className="text-[8px] font-black uppercase tracking-[0.08em] text-[#4f7d67]">
                                {type}
                              </span>
                            </div>
                            <p className="mt-1 truncate text-[9px] text-[#7d8d85]">
                              {items.length > 0
                                ? `${items.slice(0, 2).map((item) => `${item.quantity} × ${item.item_name}`).join(" · ")}${items.length > 2 ? ` · +${items.length - 2}` : ""}`
                                : "No items"}
                            </p>
                          </div>
                          <span
                            className={`shrink-0 rounded-full px-2 py-1 text-[8px] font-black ${paymentStatusClass(
                              order.payment_status,
                            )}`}
                          >
                            {paymentStatusLabel(order.payment_status)}
                          </span>
                        </div>

                        <div className="mt-3 flex items-center justify-between border-t border-[#e6ece7] pt-2.5">
                          <div>
                            <span className="text-[8px] uppercase tracking-wide text-[#98a39e]">Due</span>
                            <span className="ml-1.5 text-xs font-black text-amber-700">
                              {money(remaining, currency)}
                            </span>
                          </div>
                          <span className="flex items-center gap-1 text-[9px] font-black text-[#1F1B2D]">
                            Open bill <ChevronRight size={12} />
                          </span>
                        </div>
                      </button>
                    );
                  })}
                </div>
              )}
            </div>
          </section>
        </>
      )}

      {/* Order bill modal */}
      {orderBillOpen && orderBill && selectedOrder && (
        <div className="fixed inset-0 z-[60] flex items-end justify-center bg-[#10251b]/45 p-0 backdrop-blur-sm sm:items-center sm:p-4">
          <div className="max-h-[92vh] w-full max-w-md overflow-y-auto rounded-t-3xl border border-white/50 bg-white p-5 shadow-2xl sm:max-h-[90vh] sm:rounded-3xl sm:p-6">
            <div className="flex items-start justify-between gap-4">
              <div>
                <p className="text-[10px] font-extrabold uppercase tracking-[0.12em] text-slate-400">
                  Order bill
                </p>
                <h2 className="mt-1 text-2xl font-extrabold">#{selectedOrder.order_number}</h2>
                <p className="mt-1 text-xs text-slate-500">
                  {selectedOrder.order_type === "takeaway"
                    ? "Takeaway"
                    : selectedOrder.order_type === "delivery"
                      ? "Delivery"
                      : "Dine-in"}
                </p>
              </div>
              <button
                type="button"
                onClick={() => {
                  setOrderBillOpen(false);
                  setOrderBill(null);
                  setSelectedOrder(null);
                }}
                className="rounded-xl p-2 text-slate-400 hover:bg-slate-100"
              >
                <X size={18} />
              </button>
            </div>

            <div className="mt-5 space-y-2">
              {(orderBill.orders?.[0]?.order_items ?? selectedOrder.order_items ?? selectedOrder.items ?? []).map(
                (item, index) => (
                  <div
                    key={`${selectedOrder.id}-${item.id ?? index}`}
                    className="flex items-center justify-between gap-3 border-b border-slate-100 pb-2 text-sm"
                  >
                    <div>
                      <p>{item.quantity} × {item.item_name}</p>
                      {item.notes && <p className="text-[10px] text-slate-400">{item.notes}</p>}
                    </div>
                    <span className="font-semibold">
                      {money(Number(item.total ?? item.unit_price * item.quantity), currency)}
                    </span>
                  </div>
                ),
              )}
            </div>

            <div className="mt-5 rounded-2xl border border-slate-100 bg-slate-50 p-4">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-slate-500">Payment status</span>
                <span
                  className={`rounded-full px-2.5 py-1 text-[10px] font-extrabold ${paymentStatusClass(
                    orderBill.payment_status ?? selectedOrder.payment_status,
                  )}`}
                >
                  {paymentStatusLabel(orderBill.payment_status ?? selectedOrder.payment_status)}
                </span>
              </div>
              <div className="mt-3 grid grid-cols-3 gap-2 text-xs">
                <div>
                  <p className="text-slate-400">Total</p>
                  <p className="mt-1 font-extrabold">{money(orderBill.total, currency)}</p>
                </div>
                <div>
                  <p className="text-slate-400">Paid</p>
                  <p className="mt-1 font-extrabold text-emerald-700">
                    {money(Number(orderBill.paid_amount ?? selectedOrder.paid_amount ?? 0), currency)}
                  </p>
                </div>
                <div>
                  <p className="text-slate-400">Due</p>
                  <p className="mt-1 font-extrabold text-amber-700">
                    {money(
                      Number(
                        orderBill.remaining_amount ??
                          selectedOrder.remaining_amount ??
                          Math.max(0, orderBill.total - Number(selectedOrder.paid_amount ?? 0)),
                      ),
                      currency,
                    )}
                  </p>
                </div>
              </div>
            </div>

            <div className="mt-5 space-y-2 text-sm">
              <div className="flex justify-between text-slate-500">
                <span>Subtotal</span>
                <span>{money(orderBill.subtotal, currency)}</span>
              </div>
              <div className="flex justify-between text-slate-500">
                <span>Tax</span>
                <span>{money(orderBill.tax, currency)}</span>
              </div>
              <div className="flex justify-between text-slate-500">
                <span>Discount</span>
                <span>- {money(orderBill.discount, currency)}</span>
              </div>
              {Number(orderBill.delivery_charge ?? 0) > 0 && (
                <div className="flex justify-between text-slate-500">
                  <span>Delivery charge</span>
                  <span>{money(orderBill.delivery_charge, currency)}</span>
                </div>
              )}
              <div className="flex justify-between border-t border-slate-200 pt-3 text-lg font-extrabold">
                <span>Total</span>
                <span>{money(orderBill.total, currency)}</span>
              </div>
            </div>

            <div className="mt-5">
              <p className="mb-2 text-[10px] font-extrabold uppercase tracking-[0.1em] text-slate-400">
                Payment method
              </p>
              <div className="grid grid-cols-2 gap-2">
                {(["cash", "card", "upi", "other"] as PaymentMethod[]).map((method) => (
                  <button
                    key={method}
                    type="button"
                    onClick={() => setPaymentMethod(method)}
                    className={`min-h-11 rounded-xl px-3 text-sm font-bold ${
                      paymentMethod === method ? "bg-[#7C3AED] text-white" : "bg-slate-100 text-slate-600"
                    }`}
                  >
                    {statusLabel(method)}
                  </button>
                ))}
              </div>
              <input
                value={paymentReference}
                onChange={(e) => setPaymentReference(e.target.value)}
                placeholder="Transaction/reference (optional)"
                className="mt-3 h-11 w-full rounded-xl border border-slate-200 px-3 text-sm outline-none focus:border-[#7C3AED]"
              />
            </div>

            <button
              type="button"
              onClick={() => {
                const printableBill: SessionBill = {
                  session: {
                    id: selectedOrder.session_id ?? "",
                    restaurant_id: data?.restaurant?.id ?? "",
                    branch_id: activeBranchId,
                    table_id: selectedOrder.table_id ?? "",
                    status: "open",
                  },
                  orders: orderBill.orders ?? [selectedOrder],
                  items: (orderBill.orders?.[0]?.order_items ??
                    selectedOrder.order_items ??
                    selectedOrder.items ??
                    []).map((item) => ({
                      id: item.id,
                      order_id: selectedOrder.id,
                      order_number: selectedOrder.order_number,
                      item_name: item.item_name,
                      quantity: Number(item.quantity ?? 0),
                      unit_price: Number(item.unit_price ?? 0),
                      total: Number(
                        item.total ??
                          Number(item.unit_price ?? 0) *
                            Number(item.quantity ?? 0),
                      ),
                      notes: item.notes ?? null,
                    })),
                  subtotal: Number(orderBill.subtotal ?? 0),
                  discount: Number(orderBill.discount ?? 0),
                  tax: Number(orderBill.tax ?? 0),
                  delivery_charge: Number(orderBill.delivery_charge ?? 0),
                  total: Number(orderBill.total ?? 0),
                };

                void printBillToThermal(printableBill);
              }}
              className="mt-5 flex min-h-[48px] w-full items-center justify-center gap-2 rounded-2xl border border-[#e2ded7] bg-white text-sm font-extrabold text-[#575149]"
            >
              <ReceiptText size={17} />
              Print thermal bill
            </button>

            <button
              type="button"
              disabled={
                processingPayment ||
                Number(
                  orderBill.remaining_amount ??
                    selectedOrder.remaining_amount ??
                    Math.max(0, orderBill.total - Number(selectedOrder.paid_amount ?? 0)),
                ) <= 0
              }
              onClick={() => void handleOrderPayment()}
              className="mt-5 flex min-h-[52px] w-full items-center justify-center gap-2 rounded-2xl bg-[#7C3AED] text-sm font-extrabold text-white disabled:opacity-40"
            >
              {processingPayment ? <RefreshCw size={17} className="animate-spin" /> : <Check size={17} />}
              Complete payment ·{" "}
              {money(
                Number(
                  orderBill.remaining_amount ??
                    selectedOrder.remaining_amount ??
                    Math.max(0, orderBill.total - Number(selectedOrder.paid_amount ?? 0)),
                ),
                currency,
              )}
            </button>
          </div>
        </div>
      )}

      {/* Table session bill modal */}
      {billOpen && bill && (
        <div className="fixed inset-0 z-50 flex items-end justify-center bg-[#10251b]/45 p-0 backdrop-blur-sm sm:items-center sm:p-4">
          <div className="max-h-[92vh] w-full max-w-md overflow-y-auto rounded-t-3xl border border-white/50 bg-white p-5 shadow-2xl sm:max-h-[90vh] sm:rounded-3xl sm:p-6">
            <div className="flex items-start justify-between">
              <div>
                <p className="text-[10px] font-extrabold uppercase tracking-[0.12em] text-slate-400">
                  Table session bill
                </p>
                <h2 className="mt-1 text-2xl font-extrabold">
                  Table {selectedTable?.table_number ?? "—"}
                </h2>
                <p className="mt-1 text-xs text-slate-500">
                  All confirmed POS orders are included in this bill.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setBillOpen(false)}
                className="rounded-xl p-2 text-slate-400 hover:bg-slate-100"
              >
                <X size={18} />
              </button>
            </div>

            <div className="mt-5 space-y-2">
              {bill.items.map((item, index) => (
                <div
                  key={`${item.order_id ?? "item"}-${item.id ?? index}`}
                  className="flex items-center justify-between gap-3 border-b border-slate-100 pb-2 text-sm"
                >
                  <div>
                    <p>{item.quantity} × {item.item_name}</p>
                    {item.order_number && <p className="text-[10px] text-slate-400">Order #{item.order_number}</p>}
                  </div>
                  <span className="font-semibold">
                    {money(Number(item.total ?? item.unit_price * item.quantity), currency)}
                  </span>
                </div>
              ))}
            </div>

            <div className="mt-5 space-y-2 text-sm">
              <div className="flex justify-between text-slate-500">
                <span>Subtotal</span>
                <span>{money(bill.subtotal, currency)}</span>
              </div>
              <div className="flex justify-between text-slate-500">
                <span>Tax</span>
                <span>{money(bill.tax, currency)}</span>
              </div>
              <div className="flex justify-between text-slate-500">
                <span>Discount</span>
                <span>- {money(bill.discount, currency)}</span>
              </div>
              <div className="flex justify-between border-t border-slate-200 pt-3 text-lg font-extrabold">
                <span>Total</span>
                <span>{money(bill.total, currency)}</span>
              </div>
            </div>

            <div className="mt-5">
              <p className="mb-2 text-[10px] font-extrabold uppercase tracking-[0.1em] text-slate-400">
                Payment method
              </p>
              <div className="grid grid-cols-2 gap-2">
                {(["cash", "card", "upi", "other"] as PaymentMethod[]).map((method) => (
                  <button
                    key={method}
                    type="button"
                    onClick={() => setPaymentMethod(method)}
                    className={`min-h-11 rounded-xl px-3 text-sm font-bold ${
                      paymentMethod === method ? "bg-[#7C3AED] text-white" : "bg-slate-100 text-slate-600"
                    }`}
                  >
                    {statusLabel(method)}
                  </button>
                ))}
              </div>
              <input
                value={paymentReference}
                onChange={(e) => setPaymentReference(e.target.value)}
                placeholder="Transaction/reference (optional)"
                className="mt-3 h-11 w-full rounded-xl border border-slate-200 px-3 text-sm outline-none focus:border-[#7C3AED]"
              />
            </div>

            <button
              type="button"
              disabled={processingPayment}
              onClick={() => void handlePayment()}
              className="mt-5 flex min-h-[52px] w-full items-center justify-center gap-2 rounded-2xl bg-[#7C3AED] text-sm font-extrabold text-white disabled:opacity-50"
            >
              {processingPayment ? <RefreshCw size={17} className="animate-spin" /> : <Check size={17} />}
              Complete payment · {money(bill.total, currency)}
            </button>

            <p className="mt-3 text-center text-[11px] leading-5 text-slate-400">
              Payment completes every order in this table session and moves the table to cleaning.
            </p>
          </div>
        </div>
      )}
    </main>
    </>
  );

}