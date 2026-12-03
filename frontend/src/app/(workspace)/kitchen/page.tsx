"use client";

import {
  Bell,
  Check,
  CheckCircle2,
  ChefHat,
  Clock3,
  Flame,
  MoreHorizontal,
  Play,
  Printer,

  Utensils,
  Users,
  X,
  Zap,
} from "lucide-react";
import { useEffect, useMemo, useRef, useState } from "react";
import { createClient } from "@/lib/supabase/client";
import Link from "next/link";

const supabase = createClient();

type KitchenStatus = "new" | "preparing" | "ready" | "served";

type KitchenItem = {
  id: number;
  name: string;
  quantity: number;
  note?: string;
  done: boolean;
};

type KitchenOrder = {
  id: string;
  backendId: string;
  table: string;
  type: "Dine-in" | "Takeaway" | "Delivery";
  customer: string;
  status: KitchenStatus;
  priority: "Normal" | "High" | "Urgent";
  startedAt?: number;
  createdAt: string;
  elapsed: number;
  server?: string;
  guests?: number;
  items: KitchenItem[];
};

const initialOrders: KitchenOrder[] = [];
const API_URL = (
  process.env.NEXT_PUBLIC_API_URL ??
  process.env.NEXT_PUBLIC_API_BASE_URL ??
  "http://localhost:4000/api/v1"
).replace(/\/$/, "");

const WS_URL = (
  process.env.NEXT_PUBLIC_WS_URL ??
  API_URL.replace(/\/$/, "")
    .replace(/^https:/i, "wss:")
    .replace(/^http:/i, "ws:")
).replace(/\/$/, "");

type ApiOrder = {
  id: string;
  order_number: string | number;
  table_id?: string | null;
  order_type: "dine_in" | "takeaway" | "delivery";
  status: "pending" | "confirmed" | "preparing" | "ready" | "served" | "completed" | "cancelled";
  customer_id?: string | null;
  customer_name?: string | null;
  created_at: string;
  confirmed_at?: string | null;
  preparing_at?: string | null;
  ready_at?: string | null;
  served_at?: string | null;
  order_items?: Array<{
    id: string;
    item_name: string;
    quantity: number;
    notes?: string | null;
  }>;
};

type KOTPrintSettings = {
  branch_id: string;
  auto_print_kot: boolean;
  manual_print_kot: boolean;
  kot_copies: number;
  print_preview: boolean;
};

type KOTPayload = {
  order_id: string;
  order_number: string | number;
  restaurant_name?: string | null;
  branch_id?: string | null;
  table_id?: string | null;
  order_type?: string | null;
  customer_id?: string | null;
  created_at: string;
  notes?: string | null;
  items: Array<{
    id: string;
    name: string;
    quantity: number;
    note?: string | null;
  }>;
};

async function sendKOTToPrintAgent(
  kot: KOTPayload,
  branchId: string,
  settings: Pick<KOTPrintSettings, "kot_copies">,
) {
  const copies = Math.min(
    3,
    Math.max(1, Number(settings.kot_copies) || 1),
  );

  // The backend /print/kot endpoint expects the KOT fields at the
  // top level. Do not send the whole KOT object as `kot`, otherwise
  // body.orderId/orderNumber is undefined and the backend returns:
  // "orderId or orderNumber is required."
  const data = await kitchenFetch<{
    success: true;
    jobId?: string;
    job_id?: string;
    status?: string;
  }>("/print/kot", {
    method: "POST",
    body: JSON.stringify({
      branchId: branchId,
      orderId: kot.order_id,
      orderNumber: kot.order_number,
      table_number: kot.table_id ?? null,
      restaurantName: kot.restaurant_name ?? "RESTOPOS",
      orderType: kot.order_type ?? "dine_in",
      createdAt: kot.created_at,
      notes: kot.notes ?? null,
      copies,
      items: kot.items.map((item) => ({
        name: item.name,
        quantity: item.quantity,
        note: item.note ?? null,
      })),
    }),
  });

  console.info("[KOT Print Agent] job queued", data.jobId ?? data.job_id);
  return data;
}

async function getKitchenPrintSettings(
  branchId: string,
): Promise<KOTPrintSettings> {
  const data = await kitchenFetch<{
    success: true;
    settings: KOTPrintSettings;
  }>(
    `/settings/kitchen?branch_id=${encodeURIComponent(branchId)}`,
  );

  return data.settings;
}

async function getKOT(
  orderId: string,
  branchId: string,
): Promise<KOTPayload> {
  const data = await kitchenFetch<{
    success: true;
    kot: KOTPayload;
  }>(
    `/kitchen/orders/${encodeURIComponent(
      orderId,
    )}/kot?branch_id=${encodeURIComponent(branchId)}`,
  );

  return data.kot;
}

async function getAuthToken() {
  const {
    data: { session },
    error,
  } = await supabase.auth.getSession();

  if (error) {
    console.error("Supabase session error:", error);
    return null;
  }

  return session?.access_token ?? null;
}

async function kitchenFetch<T>(
  path: string,
  options: RequestInit = {},
): Promise<T> {
  const token = await getAuthToken();

  if (!token) {
    throw new Error("You are not authenticated. Please log in again.");
  }

  const headers = new Headers(options.headers);

  headers.set("Authorization", `Bearer ${token}`);

  // Only tell Fastify that this is JSON when a body actually exists.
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
      `Kitchen request failed (${response.status})`,
    );
  }

  return data as T;
}

function mapOrderToKitchenOrder(order: ApiOrder): KitchenOrder {
  const typeMap = {
    dine_in: "Dine-in",
    takeaway: "Takeaway",
    delivery: "Delivery",
  } as const;

  const createdAtMs = new Date(order.created_at).getTime();
  const elapsed = Number.isFinite(createdAtMs)
    ? Math.max(0, Math.floor((Date.now() - createdAtMs) / 60000))
    : 0;

  const status: KitchenStatus =
    order.status === "confirmed"
      ? "new"
      : order.status === "preparing"
        ? "preparing"
        : order.status === "ready"
          ? "ready"
          : order.status === "served" || order.status === "completed"
            ? "served"
            : "new";

  return {
    id: `#${order.order_number}`,
    backendId: order.id,
    table: order.table_id ?? "—",
    type: typeMap[order.order_type],
    customer: order.customer_name ?? "Walk-in Customer",
    status,
    priority: "Normal",
    createdAt: new Date(order.created_at).toLocaleTimeString([], {
      hour: "numeric",
      minute: "2-digit",
    }),
    elapsed,
    items: (order.order_items ?? []).map((item, index) => ({
      id: index + 1,
      name: item.item_name,
      quantity: Number(item.quantity),
      note: item.notes ?? undefined,
      done:
        status === "ready" ||
        status === "served",
    })),
  };
}


