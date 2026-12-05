"use client";
import { useCallback, useEffect, useState } from "react";
import { toast } from "sonner";
import { API_URL, getAccessToken, getPOSOrders } from "@/lib/pos/api";
import type { ActiveOrder, SocketStatus } from "@/lib/pos/types";
import { enrichOrderPayment, orderTypeName, statusLabel } from "@/lib/pos/utils";

const CLOSED = ["cancelled", "completed", "paid"];

/** Live order list: REST snapshot + branch-scoped WebSocket updates. */
export function usePOSOrders(branchId: string | null, enabled: boolean, onError: (m: string) => void) {
  const [orders, setOrders] = useState<ActiveOrder[]>([]);
  const [loading, setLoading] = useState(false);
  const [socketStatus, setSocketStatus] = useState<SocketStatus>("disconnected");

  const reload = useCallback(
    async (silent = false) => {
      if (!branchId) return setOrders([]);
      try {
        if (!silent) setLoading(true);
        const r = await getPOSOrders(branchId);
        setOrders(
          (r.orders ?? [])
            .filter((o) => !o.branch_id || o.branch_id === branchId)
            .map(enrichOrderPayment),
        );
      } catch (err) {
        if (!silent) onError(err instanceof Error ? err.message : "Unable to load orders.");
      } finally {
        if (!silent) setLoading(false);
      }
    },
    [branchId, onError],
  );

  const upsert = useCallback(
    (order: ActiveOrder) => setOrders((c) => [order, ...c.filter((o) => o.id !== order.id)]),
    [],
  );
  const remove = useCallback((id: string) => setOrders((c) => c.filter((o) => o.id !== id)), []);

  useEffect(() => {
    if (!enabled || !branchId) return;
    let socket: WebSocket | null = null;
    let timer: number | null = null;
    let stopped = false;
    setSocketStatus("connecting");

    const retry = () => {
      if (!stopped) timer = window.setTimeout(connect, 2500);
    };

    const connect = async () => {
      if (stopped) return;
      try {
        const token = await getAccessToken();
        const explicit = process.env.NEXT_PUBLIC_POS_WS_URL?.replace(/\/$/, "");
        const base = explicit ?? API_URL.replace(/^http/i, (p) => (p.toLowerCase() === "https" ? "wss" : "ws"));
        const params = new URLSearchParams({ branch_id: branchId });
        if (token) params.set("token", token);

        socket = new WebSocket(`${base}/ws/pos?${params}`);
        socket.onopen = () => !stopped && setSocketStatus("connected");
        socket.onerror = () => setSocketStatus("disconnected");
        socket.onclose = () => {
          setSocketStatus("disconnected");
          retry();
        };
        socket.onmessage = (ev) => {
          try {
            const payload = JSON.parse(ev.data);
            const type = payload?.type ?? payload?.event;
            const order = payload?.order as ActiveOrder | undefined;
            if (!order?.id) return;
            if (order.branch_id && order.branch_id !== branchId) return;

            setOrders((current) => {
              const rest = current.filter((o) => o.id !== order.id);
              if (CLOSED.includes(String(order.status).toLowerCase())) return rest;
              const existing = current.find((o) => o.id === order.id);
              return [enrichOrderPayment({ ...existing, ...order } as ActiveOrder), ...rest];
            });

            if (type === "order.confirmed" || type === "order.created") {
              toast.success(`#${order.order_number} · ${orderTypeName(order.order_type)} order confirmed`);
            } else if (["order.preparing", "order.ready", "order.status_changed"].includes(type)) {
              toast.info(`#${order.order_number} · ${statusLabel(order.status)}`);
            }
          } catch {
            /* ignore malformed messages */
          }
        };
      } catch {
        setSocketStatus("disconnected");
        retry();
      }
    };

    void connect();
    return () => {
      stopped = true;
      setSocketStatus("disconnected");
      if (timer !== null) window.clearTimeout(timer);
      socket?.close();
    };
  }, [enabled, branchId]);

  return { orders, loading, socketStatus, reload, upsert, remove };
}
