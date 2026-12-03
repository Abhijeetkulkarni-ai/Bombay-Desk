import type { Logger } from "pino";

type KitchenSocket = {
  readyState?: number;
  OPEN?: number;
  send: (data: string) => void;
  close?: () => void;
};

type KitchenEvent = {
  type:
    | "connection.ready"
    | "order.confirmed"
    | "order.preparing"
    | "order.ready"
    | "order.served"
    | "order.cancelled";
  branch_id: string;
  order?: unknown;
  kot?: unknown;
};

const socketsByBranch = new Map<string, Set<KitchenSocket>>();

function isOpen(socket: KitchenSocket) {
  // WebSocket.OPEN is normally 1. Keep this compatible with ws and
  // websocket implementations that expose OPEN on the instance.
  return socket.readyState === undefined ||
    socket.readyState === 1 ||
    socket.readyState === socket.OPEN;
}

export function registerKitchenSocket(
  branchId: string,
  socket: KitchenSocket,
  logger?: Logger,
) {
  let sockets = socketsByBranch.get(branchId);

  if (!sockets) {
    sockets = new Set<KitchenSocket>();
    socketsByBranch.set(branchId, sockets);
  }

  sockets.add(socket);

  logger?.info(
    { branchId, connections: sockets.size },
    "Kitchen WebSocket connected",
  );
}

export function unregisterKitchenSocket(
  branchId: string,
  socket: KitchenSocket,
) {
  const sockets = socketsByBranch.get(branchId);
  if (!sockets) return;

  sockets.delete(socket);

  if (sockets.size === 0) {
    socketsByBranch.delete(branchId);
  }
}

export function broadcastKitchenOrderEvent(
  branchId: string,
  event: KitchenEvent,
) {
  const sockets = socketsByBranch.get(branchId);
  if (!sockets?.size) return;

  const payload = JSON.stringify(event);

  for (const socket of [...sockets]) {
    if (!isOpen(socket)) {
      sockets.delete(socket);
      continue;
    }

    try {
      socket.send(payload);
    } catch {
      sockets.delete(socket);
    }
  }

  if (sockets.size === 0) {
    socketsByBranch.delete(branchId);
  }
}

export function getKitchenWebSocketConnectionCount(
  branchId?: string,
) {
  if (branchId) {
    return socketsByBranch.get(branchId)?.size ?? 0;
  }

  let count = 0;
  for (const sockets of socketsByBranch.values()) {
    count += sockets.size;
  }

  return count;
}