const statusConfig: Record<
  KitchenStatus,
  {
    label: string;
    bg: string;
    text: string;
    border: string;
    dot: string;
  }
> = {
  new: {
    label: "New",
    bg: "bg-[#edf6ff]",
    text: "text-[#3776a7]",
    border: "border-[#cfe2f1]",
    dot: "bg-[#4b91c5]",
  },
  preparing: {
    label: "Preparing",
    bg: "bg-[#fff6e8]",
    text: "text-[#98670c]",
    border: "border-[#eedaa9]",
    dot: "bg-[#d49b20]",
  },
  ready: {
    label: "Ready",
    bg: "bg-[#edf8f1]",
    text: "text-[#28764e]",
    border: "border-[#c6e3d1]",
    dot: "bg-[#2d9b65]",
  },
  served: {
    label: "Served",
    bg: "bg-[#f1eff9]",
    text: "text-[#695b99]",
    border: "border-[#d9d1eb]",
    dot: "bg-[#8171b1]",
  },
};

const priorityConfig = {
  Normal: {
    label: "Normal",
    className: "text-[#7d8983]",
  },
  High: {
    label: "High",
    className: "text-[#a06d11]",
  },
  Urgent: {
    label: "Urgent",
    className: "text-[#c35d46]",
  },
};

