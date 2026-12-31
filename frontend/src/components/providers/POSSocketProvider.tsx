"use client";

import {
  createContext,
  useContext,
  useEffect,
  useState,
  type ReactNode,
} from "react";
import { createClient } from "@/lib/supabase/client";
import { createStaffWebSocketTicket } from "@/lib/auth/websocket-ticket";

const supabase = createClient();

type POSSocketContextType = {
  connected: boolean;
  lastMessage: {
    id: number;
    payload: any;
  } | null;
};

const POSSocketContext = createContext<POSSocketContextType>({
  connected: false,
  lastMessage: null,
});

export function usePOSSocket() {
  return useContext(POSSocketContext);
}

export default function POSSocketProvider({
  children,
}: {
  children: ReactNode;
}) {
  const [branchId, setBranchId] = useState<string | null>(null);
  const [connected, setConnected] = useState(false);
  const [lastMessage, setLastMessage] =
    useState<POSSocketContextType["lastMessage"]>(null);

  useEffect(() => {
    const resolveBranch = () => {
      setBranchId(
        window.localStorage.getItem("active_branch_id"),
      );
    };

    resolveBranch();

    const handleBranchChange = (event: Event) => {
      const customEvent = event as CustomEvent<{
        branchId?: string;
      }>;

      setBranchId(
        customEvent.detail?.branchId ??
        window.localStorage.getItem("active_branch_id"),
      );
    };

    const handleStorage = (event: StorageEvent) => {
      if (event.key === "active_branch_id") {
        setBranchId(event.newValue);
      }
    };

    window.addEventListener("branch-changed", handleBranchChange);
    window.addEventListener("storage", handleStorage);

    return () => {
      window.removeEventListener(
        "branch-changed",
        handleBranchChange,
      );
      window.removeEventListener("storage", handleStorage);
    };
  }, []);

  useEffect(() => {
    if (!branchId) {
      setConnected(false);
      setLastMessage(null);
      return;
    }

    let socket: WebSocket | null = null;
    let reconnectTimer: number | null = null;
    let stopped = false;
    let messageId = 0;

    const connect = async () => {
      if (stopped) return;

      try {
        const {
          data: { session },
        } = await supabase.auth.getSession();

        const configuredUrl = process.env.NEXT_PUBLIC_POS_WS_URL;

        if (!configuredUrl) {
          throw new Error("NEXT_PUBLIC_POS_WS_URL is missing.");
        }

        const base = configuredUrl
          .replace(/^http:\/\//, "ws://")
          .replace(/^https:\/\//, "wss://")
          .replace(/\/+$/, "");

        const ticket = await createStaffWebSocketTicket(branchId, "pos");

        if (stopped) return;

        const query = new URLSearchParams({
          branch_id: branchId,
          ticket,
        });

        socket = new WebSocket(`${base}/ws/pos?${query.toString()}`);

        socket.onopen = () => {
          if (!stopped) {
            setConnected(true);
            console.log("[POS WS] Connected");
          }
        };

        socket.onmessage = (event) => {
          try {
            const payload = JSON.parse(event.data);

            if (payload?.branch_id && payload.branch_id !== branchId) {
              return;
            }

            setLastMessage({
              id: ++messageId,
              payload,
            });
          } catch {
            console.error("[POS WS] Invalid message");
          }
        };

        socket.onerror = () => {
          if (!stopped) setConnected(false);
        };

        socket.onclose = () => {
          if (stopped) return;

          setConnected(false);
          console.log("[POS WS] Disconnected. Reconnecting...");

          reconnectTimer = window.setTimeout(connect, 2500);
        };
      } catch (error) {
        console.error("[POS WS] Connection failed:", error);

        if (!stopped) {
          setConnected(false);
          reconnectTimer = window.setTimeout(connect, 2500);
        }
      }
    };

    void connect();

    return () => {
      stopped = true;

      if (reconnectTimer !== null) {
        window.clearTimeout(reconnectTimer);
      }

      socket?.close();
      setConnected(false);
    };
  }, [branchId]);

  return (
    <POSSocketContext.Provider
      value={{ connected, lastMessage }}
    >
      {children}
    </POSSocketContext.Provider>
  );
}