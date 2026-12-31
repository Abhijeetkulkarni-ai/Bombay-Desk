"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { createClient } from "@/lib/supabase/client";
import { createStaffWebSocketTicket } from "@/lib/auth/websocket-ticket";
import type {
  ApiOrder,
  KOTPayload,
  KOTPrintSettings,
  KitchenOrder,
  KitchenStatus,
} from "@/lib/kitchen/types";

const supabase = createClient();

const API_URL = (
  process.env.NEXT_PUBLIC_API_URL ??
  process.env.NEXT_PUBLIC_API_BASE_URL ??
  "http://localhost:4000/api/v1"
).replace(/\/$/, "");

const WS_URL = (
  process.env.NEXT_PUBLIC_WS_URL ??
  API_URL.replace(/^https:/i, "wss:").replace(/^http:/i, "ws:")
).replace(/\/$/, "");

type Toast = {
  type: "success" | "error" | "info";
  message: string;
};

export type PrintAgentStatus =
  | "checking"
  | "connected"
  | "no_printer"
  | "disconnected";

type PrintAgentPrinter = {
  name: string;
  status?: string;
  isDefault?: boolean;
};

type PrintAgent = {
  id: string;
  name: string;
  deviceId?: string;
  platform?: string;
  restaurantId?: string;
  branchId?: string | null;
  connected: boolean;
  printerCount: number;
  printers?: PrintAgentPrinter[];
};

type PrintAgentCheck = {
  status: Exclude<PrintAgentStatus, "checking">;
  agentName: string | null;
  printerName: string | null;
  printerCount: number;
};

const PRINT_AGENT_POLL_INTERVAL = 4000;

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

function isPrinterUsable(printer: PrintAgentPrinter) {
  const name = String(printer.name ?? "").trim();

  if (!name) return false;

  const status = String(printer.status ?? "")
    .trim()
    .toLowerCase();

  if (
    status === "" ||
    status === "0" ||
    status === "online" ||
    status === "ready" ||
    status === "idle"
  ) {
    return true;
  }

  if (
    status === "offline" ||
    status === "error" ||
    status === "unknown" ||
    status === "paused"
  ) {
    return false;
  }

  return true;
}

async function getPrintAgentStatus(branchId: string): Promise<PrintAgentCheck> {
  const data = await kitchenFetch<{
    success: true;
    agents: PrintAgent[];
  }>(`/print/agents?branchId=${encodeURIComponent(branchId)}`);

  const agents = Array.isArray(data.agents) ? data.agents : [];

  const connectedAgent = agents.find((agent) => agent.connected === true);

  if (!connectedAgent) {
    return {
      status: "disconnected",
      agentName: null,
      printerName: null,
      printerCount: 0,
    };
  }

  const printers = Array.isArray(connectedAgent.printers)
    ? connectedAgent.printers
    : [];

  const usablePrinters = printers.filter(isPrinterUsable);

  const selectedPrinter =
    usablePrinters.find((printer) => printer.isDefault === true) ??
    usablePrinters[0];

  if (!selectedPrinter) {
    return {
      status: "no_printer",
      agentName: connectedAgent.name ?? "Print Agent",
      printerName: null,
      printerCount: 0,
    };
  }

  return {
    status: "connected",
    agentName: connectedAgent.name ?? "Print Agent",
    printerName: selectedPrinter.name,
    printerCount: usablePrinters.length,
  };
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
      note:
        item.notes?.trim() ||
        (index === 0 ? order.notes?.trim() : "") ||
        undefined,
      done: status === "ready" || status === "served",
    })),
  };
}

async function getKitchenPrintSettings(
  branchId: string,
): Promise<KOTPrintSettings> {
  const data = await kitchenFetch<{
    success: true;
    settings: KOTPrintSettings;
  }>(`/settings/kitchen?branch_id=${encodeURIComponent(branchId)}`);

  return data.settings;
}