export default function KitchenPage() {
  const [orders, setOrders] = useState<KitchenOrder[]>(initialOrders);
  const [apiOrders, setApiOrders] = useState<ApiOrder[]>([]);
  const [activeStatus, setActiveStatus] = useState<KitchenStatus | "all">(
    "all",
  );
  const [activeStation, setActiveStation] = useState("All Stations");
  const [selectedOrder, setSelectedOrder] =
    useState<KitchenOrder | null>(null);
  const [paused, setPaused] = useState(false);
  const [search, setSearch] = useState("");
  const [activeBranchId, setActiveBranchId] = useState<string | null>(null);
  const kitchenSocketRef = useRef<WebSocket | null>(null);
  const kitchenSocketReconnectTimerRef = useRef<number | null>(null);
  const kitchenSocketShouldReconnectRef = useRef(true);
  const [kotSettings, setKotSettings] =
    useState<KOTPrintSettings | null>(null);
  const [toast, setToast] = useState<{
    type: "success" | "error" | "info";
    message: string;
  } | null>(null);
  const toastTimerRef = useRef<number | null>(null);

  function showToast(
    message: string,
    type: "success" | "error" | "info" = "info",
  ) {
    setToast({ type, message });

    if (toastTimerRef.current !== null) {
      window.clearTimeout(toastTimerRef.current);
    }

    toastTimerRef.current = window.setTimeout(() => {
      setToast(null);
      toastTimerRef.current = null;
    }, 3200);
  }

  useEffect(() => {
    return () => {
      if (toastTimerRef.current !== null) {
        window.clearTimeout(toastTimerRef.current);
      }
    };
  }, []);

  const autoPrintedKOTsRef =
    useRef<Set<string>>(new Set());

  // KOT printing is handled by the backend Print Agent.
  // This page never invokes browser printing; KOTs go through the backend Print Agent.

  // New-order notification sound is frontend-only.
  // Existing orders on first load never trigger the sound.
  const knownOrderIdsRef = useRef<Set<string> | null>(null);
  const audioContextRef = useRef<AudioContext | null>(null);
  const [soundEnabled, setSoundEnabled] = useState(true);
  const soundEnabledRef = useRef(true);

  useEffect(() => {
    if (typeof window === "undefined") return;

    const resolveBranch = () => {
      setActiveBranchId(
        window.localStorage.getItem("active_branch_id"),
      );
    };

    const handleBranchChange = (event: Event) => {
      const customEvent =
        event as CustomEvent<{ branchId?: string }>;

      const branchId =
        customEvent.detail?.branchId ??
        window.localStorage.getItem("active_branch_id");

      setActiveBranchId(branchId);
      setKotSettings(null);
      autoPrintedKOTsRef.current.clear();
      knownOrderIdsRef.current = null;
    };

    resolveBranch();

    window.addEventListener(
      "branch-changed",
      handleBranchChange,
    );

    window.addEventListener(
      "storage",
      resolveBranch,
    );

    return () => {
      window.removeEventListener(
        "branch-changed",
        handleBranchChange,
      );

      window.removeEventListener(
        "storage",
        resolveBranch,
      );
    };
  }, []);

  useEffect(() => {
    if (!activeBranchId) {
      setKotSettings(null);
      return;
    }

    void getKitchenPrintSettings(activeBranchId)
      .then(setKotSettings)
      .catch((err) => {
        console.error("Failed to load KOT settings:", err);
        showToast(
          err instanceof Error
            ? err.message
            : "Unable to load kitchen print settings.",
          "error",
        );

        // Safe fallback: never auto-print if settings cannot be loaded.
        setKotSettings({
          branch_id: activeBranchId,
          auto_print_kot: false,
          manual_print_kot: true,
          kot_copies: 1,
          print_preview: true,
        });
      });
  }, [activeBranchId]);


  useEffect(() => {
    if (typeof window === "undefined") return;

    const stored = window.localStorage.getItem("kitchen_sound_enabled");
    const enabled = stored !== "false";

    setSoundEnabled(enabled);
    soundEnabledRef.current = enabled;
  }, []);

  const kitchenNotificationAudioRef = useRef<HTMLAudioElement | null>(null);
  const audioUnlockedRef = useRef(false);

  function getKitchenNotificationAudio() {
    if (typeof window === "undefined") return null;

    if (!kitchenNotificationAudioRef.current) {
      const audio = new Audio(
        "/sounds/kitchen-new-order-notification.mp3",
      );
      audio.preload = "auto";
      audio.volume = 1;
      kitchenNotificationAudioRef.current = audio;
    }

    return kitchenNotificationAudioRef.current;
  }

  async function unlockKitchenAudio() {
    if (typeof window === "undefined") return;

    const audio = getKitchenNotificationAudio();
    if (!audio) return;

    try {
      audio.currentTime = 0;
      await audio.play();
      audio.pause();
      audio.currentTime = 0;
      audioUnlockedRef.current = true;
    } catch (error) {
      // Browsers may require a user gesture before allowing audio.
      audioUnlockedRef.current = false;
      console.warn(
        "Kitchen notification audio is waiting for a user interaction:",
        error,
      );
    }
  }

  function playNewOrderSound() {
    if (!soundEnabledRef.current) return;
    if (typeof window === "undefined") return;

    const audio = getKitchenNotificationAudio();
    if (!audio) return;

    audio.currentTime = 0;

    void audio.play()
      .then(() => {
        audioUnlockedRef.current = true;
      })
      .catch((error) => {
        console.warn(
          "Kitchen notification sound is blocked until the page receives a user interaction.",
          error,
        );
      });
  }

  function toggleSound() {
    const next = !soundEnabledRef.current;

    soundEnabledRef.current = next;
    setSoundEnabled(next);

    if (typeof window !== "undefined") {
      window.localStorage.setItem(
        "kitchen_sound_enabled",
        String(next),
      );
    }

    if (!next) {
      const audio = kitchenNotificationAudioRef.current;
      if (audio) {
        audio.pause();
        audio.currentTime = 0;
      }
      return;
    }

    // Turning Sound ON is an explicit user gesture, so use it to unlock
    // the audio element. The preference itself remains persisted.
    void unlockKitchenAudio();
  }

  useEffect(() => {
    if (typeof window === "undefined") return;

    const unlockFromUserGesture = () => {
      if (!soundEnabledRef.current || audioUnlockedRef.current) {
        return;
      }

      void unlockKitchenAudio();
    };

    // Browser autoplay policies can reset after a full page load.
    // The first click/tap/keyboard interaction unlocks audio silently;
    // the user does not need to toggle Sound off/on again.
    window.addEventListener("pointerdown", unlockFromUserGesture, {
      once: true,
      passive: true,
    });
    window.addEventListener("keydown", unlockFromUserGesture, {
      once: true,
    });

    return () => {
      window.removeEventListener(
        "pointerdown",
        unlockFromUserGesture,
      );
      window.removeEventListener(
        "keydown",
        unlockFromUserGesture,
      );
    };
  }, []);

  // Keep the user's ON/OFF preference across refreshes and reopenings.
  // We intentionally do not play a test sound during page initialization.
  useEffect(() => {
    if (!soundEnabled) return;

    void unlockKitchenAudio();
  }, [soundEnabled]);

  useEffect(() => {
    if (typeof window === "undefined" || !activeBranchId) return;

    let disposed = false;

    const closeExistingSocket = () => {
      kitchenSocketShouldReconnectRef.current = false;

      if (kitchenSocketReconnectTimerRef.current !== null) {
        window.clearTimeout(kitchenSocketReconnectTimerRef.current);
        kitchenSocketReconnectTimerRef.current = null;
      }

      const socket = kitchenSocketRef.current;
      kitchenSocketRef.current = null;

      if (socket) {
        try {
          socket.close();
        } catch {
          // Socket may already be closed.
        }
      }
    };

    closeExistingSocket();
    kitchenSocketShouldReconnectRef.current = true;

    const connect = async () => {
      if (disposed || !kitchenSocketShouldReconnectRef.current) return;

      try {
        const {
          data: { session },
        } = await supabase.auth.getSession();

        if (!session?.access_token) {
          console.warn("Kitchen WebSocket: no active session.");
          return;
        }

        const params = new URLSearchParams({
          branch_id: activeBranchId,
          access_token: session.access_token,
        });

        const socketUrl = `${WS_URL}/kitchen/ws?${params.toString()}`;

        console.info("[Kitchen WS] connecting", {
          url: socketUrl.replace(
            session.access_token,
            "***",
          ),
          branchId: activeBranchId,
        });

        const socket = new WebSocket(socketUrl);

        kitchenSocketRef.current = socket;

        socket.onopen = () => {
          console.info(
            "[Kitchen WS] connected",
            activeBranchId,
          );
        };

        socket.onmessage = (event) => {
          try {
            const message = JSON.parse(event.data);

            if (
              message.branch_id &&
              message.branch_id !== activeBranchId
            ) {
              return;
            }

            if (message.type === "connection.ready") {
              if (Array.isArray(message.orders)) {
                applySocketSnapshot(message.orders as ApiOrder[]);
              }
              return;
            }

            if (message.type === "kitchen.snapshot") {
              if (Array.isArray(message.orders)) {
                applySocketSnapshot(message.orders as ApiOrder[]);
              }
              return;
            }

            if (message.type === "kitchen.updated") {
              if (message.order) {
                const updatedOrder = message.order as ApiOrder;

                setApiOrders((current) => {
                  const exists = current.some((order) => order.id === updatedOrder.id);
                  return exists
                    ? current.map((order) =>
                        order.id === updatedOrder.id ? updatedOrder : order,
                      )
                    : [...current, updatedOrder];
                });

                setOrders((current) => {
                  const mapped = mapOrderToKitchenOrder(updatedOrder);
                  const exists = current.some(
                    (order) => order.backendId === updatedOrder.id,
                  );
                  return exists
                    ? current.map((order) =>
                        order.backendId === updatedOrder.id ? mapped : order,
                      )
                    : [...current, mapped];
                });
              }
              return;
            }

            if (message.type === "response") {
              if (message.error || message.success === false) {
                showToast(message.message ?? "Kitchen action failed.", "error");
              }
              return;
            }

            if (
              !message.order ||
              ![
                "order.confirmed",
                "order.preparing",
                "order.ready",
                "order.served",
                "order.cancelled",
              ].includes(message.type)
            ) {
              return;
            }

            const incomingOrder = message.order as ApiOrder;

            setApiOrders((current) => {
              const existingIndex = current.findIndex(
                (order) => order.id === incomingOrder.id,
              );

              if (message.type === "order.cancelled") {
                if (existingIndex === -1) return current;
                return current.filter(
                  (order) => order.id !== incomingOrder.id,
                );
              }

              if (existingIndex === -1) {
                return [...current, incomingOrder];
              }

              return current.map((order) =>
                order.id === incomingOrder.id
                  ? incomingOrder
                  : order,
              );
            });

            setOrders((current) => {
              const mappedOrder =
                mapOrderToKitchenOrder(incomingOrder);

              if (message.type === "order.cancelled") {
                return current.filter(
                  (order) =>
                    order.backendId !== incomingOrder.id,
                );
              }

              const existingIndex = current.findIndex(
                (order) =>
                  order.backendId === incomingOrder.id,
              );

              if (existingIndex === -1) {
                return [...current, mappedOrder];
              }

              return current.map((order) =>
                order.backendId === incomingOrder.id
                  ? mappedOrder
                  : order,
              );
            });

            // A confirmed order is the Kitchen's new-order event.
            // The uploaded MP3 is played immediately without waiting
            // for the 15-second polling cycle.
            if (message.type === "order.confirmed") {
              knownOrderIdsRef.current?.add(
                incomingOrder.id,
              );
              playNewOrderSound();
            }
          } catch (error) {
            console.error(
              "[Kitchen WS] Invalid message:",
              error,
            );
          }
        };

        socket.onerror = (error) => {
          console.warn("[Kitchen WS] connection error", {
            event: error,
            url: socket.url.replace(
              session.access_token,
              "***",
            ),
          });
        };

        socket.onclose = (event) => {
          console.warn("[Kitchen WS] closed", {
            code: event.code,
            reason: event.reason || "No close reason from server.",
            wasClean: event.wasClean,
          });
          if (kitchenSocketRef.current === socket) {
            kitchenSocketRef.current = null;
          }

          if (
            disposed ||
            !kitchenSocketShouldReconnectRef.current
          ) {
            return;
          }

          kitchenSocketReconnectTimerRef.current =
            window.setTimeout(() => {
              void connect();
            }, 3000);
        };
      } catch (error) {
        console.error(
          "[Kitchen WS] failed to connect:",
          error,
        );

        if (
          !disposed &&
          kitchenSocketShouldReconnectRef.current
        ) {
          kitchenSocketReconnectTimerRef.current =
            window.setTimeout(() => {
              void connect();
            }, 3000);
        }
      }
    };

    void connect();

    return () => {
      disposed = true;
      closeExistingSocket();
    };
  }, [activeBranchId]);

  function applySocketSnapshot(nextApiOrders: ApiOrder[]) {
    const filtered = nextApiOrders.filter(
      (order) =>
        order.status === "confirmed" ||
        order.status === "preparing" ||
        order.status === "ready" ||
        order.status === "served",
    );

    setApiOrders(filtered);
    setOrders(filtered.map(mapOrderToKitchenOrder));
    knownOrderIdsRef.current = new Set(filtered.map((order) => order.id));
  }

  function sendKitchenCommand(command: {
    type: "kitchen.sync" | "kitchen.confirm" | "kitchen.status" | "kitchen.serve";
    request_id?: string;
    order_id?: string;
    status?: "preparing" | "ready";
  }) {
    const socket = kitchenSocketRef.current;

    if (!socket || socket.readyState !== WebSocket.OPEN) {
      throw new Error("Kitchen realtime connection is not ready.");
    }

    socket.send(JSON.stringify(command));
  }

  const handlePrintKOT = async (order: KitchenOrder) => {
  try {
    if (!activeBranchId) {
      throw new Error("No active branch selected.");
    }

    const kot = await getKOT(order.backendId, activeBranchId);

    await sendKOTToPrintAgent(
      kot,
      activeBranchId,
      kotSettings ?? { kot_copies: 1 },
    );

    showToast(`${order.id} KOT sent to kitchen printer.`, "success");
  } catch (error) {
    console.error("KOT print failed:", error);
    showToast(
      error instanceof Error ? error.message : "KOT print failed.",
      "error",
    );
  }
};

  async function updateStatus(
    id: string,
    status: KitchenStatus,
  ) {
    const order = orders.find((item) => item.id === id);
    if (!order) return;

    const previousOrders = orders;
    const previousSelectedOrder = selectedOrder;

    setOrders((current) =>
      current.map((item) =>
        item.id === id
          ? {
              ...item,
              status,
              startedAt:
                status === "preparing"
                  ? Date.now()
                  : item.startedAt,
            }
          : item,
      ),
    );

    setSelectedOrder((current) =>
      current?.id === id
        ? {
            ...current,
            status,
            startedAt:
              status === "preparing"
                ? Date.now()
                : current.startedAt,
          }
        : current,
    );

    try {
      if (status === "preparing") {
        sendKitchenCommand({
          type: "kitchen.status",
          order_id: order.backendId,
          status: "preparing",
        });
      } else if (status === "ready") {
        sendKitchenCommand({
          type: "kitchen.status",
          order_id: order.backendId,
          status: "ready",
        });
      } else if (status === "served") {
        sendKitchenCommand({
          type: "kitchen.serve",
          order_id: order.backendId,
        });
      } else {
        sendKitchenCommand({
          type: "kitchen.confirm",
          order_id: order.backendId,
        });
      }
    } catch (err) {
      setOrders(previousOrders);
      setSelectedOrder(previousSelectedOrder);
      showToast(
        err instanceof Error
          ? err.message
          : "Kitchen realtime connection is unavailable.",
        "error",
      );
    }
  }

  const filteredOrders = useMemo(() => {
    return orders.filter((order) => {
      const matchesStatus =
        activeStatus === "all" || order.status === activeStatus;

      const query = search.toLowerCase();

      const matchesSearch =
        !query ||
        order.id.toLowerCase().includes(query) ||
        order.customer.toLowerCase().includes(query) ||
        order.table.toLowerCase().includes(query);

      return matchesStatus && matchesSearch;
    });
  }, [orders, activeStatus, search]);

  function toggleItem(orderId: string, itemId: number) {
    const order = orders.find((item) => item.id === orderId);

    // Item checkboxes are only for kitchen preparation. Once an order is
    // ready/served, its item completion state is locked.
    if (!order || order.status === "ready" || order.status === "served") {
      return;
    }

    const nextItems = order.items.map((item) =>
      item.id === itemId ? { ...item, done: !item.done } : item,
    );

    setOrders((current) =>
      current.map((item) =>
        item.id === orderId
          ? { ...item, items: nextItems }
          : item,
      ),
    );

    setSelectedOrder((current) => {
      if (!current || current.id !== orderId) return current;

      return {
        ...current,
        items: nextItems,
      };
    });
  }

  const averagePrepTime = useMemo(() => {
    const prepTimes = apiOrders
      .map((order) => {
        if (!order.preparing_at || !order.ready_at) {
          return null;
        }

        const started = new Date(order.preparing_at).getTime();
        const ready = new Date(order.ready_at).getTime();

        if (!Number.isFinite(started) || !Number.isFinite(ready)) {
          return null;
        }

        return Math.max(0, (ready - started) / 60000);
      })
      .filter((value): value is number => value !== null);

    if (!prepTimes.length) return 0;

    return Math.round(
      prepTimes.reduce((sum, value) => sum + value, 0) /
      prepTimes.length,
    );
  }, [apiOrders]);

  const onTimePercentage = useMemo(() => {
    const completedOrders = apiOrders.filter(
      (order) =>
        Boolean(order.preparing_at) &&
        Boolean(order.ready_at),
    );

    if (!completedOrders.length) return 0;

    const onTimeOrders = completedOrders.filter((order) => {
      const started = new Date(order.preparing_at!).getTime();
      const ready = new Date(order.ready_at!).getTime();

      if (!Number.isFinite(started) || !Number.isFinite(ready)) {
        return false;
      }

      const prepMinutes = (ready - started) / 60000;

      // Restaurant target: 20 minutes.
      return prepMinutes <= 20;
    });

    return Math.round(
      (onTimeOrders.length / completedOrders.length) * 100,
    );
  }, [apiOrders]);

  const newCount = orders.filter((o) => o.status === "new").length;
  const preparingCount = orders.filter(
    (o) => o.status === "preparing",
  ).length;
  const readyCount = orders.filter((o) => o.status === "ready").length;
  const urgentCount = orders.filter(
    (o) => o.priority === "Urgent" && o.status !== "served",
  ).length;

  return (
    <main className="h-[calc(100dvh-var(--global-header-height,64px))] min-h-0 overflow-y-auto overflow-x-hidden bg-[#eef2ef] text-[#17231d] p-0 lg:overflow-y-auto">
      <div className="flex min-h-full min-w-0 overflow-x-hidden">
        {/* Main */}
        <section className="min-w-0 min-h-0 flex-1">
          <div className="min-h-full min-w-0 p-3 sm:p-4 lg:p-6">
            {/* =========================================================
          Kitchen Header
      ========================================================= */}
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
                  Kitchen
                </span>
              </div>

              <div className="flex flex-wrap items-center gap-3">
                <h1 className="text-[30px] font-semibold tracking-[-0.045em] text-[#15221b] sm:text-[34px] lg:text-[38px]">
                  Kitchen
                </h1>

                
              </div>

              <p className="mt-1.5 max-w-2xl text-xs leading-5 text-[#7b8981] sm:text-sm">
                Manage KOTs, kitchen orders, preparation, and service.
              </p>
            </div>

            {/* =========================================================
          Kitchen Stats
      ========================================================= */}
            <div className="mt-5 grid grid-cols-2 gap-2.5 sm:gap-3 lg:mt-6 lg:grid-cols-4">
              <KitchenStat
                label="New orders"
                value={newCount}
                helper="Waiting to start"
                dot="bg-[#4b91c5]"
              />

              <KitchenStat
                label="Preparing"
                value={preparingCount}
                helper="Currently cooking"
                dot="bg-[#d49b20]"
              />

              <KitchenStat
                label="Ready"
                value={readyCount}
                helper="Waiting for pickup"
                dot="bg-[#2d9b65]"
              />

              <KitchenStat
                label="Urgent"
                value={urgentCount}
                helper="Needs attention"
                dot="bg-[#d66c54]"
              />
            </div>

            {/* =========================================================
          Kitchen Controls
      ========================================================= */}
            <div className="mt-4 flex flex-col gap-3 sm:mt-5 lg:flex-row lg:items-center lg:justify-between">
              {/* Stations */}
              <div className="flex w-full min-w-0 gap-1.5 overflow-x-auto rounded-xl border border-[#dce4de] bg-white p-1.5 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden lg:w-auto">
                {[
                  "All Stations",
                  "Hot Kitchen",
                  "Tandoor",
                  "Beverages",
                  "Desserts",
                ].map((station) => (
                  <button
                    key={station}
                    type="button"
                    onClick={() => setActiveStation(station)}
                    className={`whitespace-nowrap rounded-lg px-3 py-2.5 text-[10px] font-semibold transition ${activeStation === station
                        ? "bg-[#173f2d] text-white"
                        : "text-[#6d7a73] hover:bg-[#f2f6f3]"
                      }`}
                  >
                    {station}
                  </button>
                ))}
              </div>

              {/* Kitchen actions */}
              <div className="flex w-full items-center justify-between gap-2 sm:w-auto">
                <button
                  type="button"
                  onClick={() => setActiveStatus("all")}
                  className={`rounded-xl border px-3 py-2.5 text-[10px] font-semibold transition ${activeStatus === "all"
                      ? "border-[#bcd5c5] bg-[#eef7f1] text-[#28764e]"
                      : "border-[#dce4de] bg-white text-[#66746c] hover:bg-[#f5f8f6]"
                    }`}
                >
                  All {orders.length}
                </button>

                <button
                  type="button"
                  onClick={() => {
                    toggleSound();
                  }}
                  aria-pressed={soundEnabled}
                  className={`flex items-center gap-2 rounded-xl border px-3 py-2.5 text-[10px] font-semibold transition ${
                    soundEnabled
                      ? "border-[#bcd5c5] bg-[#eef7f1] text-[#28764e]"
                      : "border-[#dce4de] bg-white text-[#66746c] hover:bg-[#f5f8f6]"
                  }`}
                >
                  <Bell size={12} />
                  Sound {soundEnabled ? "on" : "off"}
                </button>
              </div>
            </div>
{/* =========================================================
          Order Board
      ========================================================= */}
            <div className="mt-4 grid min-w-0 grid-cols-1 gap-3 sm:gap-4 md:grid-cols-2 xl:mt-5 xl:grid-cols-4">
              {/* New */}
              <KitchenColumn
                title="New"
                subtitle="Start cooking"
                status="new"
                count={newCount}
                orders={filteredOrders.filter(
                  (order) => order.status === "new",
                )}
                onSelect={setSelectedOrder}
                onStatusChange={updateStatus}
                onToggleItem={toggleItem}
                onPrintKOT={handlePrintKOT}
                showPrintKOT={kotSettings?.manual_print_kot !== false}
              />

              {/* Preparing */}
              <KitchenColumn
                title="Preparing"
                subtitle="On the line"
                status="preparing"
                count={preparingCount}
                orders={filteredOrders.filter(
                  (order) => order.status === "preparing",
                )}
                onSelect={setSelectedOrder}
                onStatusChange={updateStatus}
                onToggleItem={toggleItem}
                onPrintKOT={handlePrintKOT}
                showPrintKOT={kotSettings?.manual_print_kot !== false}
              />

              {/* Ready */}
              <KitchenColumn
                title="Ready"
                subtitle="Ready to serve"
                status="ready"
                count={readyCount}
                orders={filteredOrders.filter(
                  (order) => order.status === "ready",
                )}
                onSelect={setSelectedOrder}
                onStatusChange={updateStatus}
                onToggleItem={toggleItem}
                onPrintKOT={handlePrintKOT}
                showPrintKOT={kotSettings?.manual_print_kot !== false}
              />

              {/* Served */}
              <KitchenColumn
                title="Served"
                subtitle="Completed"
                status="served"
                count={orders.filter(
                  (order) => order.status === "served",
                ).length}
                orders={filteredOrders.filter(
                  (order) => order.status === "served",
                )}
                onSelect={setSelectedOrder}
                onStatusChange={updateStatus}
                onToggleItem={toggleItem}
                onPrintKOT={handlePrintKOT}
                showPrintKOT={kotSettings?.manual_print_kot !== false}
              />
            </div>

            {/* =========================================================
          Kitchen Performance
      ========================================================= */}
            <div className="mt-4 flex flex-col gap-4 rounded-2xl border border-[#dce4de] bg-white px-4 py-4 sm:px-5 sm:py-4 lg:mt-5 lg:flex-row lg:items-center lg:justify-between">
              <div className="flex items-center gap-3">
                <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#eef7f1] text-[#28764e]">
                  <ChefHat size={15} />
                </div>

                <div>
                  <p className="text-xs font-semibold text-[#3b4b42]">
                    Kitchen performance
                  </p>

                  <p className="mt-0.5 text-[10px] text-[#8a958f]">
                    Based on kitchen start → ready timestamps
                  </p>
                </div>
              </div>

              <div className="flex items-center justify-between gap-4 sm:gap-5">
                <div>
                  <p className="text-right text-[18px] font-semibold tracking-[-0.03em] text-[#26362d]">
                    {averagePrepTime} min
                  </p>

                  <p className="text-[9px] text-[#8d9892]">
                    Average prep time
                  </p>
                </div>

                <div className="h-8 w-px bg-[#e5ebe7]" />

                <div>
                  <p className="text-right text-[18px] font-semibold tracking-[-0.03em] text-[#28764e]">
                    {onTimePercentage}%
                  </p>

                  <p className="text-[9px] text-[#8d9892]">
                    On-time orders
                  </p>
                </div>
              </div>
            </div>
          </div>
        </section>
      </div>

      {/* Order detail drawer */}
      {selectedOrder && (
        <div
          className="fixed inset-0 z-50 flex justify-end bg-[#10261b]/25 backdrop-blur-[2px]"
          onClick={() => setSelectedOrder(null)}
        >
          <div
            className="h-full w-full max-w-[430px] overflow-y-auto bg-white shadow-2xl sm:max-w-[430px]"
            onClick={(event) => event.stopPropagation()}
          >
            <div className="flex items-center justify-between border-b border-[#e5ebe7] px-4 py-4 sm:px-6 sm:py-5">
              <div>
                <p className="text-[10px] font-medium uppercase tracking-[0.12em] text-[#89958f]">
                  Kitchen order
                </p>

                <h2 className="mt-1 text-[22px] font-semibold tracking-[-0.04em] text-[#18261e] sm:text-[25px]">
                  {selectedOrder.id}
                </h2>
              </div>

              <button
                onClick={() => setSelectedOrder(null)}
                className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#f3f6f4]"
              >
                <X size={16} />
              </button>
            </div>

            <div className="p-4 sm:p-6">
              <div className="flex items-center justify-between">
                <StatusBadge status={selectedOrder.status} />

                <PriorityBadge
                  priority={selectedOrder.priority}
                />
              </div>

              <div className="mt-5 rounded-2xl border border-[#e5ebe7] bg-[#fafcfb] p-4">
                <div className="flex items-center gap-3">
                  <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-[#e8f1eb] text-[#28764e]">
                    <Utensils size={18} />
                  </div>

                  <div>
                    <p className="text-sm font-semibold text-[#34443b]">
                      {selectedOrder.customer}
                    </p>

                    <p className="mt-1 text-[10px] text-[#8b9690]">
                      {selectedOrder.type}
                      {selectedOrder.table !== "—"
                        ? ` • Table ${selectedOrder.table}`
                        : ""}
                    </p>
                  </div>
                </div>

                <div className="mt-4 grid grid-cols-3 gap-1.5 sm:gap-2">
                  <MiniDetail
                    label="Guests"
                    value={
                      selectedOrder.guests?.toString() ?? "—"
                    }
                    icon={Users}
                  />

                  <MiniDetail
                    label="Elapsed"
                    value={`${selectedOrder.elapsed}m`}
                    icon={Clock3}
                  />

                  <MiniDetail
                    label="Server"
                    value={selectedOrder.server ?? "—"}
                    icon={Users}
                  />
                </div>
              </div>

              <div className="mt-6">
                <div className="flex items-center justify-between">
                  <p className="text-sm font-semibold text-[#2d3d34]">
                    Items
                  </p>

                  <span className="text-[10px] text-[#8c9791]">
                    {
                      selectedOrder.items.filter(
                        (item) => item.done,
                      ).length
                    }
                    /{selectedOrder.items.length} complete
                  </span>
                </div>

                <div className="mt-3 space-y-2">
                  {selectedOrder.items.map((item) => (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() =>
                        toggleItem(selectedOrder.id, item.id)
                      }
                      disabled={
                        selectedOrder.status === "ready" ||
                        selectedOrder.status === "served"
                      }
                      className={`flex w-full items-center gap-3 rounded-xl border border-[#e7ece9] p-3 text-left transition ${selectedOrder.status === "ready" ||
                        selectedOrder.status === "served"
                        ? "cursor-default"
                        : "hover:bg-[#fafcfb]"
                        }`}
                    >
                      <span
                        className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-lg border ${item.done
                          ? "border-[#2c9762] bg-[#2c9762] text-white"
                          : "border-[#ccd7d0] bg-white text-transparent"
                          }`}
                      >
                        <Check size={13} />
                      </span>

                      <div className="min-w-0 flex-1">
                        <p
                          className={`text-xs font-semibold ${item.done
                            ? "text-[#8b9690] line-through"
                            : "text-[#3d4d44]"
                            }`}
                        >
                          {item.name}
                        </p>

                        {item.note && (
                          <p className="mt-1 text-[10px] font-medium text-[#b16f17]">
                            Note: {item.note}
                          </p>
                        )}
                      </div>

                      <span className="rounded-lg bg-[#f1f4f2] px-2 py-1 text-[10px] font-bold text-[#68756e]">
                        ×{item.quantity}
                      </span>
                    </button>
                  ))}
                </div>
              </div>

              <div className="mt-6 space-y-2 sm:mt-7">
                {kotSettings?.manual_print_kot !== false && (
                  <button
                    type="button"
                    onClick={() =>
                      void handlePrintKOT(selectedOrder)
                    }
                    className="flex h-12 w-full items-center justify-center gap-2 rounded-xl border border-[#dce4de] bg-white text-sm font-semibold text-[#31513f] hover:bg-[#f7faf8]"
                  >
                    <Printer size={15} />
                    Print KOT
                  </button>
                )}

                {selectedOrder.status === "new" && (
                  <button
                    onClick={() =>
                      updateStatus(
                        selectedOrder.id,
                        "preparing",
                      )
                    }
                    className="flex h-12 w-full items-center justify-center gap-2 rounded-xl bg-[#173f2d] text-sm font-semibold text-white"
                  >
                    <Play size={15} />
                    Start preparing
                  </button>
                )}

                {selectedOrder.status === "preparing" && (
                  <button
                    onClick={() =>
                      updateStatus(
                        selectedOrder.id,
                        "ready",
                      )
                    }
                    disabled={
                      selectedOrder.items.length === 0 ||
                      selectedOrder.items.some((item) => !item.done)
                    }
                    className="flex h-12 w-full items-center justify-center gap-2 rounded-xl bg-[#173f2d] text-sm font-semibold text-white disabled:cursor-not-allowed disabled:opacity-45"
                  >
                    <CheckCircle2 size={15} />
                    Mark order ready
                  </button>
                )}

                {selectedOrder.status === "preparing" &&
                  selectedOrder.items.some((item) => !item.done) && (
                    <p className="text-center text-[10px] font-medium text-[#9a6d22]">
                      Complete all items before marking the order ready.
                    </p>
                  )}

                {selectedOrder.status === "ready" && (
                  <button
                    onClick={() =>
                      updateStatus(
                        selectedOrder.id,
                        "served",
                      )
                    }
                    className="flex h-12 w-full items-center justify-center gap-2 rounded-xl bg-[#173f2d] text-sm font-semibold text-white"
                  >
                    <Utensils size={15} />
                    Mark served
                  </button>
                )}
              </div>
            </div>
          </div>
        </div>
      )}
      {toast && (
        <div
          className={`fixed right-4 top-4 z-[100] flex max-w-[360px] items-start gap-3 rounded-2xl border px-4 py-3 shadow-xl backdrop-blur-md ${
            toast.type === "success"
              ? "border-[#c9e4d3] bg-[#f2fbf5] text-[#286b47]"
              : toast.type === "error"
                ? "border-[#efc8bd] bg-[#fff5f2] text-[#a6533e]"
                : "border-[#dce4de] bg-white text-[#3e5147]"
          }`}
          role="status"
          aria-live="polite"
        >
          <div
            className={`mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full ${
              toast.type === "success"
                ? "bg-[#d8f0df]"
                : toast.type === "error"
                  ? "bg-[#f8ddd5]"
                  : "bg-[#eef3ef]"
            }`}
          >
            {toast.type === "success" ? (
              <Check size={12} />
            ) : toast.type === "error" ? (
              <X size={12} />
            ) : (
              <Bell size={11} />
            )}
          </div>

          <p className="pt-0.5 text-xs font-semibold leading-5">
            {toast.message}
          </p>

          <button
            type="button"
            onClick={() => setToast(null)}
            className="ml-auto rounded-md p-1 opacity-60 transition hover:bg-black/5 hover:opacity-100"
            aria-label="Dismiss notification"
          >
            <X size={13} />
          </button>
        </div>
      )}

    </main>
  );
}


function KitchenStat({
  label,
  value,
  helper,
  dot,
}: {
  label: string;
  value: number;
  helper: string;
  dot: string;
}) {
  return (
    <div className="rounded-2xl border border-[#dce4de] bg-white p-3 sm:p-4">
      <div className="flex items-center gap-2">
        <span className={`h-2 w-2 rounded-full ${dot}`} />
        <p className="text-[10px] font-medium text-[#89958f]">
          {label}
        </p>
      </div>

      <div className="mt-2 flex items-end justify-between gap-2">
        <p className="text-[23px] font-semibold tracking-[-0.045em] text-[#23332a] sm:text-[26px]">
          {value}
        </p>

        <p className="text-[9px] text-[#929c97]">{helper}</p>
      </div>
    </div>
  );
}

function KitchenColumn({
  title,
  subtitle,
  status,
  count,
  orders,
  onSelect,
  onStatusChange,
  onToggleItem,
  onPrintKOT,
  showPrintKOT,
}: {
  title: string;
  subtitle: string;
  status: KitchenStatus;
  count: number;
  orders: KitchenOrder[];
  onSelect: (order: KitchenOrder) => void;
  onStatusChange: (id: string, status: KitchenStatus) => void;
  onToggleItem: (orderId: string, itemId: number) => void;
  onPrintKOT: (order: KitchenOrder) => void;
  showPrintKOT: boolean;
}) {
  const config = statusConfig[status];

  return (
    <div className="min-w-0">
      <div className="mb-3 flex items-center justify-between">
        <div className="flex items-center gap-2.5">
          <span className={`h-2.5 w-2.5 rounded-full ${config.dot}`} />

          <div>
            <p className="text-sm font-semibold text-[#2e3e35]">
              {title}
            </p>
            <p className="text-[9px] text-[#8d9892]">{subtitle}</p>
          </div>

          <span className="rounded-full bg-white px-2 py-1 text-[9px] font-bold text-[#7c8982] shadow-sm">
            {count}
          </span>
        </div>

        <button className="flex h-7 w-7 items-center justify-center rounded-lg text-[#929d97] hover:bg-white">
          <MoreHorizontal size={15} />
        </button>
      </div>

      <div className="space-y-3">
        {orders.map((order) => (
          <KitchenOrderCard
            key={order.id}
            order={order}
            onSelect={() => onSelect(order)}
            onStatusChange={onStatusChange}
            onToggleItem={onToggleItem}
            onPrintKOT={onPrintKOT}
            showPrintKOT={showPrintKOT}
          />
        ))}

        {orders.length === 0 && (
          <div className="flex min-h-[180px] flex-col items-center justify-center rounded-2xl border border-dashed border-[#ccd7d0] bg-white/50 px-5 text-center">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#f4f7f5] text-[#9aa59f]">
              <Check size={15} />
            </div>

            <p className="mt-3 text-xs font-semibold text-[#6e7b74]">
              All clear
            </p>

            <p className="mt-1 text-[9px] text-[#9aa49f]">
              No {title.toLowerCase()} orders
            </p>
          </div>
        )}
      </div>
    </div>
  );
}

function KitchenOrderCard({
  order,
  onSelect,
  onStatusChange,
  onToggleItem,
  onPrintKOT,
  showPrintKOT,
}: {
  order: KitchenOrder;
  onSelect: () => void;
  onStatusChange: (id: string, status: KitchenStatus) => void;
  onToggleItem: (orderId: string, itemId: number) => void;
  onPrintKOT: (order: KitchenOrder) => void;
  showPrintKOT: boolean;
}) {
  const completedItems = order.items.filter((item) => item.done).length;
  const allItemsCompleted =
    order.items.length > 0 && completedItems === order.items.length;

  const nextStatus: KitchenStatus | null =
    order.status === "new"
      ? "preparing"
      : order.status === "preparing"
        ? "ready"
        : order.status === "ready"
          ? "served"
          : null;

  return (
    <div
      className={`min-w-0 overflow-hidden rounded-2xl border bg-white shadow-[0_6px_20px_rgba(20,55,38,0.035)] transition hover:shadow-[0_10px_28px_rgba(20,55,38,0.07)] ${order.priority === "Urgent"
        ? "border-[#e9b9ac]"
        : order.priority === "High"
          ? "border-[#ead8ad]"
          : "border-[#dfe6e1]"
        }`}
    >
      {/* Card header */}
      <div className="flex items-start justify-between gap-2 border-b border-[#edf0ee] px-3 py-3 sm:gap-3 sm:px-4">
        <div className="min-w-0">
          <div className="flex w-full items-center justify-between gap-2 sm:w-auto">
            <button
              onClick={onSelect}
              className="text-sm font-bold text-[#26372e] hover:text-[#176b45]"
            >
              {order.id}
            </button>

            <PriorityBadge priority={order.priority} />
          </div>

          <div className="mt-1 flex items-center gap-1.5 text-[9px] text-[#8a958f]">
            {order.table !== "—" && (
              <>
                <span className="font-semibold text-[#66736c]">
                  {order.table}
                </span>
                <span>•</span>
              </>
            )}

            <span>{order.type}</span>
            <span>•</span>
            <span>{order.createdAt}</span>
          </div>
        </div>

        <div
          className={`flex shrink-0 items-center gap-1 rounded-lg px-2 py-1 text-[9px] font-bold ${order.elapsed > 30
            ? "bg-[#fff0ec] text-[#bd5d48]"
            : order.elapsed > 20
              ? "bg-[#fff7e8] text-[#9b6a10]"
              : "bg-[#f0f5f2] text-[#68766e]"
            }`}
        >
          <Clock3 size={10} />
          {order.elapsed}m
        </div>
      </div>

      {/* Customer */}
      <div className="flex items-center gap-2 px-3 pt-3 sm:px-4">
        <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-[#edf4ef] text-[9px] font-bold text-[#31734f]">
          {order.customer
            .split(" ")
            .map((word) => word[0])
            .join("")
            .slice(0, 2)}
        </div>

        <div className="min-w-0">
          <p className="truncate text-[10px] font-semibold text-[#536158]">
            {order.customer}
          </p>

          {order.guests && (
            <p className="text-[9px] text-[#929c97]">
              {order.guests} guests
            </p>
          )}
        </div>
      </div>

      {/* Items */}
      <div className="px-3 py-3 sm:px-4">
        <div className="mb-2 flex items-center justify-between">
          <span className="text-[9px] font-semibold uppercase tracking-[0.1em] text-[#98a29d]">
            Items
          </span>

          <span className="text-[9px] font-medium text-[#8b9690]">
            {completedItems}/{order.items.length}
          </span>
        </div>

        <div className="space-y-1.5">
          {order.items.map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => onToggleItem(order.id, item.id)}
              disabled={order.status === "ready" || order.status === "served"}
              className={`flex w-full items-center gap-2 rounded-lg px-1 py-1 text-left ${order.status === "ready" || order.status === "served"
                ? "cursor-default"
                : "hover:bg-[#f7f9f8]"
                }`}
            >
              <span
                className={`flex h-4 w-4 shrink-0 items-center justify-center rounded-[5px] border ${item.done
                  ? "border-[#299663] bg-[#299663] text-white"
                  : "border-[#cbd5cf] bg-white text-transparent"
                  }`}
              >
                <Check size={9} />
              </span>

              <span
                className={`min-w-0 flex-1 text-[10px] ${item.done
                  ? "text-[#9aa39e] line-through"
                  : "font-medium text-[#4c5b53]"
                  }`}
              >
                {item.name}

                {item.note && (
                  <span className="ml-1 text-[8px] font-semibold text-[#ad731c]">
                    ({item.note})
                  </span>
                )}
              </span>

              <span className="text-[9px] font-bold text-[#76837c]">
                ×{item.quantity}
              </span>
            </button>
          ))}
        </div>

        {order.status === "preparing" && !allItemsCompleted && (
          <p className="mt-2 text-center text-[9px] font-medium text-[#9a6d22]">
            Complete all items before marking the order ready.
          </p>
        )}
      </div>

      {/* Action */}
      <div className="border-t border-[#edf0ee] bg-[#fafcfb] p-2.5 sm:p-3">
        <div className={nextStatus && showPrintKOT ? "grid grid-cols-[1fr_auto] gap-2" : ""}>
          {nextStatus && (
            <button
              type="button"
              onClick={() => onStatusChange(order.id, nextStatus)}
              disabled={
                (order.status === "preparing" && !allItemsCompleted) ||
                (order.status === "ready" && !allItemsCompleted)
              }
              className="flex h-10 w-full items-center justify-center gap-2 rounded-xl bg-[#173f2d] text-[10px] font-bold text-white transition hover:bg-[#123524] disabled:cursor-not-allowed disabled:opacity-45"
            >
              {order.status === "new" && <Play size={12} />}
              {order.status === "preparing" && <Check size={12} />}
              {order.status === "ready" && <Utensils size={12} />}

              {order.status === "new" && "Start preparing"}
              {order.status === "preparing" && "Mark ready"}
              {order.status === "ready" && "Mark served"}
            </button>
          )}

          {showPrintKOT && (
            <button
              type="button"
              title="Print KOT"
              onClick={() => onPrintKOT(order)}
              className="flex h-9 items-center justify-center gap-1.5 rounded-xl border border-[#dce4de] bg-white px-3 text-[10px] font-bold text-[#31513f] hover:bg-[#f3f7f4]"
            >
              <Printer size={12} />
              KOT
            </button>
          )}
        </div>

        {order.status === "served" && (
          <div className="flex h-9 items-center justify-center gap-2 rounded-xl bg-[#f0f5f2] text-[10px] font-semibold text-[#5d6c64]">
            <CheckCircle2 size={12} />
            Order completed
          </div>
        )}
      </div>
    </div>
  );
}

function StatusBadge({ status }: { status: KitchenStatus }) {
  const config = statusConfig[status];

  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1.5 text-[10px] font-semibold ${config.bg} ${config.text}`}
    >
      <span className={`h-1.5 w-1.5 rounded-full ${config.dot}`} />
      {config.label}
    </span>
  );
}

function PriorityBadge({
  priority,
}: {
  priority: KitchenOrder["priority"];
}) {
  const config = priorityConfig[priority];

  if (priority === "Normal") return null;

  return (
    <span
      className={`inline-flex items-center gap-1 text-[8px] font-bold uppercase tracking-[0.08em] ${config.className}`}
    >
      {priority === "Urgent" ? (
        <Flame size={9} />
      ) : (
        <Zap size={9} />
      )}
      {config.label}
    </span>
  );
}

function MiniDetail({
  label,
  value,
  icon: Icon,
}: {
  label: string;
  value: string;
  icon: typeof Users;
}) {
  return (
    <div className="rounded-xl border border-[#e6ebe8] bg-white p-2.5">
      <div className="flex items-center gap-1 text-[#929c97]">
        <Icon size={10} />
        <span className="text-[8px]">{label}</span>
      </div>

      <p className="mt-1 text-[10px] font-semibold text-[#526057]">
        {value}
      </p>
    </div>
  );
}