async function getKOT(orderId: string, branchId: string): Promise<KOTPayload> {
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

async function sendKOTToPrintAgent(
  kot: KOTPayload,
  branchId: string,
  settings: Pick<KOTPrintSettings, "kot_copies">,
) {
  const copies = Math.min(3, Math.max(1, Number(settings.kot_copies) || 1));

  const data = await kitchenFetch<{
    success: true;
    jobId?: string;
    job_id?: string;
    status?: string;
    message?: string;
  }>("/print/kot", {
    method: "POST",
    body: JSON.stringify({
      branchId,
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

  console.info(
    "[KOT Print Agent] Job sent to agent",
    data.jobId ?? data.job_id,
  );

  return data;
}

export function useKitchen() {
  const [orders, setOrders] = useState<KitchenOrder[]>([]);
  const [apiOrders, setApiOrders] = useState<ApiOrder[]>([]);

  const [activeStatus, setActiveStatus] = useState<KitchenStatus | "all">(
    "all",
  );

  const [search, setSearch] = useState("");
  const [selectedOrder, setSelectedOrder] = useState<KitchenOrder | null>(null);

  const [activeBranchId, setActiveBranchId] = useState<string | null>(null);

  const [kotSettings, setKotSettings] = useState<KOTPrintSettings | null>(null);
  const [kotPreview, setKotPreview] = useState<KOTPayload | null>(null);

  const [kotPrintState, setKotPrintState] = useState<
    "idle" | "loading" | "sending" | "sent" | "unavailable" | "error"
  >("idle");

  const [kotPrintError, setKotPrintError] = useState<string | null>(null);

  // Print Agent connection state
  const [printAgentStatus, setPrintAgentStatus] =
    useState<PrintAgentStatus>("checking");

  const [printAgentName, setPrintAgentName] = useState<string | null>(null);
  const [printAgentPrinterName, setPrintAgentPrinterName] = useState<
    string | null
  >(null);

  const [printAgentPrinterCount, setPrintAgentPrinterCount] = useState(0);

  const printAgentCheckInFlightRef = useRef(false);

  const [soundEnabled, setSoundEnabled] = useState(true);
  const soundEnabledRef = useRef(true);

  const [toast, setToast] = useState<Toast | null>(null);
  const toastTimerRef = useRef<number | null>(null);

  const kitchenSocketRef = useRef<WebSocket | null>(null);
  const kitchenSocketReconnectTimerRef = useRef<number | null>(null);
  const kitchenSocketShouldReconnectRef = useRef(true);

  const knownOrderIdsRef = useRef<Set<string> | null>(null);
  const kitchenNotificationAudioRef = useRef<HTMLAudioElement | null>(null);
  const audioUnlockedRef = useRef(false);

  function showToast(message: string, type: Toast["type"] = "info") {
    setToast({ type, message });

    if (toastTimerRef.current !== null) {
      window.clearTimeout(toastTimerRef.current);
    }

    toastTimerRef.current = window.setTimeout(() => {
      setToast(null);
      toastTimerRef.current = null;
    }, 3200);
  }

  function dismissToast() {
    setToast(null);

    if (toastTimerRef.current !== null) {
      window.clearTimeout(toastTimerRef.current);
      toastTimerRef.current = null;
    }
  }

  // ---------------------------------------------------------
  // Branch selection
  // ---------------------------------------------------------

  useEffect(() => {
    const resolveBranch = () => {
      setActiveBranchId(window.localStorage.getItem("active_branch_id"));
    };

    const handleBranchChange = (event: Event) => {
      const customEvent = event as CustomEvent<{
        branchId?: string;
      }>;

      const branchId =
        customEvent.detail?.branchId ??
        window.localStorage.getItem("active_branch_id");

      setActiveBranchId(branchId);
      setKotSettings(null);
      setKotPreview(null);
      setKotPrintState("idle");
      setKotPrintError(null);
      knownOrderIdsRef.current = null;
    };

    resolveBranch();

    window.addEventListener("branch-changed", handleBranchChange);
    window.addEventListener("storage", resolveBranch);

    return () => {
      window.removeEventListener("branch-changed", handleBranchChange);
      window.removeEventListener("storage", resolveBranch);
    };
  }, []);

  // ---------------------------------------------------------
  // Print Agent status and automatic polling
  // ---------------------------------------------------------

  async function refreshPrintAgentStatus() {
    if (!activeBranchId) {
      setPrintAgentStatus("disconnected");
      setPrintAgentName(null);
      setPrintAgentPrinterName(null);
      setPrintAgentPrinterCount(0);

      return {
        status: "disconnected",
        agentName: null,
        printerName: null,
        printerCount: 0,
      } satisfies PrintAgentCheck;
    }

    if (printAgentCheckInFlightRef.current) {
      return null;
    }

    printAgentCheckInFlightRef.current = true;

    try {
      const result = await getPrintAgentStatus(activeBranchId);

      setPrintAgentStatus(result.status);
      setPrintAgentName(result.agentName);
      setPrintAgentPrinterName(result.printerName);
      setPrintAgentPrinterCount(result.printerCount);

      return result;
    } catch (error) {
      console.error("[Print Agent] Status check failed:", error);

      setPrintAgentStatus("disconnected");
      setPrintAgentName(null);
      setPrintAgentPrinterName(null);
      setPrintAgentPrinterCount(0);

      return {
        status: "disconnected",
        agentName: null,
        printerName: null,
        printerCount: 0,
      } satisfies PrintAgentCheck;
    } finally {
      printAgentCheckInFlightRef.current = false;
    }
  }

  useEffect(() => {
    if (!activeBranchId) {
      setPrintAgentStatus("disconnected");
      setPrintAgentName(null);
      setPrintAgentPrinterName(null);
      setPrintAgentPrinterCount(0);
      return;
    }

    let cancelled = false;
    let checking = false;

    setPrintAgentStatus("checking");
    setPrintAgentName(null);
    setPrintAgentPrinterName(null);
    setPrintAgentPrinterCount(0);

    const checkConnection = async () => {
      if (cancelled || checking) return;

      checking = true;

      try {
        const result = await getPrintAgentStatus(activeBranchId);

        if (cancelled) return;

        setPrintAgentStatus(result.status);
        setPrintAgentName(result.agentName);
        setPrintAgentPrinterName(result.printerName);
        setPrintAgentPrinterCount(result.printerCount);
      } catch (error) {
        if (cancelled) return;

        console.warn("[Print Agent] Connection check failed:", error);

        setPrintAgentStatus("disconnected");
        setPrintAgentName(null);
        setPrintAgentPrinterName(null);
        setPrintAgentPrinterCount(0);
      } finally {
        checking = false;
      }
    };

    void checkConnection();

    const interval = window.setInterval(
      () => void checkConnection(),
      PRINT_AGENT_POLL_INTERVAL,
    );

    return () => {
      cancelled = true;
      window.clearInterval(interval);
    };
  }, [activeBranchId]);

  // ---------------------------------------------------------
  // KOT settings
  // ---------------------------------------------------------

  useEffect(() => {
    if (!activeBranchId) {
      setKotSettings(null);
      return;
    }

    let cancelled = false;

    void getKitchenPrintSettings(activeBranchId)
      .then((settings) => {
        if (!cancelled) setKotSettings(settings);
      })
      .catch((error) => {
        if (cancelled) return;

        console.error("Failed to load KOT settings:", error);

        showToast(
          error instanceof Error
            ? error.message
            : "Unable to load kitchen print settings.",
          "error",
        );

        setKotSettings({
          branch_id: activeBranchId,
          auto_print_kot: false,
          manual_print_kot: true,
          kot_copies: 1,
          print_preview: true,
        });
      });

    return () => {
      cancelled = true;
    };
  }, [activeBranchId]);

  // ---------------------------------------------------------
  // Notification sound
  // ---------------------------------------------------------

  function getKitchenNotificationAudio() {
    if (typeof window === "undefined") return null;

    if (!kitchenNotificationAudioRef.current) {
      const audio = new Audio("/sounds/kitchen-new-order-notification.mp3");

      audio.preload = "auto";
      audio.volume = 1;

      kitchenNotificationAudioRef.current = audio;
    }

    return kitchenNotificationAudioRef.current;
  }

  async function unlockKitchenAudio() {
    const audio = getKitchenNotificationAudio();
    if (!audio) return;

    try {
      audio.currentTime = 0;
      await audio.play();
      audio.pause();
      audio.currentTime = 0;
      audioUnlockedRef.current = true;
    } catch (error) {
      audioUnlockedRef.current = false;

      console.warn(
        "Kitchen notification audio is waiting for user interaction:",
        error,
      );
    }
  }

  function playNewOrderSound() {
    if (!soundEnabledRef.current) return;

    const audio = getKitchenNotificationAudio();
    if (!audio) return;

    audio.currentTime = 0;

    void audio
      .play()
      .then(() => {
        audioUnlockedRef.current = true;
      })
      .catch((error) => {
        console.warn("Kitchen notification sound is blocked:", error);
      });
  }

  function toggleSound() {
    const next = !soundEnabledRef.current;

    soundEnabledRef.current = next;
    setSoundEnabled(next);

    window.localStorage.setItem("kitchen_sound_enabled", String(next));

    if (!next) {
      const audio = kitchenNotificationAudioRef.current;

      if (audio) {
        audio.pause();
        audio.currentTime = 0;
      }

      return;
    }

    void unlockKitchenAudio();
  }

  useEffect(() => {
    const stored = window.localStorage.getItem("kitchen_sound_enabled");

    const enabled = stored !== "false";

    setSoundEnabled(enabled);
    soundEnabledRef.current = enabled;
  }, []);

  useEffect(() => {
    const unlockFromUserGesture = () => {
      if (!soundEnabledRef.current || audioUnlockedRef.current) {
        return;
      }

      void unlockKitchenAudio();
    };

    window.addEventListener("pointerdown", unlockFromUserGesture, {
      once: true,
      passive: true,
    });

    window.addEventListener("keydown", unlockFromUserGesture, {
      once: true,
    });

    return () => {
      window.removeEventListener("pointerdown", unlockFromUserGesture);

      window.removeEventListener("keydown", unlockFromUserGesture);
    };
  }, []);

  // ---------------------------------------------------------
  // WebSocket snapshot and live updates
  // ---------------------------------------------------------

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

    setSelectedOrder((current) => {
      if (!current) return null;

      return (
        filtered
          .map(mapOrderToKitchenOrder)
          .find((order) => order.backendId === current.backendId) ?? null
      );
    });
  }

  useEffect(() => {
    if (!activeBranchId) return;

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
      const ticket = await createStaffWebSocketTicket(
        activeBranchId,
        "kitchen",
      );
      if (disposed || !kitchenSocketShouldReconnectRef.current) {
        return;
      }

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
          ticket,
        });

        const socketUrl = `${WS_URL}/kitchen/ws?${params.toString()}`;

        const socket = new WebSocket(socketUrl);

        kitchenSocketRef.current = socket;

        console.info("[Kitchen WS] connecting", {
          branchId: activeBranchId,
        });

        socket.onopen = () => {
          console.info("[Kitchen WS] connected", activeBranchId);
        };

        socket.onmessage = (event) => {
          try {
            const message = JSON.parse(event.data);

            if (message.branch_id && message.branch_id !== activeBranchId) {
              return;
            }

            if (
              message.type === "connection.ready" ||
              message.type === "kitchen.snapshot"
            ) {
              if (Array.isArray(message.orders)) {
                applySocketSnapshot(message.orders as ApiOrder[]);
              }

              return;
            }

            if (message.type === "kitchen.updated") {
              if (!message.order) return;

              const updatedOrder = message.order as ApiOrder;

              const mapped = mapOrderToKitchenOrder(updatedOrder);

              setApiOrders((current) => {
                const exists = current.some(
                  (order) => order.id === updatedOrder.id,
                );

                return exists
                  ? current.map((order) =>
                      order.id === updatedOrder.id ? updatedOrder : order,
                    )
                  : [...current, updatedOrder];
              });

              setOrders((current) => {
                const exists = current.some(
                  (order) => order.backendId === updatedOrder.id,
                );

                return exists
                  ? current.map((order) =>
                      order.backendId === updatedOrder.id ? mapped : order,
                    )
                  : [...current, mapped];
              });

              setSelectedOrder((current) =>
                current?.backendId === updatedOrder.id ? mapped : current,
              );

              return;
            }

            if (message.type === "response") {
              if (message.error || message.success === false) {
                showToast(message.message ?? "Kitchen action failed.", "error");
              }

              return;
            }

            const supportedEvents = [
              "order.confirmed",
              "order.preparing",
              "order.ready",
              "order.served",
              "order.cancelled",
            ];

            if (!message.order || !supportedEvents.includes(message.type)) {
              return;
            }

            const incomingOrder = message.order as ApiOrder;

            const mappedOrder = mapOrderToKitchenOrder(incomingOrder);

            const cancelled = message.type === "order.cancelled";

            setApiOrders((current) => {
              const exists = current.some(
                (order) => order.id === incomingOrder.id,
              );

              if (cancelled) {
                return current.filter((order) => order.id !== incomingOrder.id);
              }

              return exists
                ? current.map((order) =>
                    order.id === incomingOrder.id ? incomingOrder : order,
                  )
                : [...current, incomingOrder];
            });

            setOrders((current) => {
              const exists = current.some(
                (order) => order.backendId === incomingOrder.id,
              );

              if (cancelled) {
                return current.filter(
                  (order) => order.backendId !== incomingOrder.id,
                );
              }

              return exists
                ? current.map((order) =>
                    order.backendId === incomingOrder.id ? mappedOrder : order,
                  )
                : [...current, mappedOrder];
            });

            setSelectedOrder((current) => {
              if (current?.backendId !== incomingOrder.id) {
                return current;
              }

              return cancelled ? null : mappedOrder;
            });

            if (message.type === "order.confirmed") {
              knownOrderIdsRef.current?.add(incomingOrder.id);

              playNewOrderSound();
            }
          } catch (error) {
            console.error("[Kitchen WS] Invalid message:", error);
          }
        };

        socket.onerror = (error) => {
          console.warn("[Kitchen WS] connection error", error);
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

          if (disposed || !kitchenSocketShouldReconnectRef.current) {
            return;
          }

          kitchenSocketReconnectTimerRef.current = window.setTimeout(() => {
            void connect();
          }, 3000);
        };
      } catch (error) {
        console.error("[Kitchen WS] failed to connect:", error);

        if (!disposed && kitchenSocketShouldReconnectRef.current) {
          kitchenSocketReconnectTimerRef.current = window.setTimeout(() => {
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

  // ---------------------------------------------------------
  // WebSocket commands
  // ---------------------------------------------------------

  function sendKitchenCommand(command: {
    type:
      | "kitchen.sync"
      | "kitchen.confirm"
      | "kitchen.status"
      | "kitchen.serve";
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

  // ---------------------------------------------------------
  // KOT preview controls
  // ---------------------------------------------------------

  function closeKOTPreview() {
    setKotPreview(null);
    setKotPrintError(null);
    setKotPrintState("idle");
  }

  // ---------------------------------------------------------
  // KOT printing
  // ---------------------------------------------------------

  async function handlePrintKOT(order: KitchenOrder) {
    if (!activeBranchId) {
      setKotPrintState("error");
      setKotPrintError("No active branch selected.");

      showToast("No active branch selected.", "error");

      return;
    }

    let kot: KOTPayload | null = null;

    setKotPrintState("loading");
    setKotPrintError(null);
    setKotPreview(null);

    try {
      // Fetch the KOT first. Never use a print job to test connectivity.
      kot = await getKOT(order.backendId, activeBranchId);

      // Always perform a fresh check before sending.
      const agent = await getPrintAgentStatus(activeBranchId);

      setPrintAgentStatus(agent.status);
      setPrintAgentName(agent.agentName);
      setPrintAgentPrinterName(agent.printerName);
      setPrintAgentPrinterCount(agent.printerCount);

      if (agent.status !== "connected") {
        setKotPreview(kot);
        setKotPrintState("unavailable");

        const message =
          agent.status === "no_printer"
            ? "Print Agent is connected, but no usable printer is available. KOT preview is ready."
            : "Print Agent is offline. KOT preview is ready.";

        setKotPrintError(message);
        showToast(message, "info");

        return;
      }

      setKotPrintState("sending");

      await sendKOTToPrintAgent(
        kot,
        activeBranchId,
        kotSettings ?? { kot_copies: 1 },
      );

      setKotPrintState("sent");
      setKotPrintError(null);

      showToast(`${order.id} KOT sent to Print Agent.`, "success");
    } catch (error) {
      console.error("KOT print failed:", error);

      const message =
        error instanceof Error ? error.message : "KOT print failed.";

      if (!kot) {
        setKotPrintState("error");
        setKotPrintError(message);
        showToast(message, "error");
        return;
      }

      // Recheck the agent after a failed print request.
      let agent: PrintAgentCheck;

      try {
        agent = await getPrintAgentStatus(activeBranchId);

        setPrintAgentStatus(agent.status);
        setPrintAgentName(agent.agentName);
        setPrintAgentPrinterName(agent.printerName);
        setPrintAgentPrinterCount(agent.printerCount);
      } catch {
        agent = {
          status: "disconnected",
          agentName: null,
          printerName: null,
          printerCount: 0,
        };

        setPrintAgentStatus("disconnected");
        setPrintAgentName(null);
        setPrintAgentPrinterName(null);
        setPrintAgentPrinterCount(0);
      }

      if (agent.status !== "connected") {
        setKotPreview(kot);
        setKotPrintState("unavailable");

        const previewMessage =
          "Print Agent is unavailable. KOT preview is ready.";

        setKotPrintError(previewMessage);
        showToast(previewMessage, "info");
        return;
      }

      // Agent remains connected: show the actual printing error.
      setKotPreview(null);
      setKotPrintState("error");
      setKotPrintError(message);
      showToast(message, "error");
    }
  }

  // ---------------------------------------------------------
  // Order status updates
  // ---------------------------------------------------------

  function updateStatus(id: string, status: KitchenStatus) {
    const order = orders.find((item) => item.id === id);

    if (!order) return;

    // Kitchen staff can only move New -> Preparing -> Ready.
    // Serving and closing orders remain waiter/cashier actions.
    const isAllowedTransition =
      (order.status === "new" && status === "preparing") ||
      (order.status === "preparing" && status === "ready");

    if (!isAllowedTransition) {
      return;
    }

    const previousOrders = orders;
    const previousSelectedOrder = selectedOrder;

    const updatedOrder: KitchenOrder = {
      ...order,
      status,
      startedAt: status === "preparing" ? Date.now() : order.startedAt,
    };

    setOrders((current) =>
      current.map((item) => (item.id === id ? updatedOrder : item)),
    );

    setSelectedOrder((current) =>
      current?.id === id ? updatedOrder : current,
    );

    try {
      sendKitchenCommand({
        type: "kitchen.status",
        order_id: order.backendId,
        status,
      });
    } catch (error) {
      setOrders(previousOrders);
      setSelectedOrder(previousSelectedOrder);

      showToast(
        error instanceof Error
          ? error.message
          : "Kitchen realtime connection is unavailable.",
        "error",
      );
    }
  }

  // ---------------------------------------------------------
  // Item completion
  // ---------------------------------------------------------

  function toggleItem(orderId: string, itemId: number) {
    const order = orders.find((item) => item.id === orderId);

    if (!order || order.status === "ready" || order.status === "served") {
      return;
    }

    const nextItems = order.items.map((item) =>
      item.id === itemId ? { ...item, done: !item.done } : item,
    );

    setOrders((current) =>
      current.map((item) =>
        item.id === orderId ? { ...item, items: nextItems } : item,
      ),
    );

    setSelectedOrder((current) =>
      current?.id === orderId ? { ...current, items: nextItems } : current,
    );
  }

  // ---------------------------------------------------------
  // Filtering and counts
  // ---------------------------------------------------------

  const filteredOrders = useMemo(() => {
    const query = search.trim().toLowerCase();

    return orders.filter((order) => {
      const matchesStatus =
        activeStatus === "all" || order.status === activeStatus;

      const matchesSearch =
        !query ||
        order.id.toLowerCase().includes(query) ||
        order.customer.toLowerCase().includes(query) ||
        order.table.toLowerCase().includes(query) ||
        order.items.some((item) => item.name.toLowerCase().includes(query));

      return matchesStatus && matchesSearch;
    });
  }, [orders, activeStatus, search]);

  const counts = useMemo(
    () => ({
      all: orders.length,
      new: orders.filter((order) => order.status === "new").length,
      preparing: orders.filter((order) => order.status === "preparing").length,
      ready: orders.filter((order) => order.status === "ready").length,
      served: orders.filter((order) => order.status === "served").length,
    }),
    [orders],
  );

  const urgentCount = orders.filter(
    (order) => order.priority === "Urgent" && order.status !== "served",
  ).length;

  // ---------------------------------------------------------
  // Kitchen performance
  // ---------------------------------------------------------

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
      prepTimes.reduce((sum, value) => sum + value, 0) / prepTimes.length,
    );
  }, [apiOrders]);

  const onTimePercentage = useMemo(() => {
    const completedOrders = apiOrders.filter(
      (order) => Boolean(order.preparing_at) && Boolean(order.ready_at),
    );

    if (!completedOrders.length) return 0;

    const onTimeOrders = completedOrders.filter((order) => {
      const started = new Date(order.preparing_at!).getTime();

      const ready = new Date(order.ready_at!).getTime();

      if (!Number.isFinite(started) || !Number.isFinite(ready)) {
        return false;
      }

      return (ready - started) / 60000 <= 20;
    });

    return Math.round((onTimeOrders.length / completedOrders.length) * 100);
  }, [apiOrders]);

  // ---------------------------------------------------------
  // Cleanup
  // ---------------------------------------------------------

  useEffect(() => {
    return () => {
      if (toastTimerRef.current !== null) {
        window.clearTimeout(toastTimerRef.current);
      }

      const audio = kitchenNotificationAudioRef.current;

      if (audio) {
        audio.pause();
        audio.currentTime = 0;
      }
    };
  }, []);

  return {
    orders,
    apiOrders,
    filteredOrders,

    activeStatus,
    setActiveStatus,
    search,
    setSearch,

    activeBranchId,
    kotSettings,

    selectedOrder,
    setSelectedOrder,

    soundEnabled,
    toggleSound,

    toast,
    showToast,
    dismissToast,

    updateStatus,
    toggleItem,
    handlePrintKOT,

    // KOT preview and print state
    kotPreview,
    kotPrintState,
    kotPrintError,
    closeKOTPreview,

    // Print Agent connection state
    printAgentStatus,
    printAgentName,
    printAgentPrinterName,
    printAgentPrinterCount,
    refreshPrintAgentStatus,

    counts,
    newCount: counts.new,
    preparingCount: counts.preparing,
    readyCount: counts.ready,
    urgentCount,

    averagePrepTime,
    onTimePercentage,
  };
}
