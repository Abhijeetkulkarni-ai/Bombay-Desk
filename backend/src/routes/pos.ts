import type {
  FastifyInstance,
  FastifyRequest,
} from "fastify";

import {
  createClient,
  type SupabaseClient,
} from "@supabase/supabase-js";

import {
  findAgentAndPrinter,
  sendPrintJob,
} from "../print/print.socket.js";
import { env } from "../config/env.js";
import { broadcastKitchenOrderEvent } from "./realtime/kitchen-realtime.js";

type PosSocket = {
  readyState?: number;
  OPEN?: number;
  send: (data: string) => void;
  close?: () => void;
  on: (
    event: "close" | "error",
    handler: (...args: any[]) => void,
  ) => void;
};

type PosRealtimeEvent = {
  type:
    | "connection.ready"
    | "order.created"
    | "order.confirmed"
    | "order.preparing"
    | "order.ready"
    | "order.served"
    | "order.completed"
    | "order.cancelled"
    | "order.updated";
  branch_id: string;
  order?: unknown;
  orders?: unknown[];
  payment?: unknown;
};

const posSocketsByBranch = new Map<string, Set<PosSocket>>();

function isPosSocketOpen(socket: PosSocket) {
  return (
    socket.readyState === undefined ||
    socket.readyState === 1 ||
    socket.readyState === socket.OPEN
  );
}

function registerPosSocket(
  branchId: string,
  socket: PosSocket,
  logger?: any,
) {
  let sockets = posSocketsByBranch.get(branchId);

  if (!sockets) {
    sockets = new Set<PosSocket>();
    posSocketsByBranch.set(branchId, sockets);
  }

  sockets.add(socket);

  logger?.info(
    { branchId, connections: sockets.size },
    "POS WebSocket connected",
  );

  const cleanup = () => {
    unregisterPosSocket(branchId, socket);
  };

  socket.on("close", cleanup);
  socket.on("error", cleanup);
}

function unregisterPosSocket(
  branchId: string,
  socket: PosSocket,
) {
  const sockets = posSocketsByBranch.get(branchId);
  if (!sockets) return;

  sockets.delete(socket);

  if (sockets.size === 0) {
    posSocketsByBranch.delete(branchId);
  }
}

function broadcastPosOrderEvent(
  branchId: string,
  event: PosRealtimeEvent,
) {
  const sockets = posSocketsByBranch.get(branchId);

  if (!sockets?.size) return;

  const payload = JSON.stringify(event);

  for (const socket of [...sockets]) {
    if (!isPosSocketOpen(socket)) {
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
    posSocketsByBranch.delete(branchId);
  }
}

/* ============================================================================
 * TYPES
 * ========================================================================== */

type OrderType =
  | "dine_in"
  | "takeaway"
  | "delivery";

type OrderStatus =
  | "pending"
  | "confirmed"
  | "preparing"
  | "ready"
  | "served"
  | "completed"
  | "cancelled";

type PaymentMethod =
  | "cash"
  | "card"
  | "upi"
  | "other";

type SessionStatus =
  | "open"
  | "closed";

type CreateOrderItemBody = {
  menu_item_id: string;
  quantity: number;
  unit_price?: number;
  tax_rate?: number;
  notes?: string | null;
};

type CreateOrderBody = {
  branch_id: string;
  table_id?: string | null;

  order_type?: OrderType;

  customer_id?: string | null;
  customer_name?: string | null;
  customer_phone?: string | null;

  notes?: string | null;
  discount?: number;

  items: CreateOrderItemBody[];
};

type PaymentBody = {
  branch_id: string;
  method: PaymentMethod;
  amount?: number;
  reference?: string | null;
};

type SessionParams = {
  sessionId: string;
};

type OrderParams = {
  orderId: string;
};

type TableParams = {
  tableId: string;
};

/* ============================================================================
 * SUPABASE
 * ========================================================================== */

function getSupabase(): SupabaseClient {
  return createClient(
    env.supabaseUrl,
    env.supabaseServiceRoleKey,
    {
      auth: {
        autoRefreshToken: false,
        persistSession: false,
      },
    },
  );
}

/* ============================================================================
 * AUTH
 * ========================================================================== */

async function getAuthenticatedUser(
  request: FastifyRequest,
) {
  const authorization =
    request.headers.authorization;

  if (!authorization) {
    throw new Error(
      "Authorization token required",
    );
  }

  const [scheme, token] =
    authorization
      .trim()
      .split(/\s+/);

  if (
    scheme?.toLowerCase() !== "bearer" ||
    !token
  ) {
    throw new Error(
      "Invalid authorization header",
    );
  }

  const supabase =
    getSupabase();

  const {
    data: { user },
    error,
  } =
    await supabase.auth.getUser(
      token,
    );

  if (error || !user) {
    throw new Error(
      error?.message ??
      "Invalid or expired session",
    );
  }

  return {
    user,
    token,
  };
}

async function getAuthenticatedUserFromToken(
  token: string,
) {
  const supabase = getSupabase();

  const {
    data: { user },
    error,
  } = await supabase.auth.getUser(token);

  if (error || !user) {
    throw new Error(
      error?.message ??
        "Invalid or expired session",
    );
  }

  return {
    user,
    token,
  };
}

/* ============================================================================
 * RESTAURANT RESOLVER
 * ========================================================================== */

async function getUserRestaurant(
  userId: string,
) {
  const supabase =
    getSupabase();

  const {
    data: membership,
    error,
  } =
    await supabase
      .from("restaurant_members")
      .select(`
        restaurant_id,
        role
      `)
      .eq(
        "user_id",
        userId,
      )
      .order(
        "id",
        {
          ascending: true,
        },
      )
      .limit(1)
      .maybeSingle();

  if (error) {
    throw new Error(
      `Restaurant membership lookup failed: ${error.message}`,
    );
  }

  if (!membership) {
    throw new Error(
      "No restaurant is connected to this account.",
    );
  }

  const {
    data: restaurant,
    error: restaurantError,
  } =
    await supabase
      .from("restaurants")
      .select(`
        id,
        name
      `)
      .eq(
        "id",
        membership.restaurant_id,
      )
      .maybeSingle();

  if (restaurantError) {
    throw new Error(
      `Restaurant lookup failed: ${restaurantError.message}`,
    );
  }

  if (!restaurant) {
    throw new Error(
      "Restaurant not found.",
    );
  }

  return {
    restaurant,
    role:
      membership.role,
  };
}

/* ============================================================================
 * HELPERS
 * ========================================================================== */

function errorResponse(
  reply: any,
  status: number,
  message: string,
  error?: unknown,
) {
  return reply
    .code(status)
    .send({
      success: false,
      message,
      ...(process.env.NODE_ENV !==
        "production"
        ? {
          error:
            error instanceof Error
              ? {
                message:
                  error.message,
                name:
                  error.name,
              }
              : error,
        }
        : {}),
    });
}

function isOrderType(
  value: unknown,
): value is OrderType {
  return (
    value === "dine_in" ||
    value === "takeaway" ||
    value === "delivery"
  );
}

function isPaymentMethod(
  value: unknown,
): value is PaymentMethod {
  return (
    value === "cash" ||
    value === "card" ||
    value === "upi" ||
    value === "other"
  );
}

function isOrderStatus(
  value: unknown,
): value is OrderStatus {
  return (
    value === "pending" ||
    value === "confirmed" ||
    value === "preparing" ||
    value === "ready" ||
    value === "served" ||
    value === "completed" ||
    value === "cancelled"
  );
}

function roundMoney(
  value: number,
) {
  return Math.round(
    value * 100,
  ) / 100;
}


/* ============================================================================
 * PAYMENT STATUS ENRICHMENT
 * ========================================================================== */

type PaymentStatus = "unpaid" | "partial" | "paid";

async function addPaymentStatusToOrders(
  supabase: SupabaseClient,
  orders: any[],
) {
  if (!orders.length) {
    return orders;
  }

  const orderIds = orders.map((order) => order.id);

  const {
    data: payments,
    error,
  } = await supabase
    .from("payments")
    .select(`
      id,
      order_id,
      amount,
      method,
      status,
      paid_at
    `)
    .in("order_id", orderIds)
    .eq("status", "paid")
    .order("paid_at", { ascending: false });

  if (error) {
    throw new Error(
      `Unable to load order payments: ${error.message}`,
    );
  }

  const paymentMap = new Map<
    string,
    {
      paidAmount: number;
      latestMethod: PaymentMethod | null;
    }
  >();

  for (const payment of payments ?? []) {
    const orderId = String(payment.order_id);
    const existing = paymentMap.get(orderId);

    const amount = Number(payment.amount ?? 0);

    if (!existing) {
      paymentMap.set(orderId, {
        paidAmount: Number.isFinite(amount) ? amount : 0,
        latestMethod: isPaymentMethod(payment.method)
          ? payment.method
          : null,
      });
      continue;
    }

    existing.paidAmount = roundMoney(
      existing.paidAmount +
        (Number.isFinite(amount) ? amount : 0),
    );
  }

  return orders.map((order) => {
    const payment = paymentMap.get(String(order.id));
    const paidAmount = roundMoney(
      payment?.paidAmount ?? 0,
    );
    const orderTotal = roundMoney(
      Number(order.total ?? 0),
    );

    let paymentStatus: PaymentStatus = "unpaid";

    if (paidAmount >= orderTotal && orderTotal > 0) {
      paymentStatus = "paid";
    } else if (paidAmount > 0) {
      paymentStatus = "partial";
    }

    return {
      ...order,
      payment_status: paymentStatus,
      paid_amount: paidAmount,
      remaining_amount: roundMoney(
        Math.max(0, orderTotal - paidAmount),
      ),
      payment_method:
        payment?.latestMethod ?? null,
    };
  });
}

/* ============================================================================
 * SELECTS
 *
 * IMPORTANT:
 * order_items DOES NOT contain updated_at.
 * ========================================================================== */

const ORDER_SELECT = `
  id,
  restaurant_id,
  branch_id,
  customer_id,
  table_id,
  session_id,
  order_number,
  order_type,
  status,
  subtotal,
  discount,
  tax,
  delivery_charge,
  total,
  notes,
  created_by,
  created_at,
  updated_at
`;

const ORDER_WITH_ITEMS_SELECT = `
  ${ORDER_SELECT},
  order_items (
    id,
    order_id,
    menu_item_id,
    item_name,
    quantity,
    unit_price,
    tax_rate,
    tax_amount,
    discount,
    total,
    notes,
    created_at
  )
`;

const TABLE_SELECT = `
  id,
  branch_id,
  table_number,
  capacity,
  status,
  created_at,
  updated_at
`;

const SESSION_SELECT = `
  id,
  restaurant_id,
  branch_id,
  table_id,
  customer_id,
  customer_name,
  customer_phone,
  status,
  opened_at,
  closed_at,
  created_by
`;

/* ============================================================================
 * ACTIVE TABLE SESSION
 * ========================================================================== */

async function getOpenTableSession(
  supabase: SupabaseClient,
  tableId: string,
  restaurantId: string,
  branchId?: string | null,
) {
  let query = supabase
    .from("table_sessions")
    .select(SESSION_SELECT)
    .eq("table_id", tableId)
    .eq("restaurant_id", restaurantId)
    .eq("status", "open");

  if (branchId) {
    query = query.eq("branch_id", branchId);
  }

  const {
    data,
    error,
  } = await query.maybeSingle();

  if (error) {
    throw new Error(
      `Unable to load table session: ${error.message}`,
    );
  }

  return data;
}

/* ============================================================================
 * CREATE TABLE SESSION
 * ========================================================================== */

async function createTableSession(
  supabase: SupabaseClient,
  input: {
    restaurantId: string;
    branchId: string;
    tableId: string;
    customerId?: string | null;
    customerName?: string | null;
    customerPhone?: string | null;
    userId: string;
  },
) {
  const existing =
    await getOpenTableSession(
      supabase,
      input.tableId,
      input.restaurantId,
      input.branchId,
    );

  if (existing) {
    return existing;
  }

  const {
    data: session,
    error,
  } =
    await supabase
      .from("table_sessions")
      .insert({
        restaurant_id:
          input.restaurantId,

        branch_id:
          input.branchId,

        table_id:
          input.tableId,

        customer_id:
          input.customerId ??
          null,

        customer_name:
          input.customerName ??
          null,

        customer_phone:
          input.customerPhone ??
          null,

        status:
          "open",

        created_by:
          input.userId,
      })
      .select(
        SESSION_SELECT,
      )
      .single();

  if (error) {
    /*
     * Another request may have created
     * the session between our SELECT and INSERT.
     *
     * Because the database has a unique
     * partial index, recover by loading it.
     */
    const recovered =
      await getOpenTableSession(
        supabase,
        input.tableId,
        input.restaurantId,
        input.branchId,
      );

    if (recovered) {
      return recovered;
    }

    throw new Error(
      `Failed to create table session: ${error.message}`,
    );
  }

  return session;
}

/* ============================================================================
 * VERIFY TABLE
 * ========================================================================== */

async function getTable(
  supabase: SupabaseClient,
  tableId: string,
  branchId: string,
  restaurantId: string,
) {
  const {
    data: table,
    error,
  } =
    await supabase
      .from(
        "restaurant_tables",
      )
      .select(
        TABLE_SELECT,
      )
      .eq(
        "id",
        tableId,
      )
      .eq(
        "branch_id",
        branchId,
      )
      .maybeSingle();

  if (error) {
    throw new Error(
      `Unable to load table: ${error.message}`,
    );
  }

  if (!table) {
    throw new Error(
      "Invalid table for this branch.",
    );
  }

  return table;
}

/* ============================================================================
 * KOT PRINTING
 * ========================================================================== */

function buildKotContent(
  order: any,
  table?: any,
) {
  const lines: string[] = [];

  lines.push(
    "================================",
  );
  lines.push(
    "          BOMBAY DESK",
  );
  lines.push(
    "          KITCHEN KOT",
  );
  lines.push(
    "================================",
  );

  lines.push(
    `KOT #${order.order_number}`,
  );

  if (order.order_type === "dine_in" && table?.table_number != null) {
    lines.push(`TABLE: ${table.table_number}`);
  }

  const orderTypeLabel =
    order.order_type === "takeaway"
      ? "TAKEAWAY"
      : order.order_type === "delivery"
        ? "DELIVERY"
        : "DINE_IN";

  lines.push(`TYPE: ${orderTypeLabel}`);


  lines.push(
    `TIME: ${new Date(
      order.created_at,
    ).toLocaleTimeString(
      "en-IN",
      {
        hour: "2-digit",
        minute: "2-digit",
      },
    )}`,
  );

  lines.push(
    "--------------------------------",
  );

  for (
    const item of
    order.order_items ?? []
  ) {
    const quantity =
      Number(item.quantity);

    const name =
      String(
        item.item_name ??
        "Item",
      );

    lines.push(
      `${quantity} x ${name}`,
    );

    if (item.notes) {
      lines.push(
        `   NOTE: ${item.notes}`,
      );
    }
  }

  lines.push(
    "--------------------------------",
  );

  if (order.notes) {
    lines.push(
      "ORDER NOTE:",
    );

    lines.push(
      String(order.notes),
    );

    lines.push(
      "--------------------------------",
    );
  }

  lines.push(
    "          END OF KOT",
  );

  lines.push(
    "================================",
  );

  return lines.join("\n");
}

/* ============================================================================
 * POS ROUTES
 * ========================================================================== */

export async function posRoutes(
  app: FastifyInstance,
) {
  /* ==========================================================================
   * WEBSOCKET /ws/pos
   *
   * Final mounted path:
   *   /api/v1/ws/pos
   *
   * Browser WebSocket authentication is passed as token/access_token in
   * the query string because browser clients cannot set Authorization headers.
   * ======================================================================== */

  app.get(
    "/ws/pos",
    {
      websocket: true,
    },
    async (socket, request) => {
      const query =
        (request.query ?? {}) as {
          branch_id?: string;
          token?: string;
          access_token?: string;
        };

      const branchId =
        query.branch_id?.trim();

      const token =
        query.token?.trim() ??
        query.access_token?.trim();

      if (!branchId || !token) {
        socket.send(
          JSON.stringify({
            type: "connection.error",
            message:
              "branch_id and authentication token are required.",
          }),
        );
        socket.close();
        return;
      }

      try {
        const { user } =
          await getAuthenticatedUserFromToken(
            token,
          );

        const { restaurant } =
          await getUserRestaurant(
            user.id,
          );

        const supabase =
          getSupabase();

        const {
          data: branch,
          error: branchError,
        } = await supabase
          .from("branches")
          .select(
            "id, restaurant_id, name, code, is_active",
          )
          .eq(
            "id",
            branchId,
          )
          .eq(
            "restaurant_id",
            restaurant.id,
          )
          .eq(
            "is_active",
            true,
          )
          .maybeSingle();

        if (
          branchError ||
          !branch
        ) {
          throw new Error(
            branchError?.message ??
              "Invalid or inactive branch.",
          );
        }

        registerPosSocket(
          branchId,
          socket,
          request.log,
        );

        const {
          data: initialOrders,
          error: ordersError,
        } = await supabase
          .from("orders")
          .select(
            ORDER_WITH_ITEMS_SELECT,
          )
          .eq(
            "restaurant_id",
            restaurant.id,
          )
          .eq(
            "branch_id",
            branchId,
          )
          .not(
            "status",
            "in",
            "(completed,cancelled)",
          )
          .order(
            "created_at",
            {
              ascending: true,
            },
          );

        if (ordersError) {
          request.log.warn(
            ordersError,
            "Unable to load initial POS WebSocket orders",
          );
        }

        const enrichedOrders =
          await addPaymentStatusToOrders(
            supabase,
            initialOrders ?? [],
          );

        socket.send(
          JSON.stringify({
            type: "connection.ready",
            branch_id: branchId,
            branch,
            orders: enrichedOrders,
          }),
        );
      } catch (error: any) {
        request.log.warn(
          error,
          "POS WebSocket authentication failed",
        );

        socket.send(
          JSON.stringify({
            type: "connection.error",
            message:
              error?.message ??
              "Unable to authenticate POS WebSocket.",
          }),
        );
        socket.close();
      }
    },
  );

  /* ==========================================================================
   * GET /pos
   *
   * Basic POS bootstrap.
   * ======================================================================== */

  app.get(
    "/pos",
    async (
      request,
      reply,
    ) => {
      try {
        const { user } =
          await getAuthenticatedUser(
            request,
          );

        const {
          restaurant,
        } =
          await getUserRestaurant(
            user.id,
          );

        const supabase =
          getSupabase();

        const query =
          request.query as {
            branch_id?: string;
          };

        let branchId =
          query.branch_id ??
          null;

        if (!branchId) {
          const {
            data: branch,
            error,
          } =
            await supabase
              .from("branches")
              .select(`
                id,
                restaurant_id,
                name,
                code,
                is_active
              `)
              .eq(
                "restaurant_id",
                restaurant.id,
              )
              .eq(
                "is_active",
                true,
              )
              .order(
                "created_at",
                {
                  ascending: true,
                },
              )
              .limit(1)
              .maybeSingle();

          if (error) {
            return errorResponse(
              reply,
              500,
              error.message,
              error,
            );
          }

          branchId =
            branch?.id ??
            null;
        }

        if (!branchId) {
          return errorResponse(
            reply,
            404,
            "No active branch is available.",
          );
        }

        const [
          branchResult,
          tablesResult,
          categoriesResult,
          menuResult,
        ] =
          await Promise.all([
            supabase
              .from("branches")
              .select(`
                id,
                restaurant_id,
                name,
                code,
                is_active
              `)
              .eq(
                "id",
                branchId,
              )
              .eq(
                "restaurant_id",
                restaurant.id,
              )
              .maybeSingle(),

            supabase
              .from(
                "restaurant_tables",
              )
              .select(
                TABLE_SELECT,
              )
              .eq(
                "branch_id",
                branchId,
              )
              .order(
                "table_number",
                {
                  ascending: true,
                },
              ),

            supabase
              .from(
                "menu_categories",
              )
              .select(`
                id,
                restaurant_id,
                name,
                description,
                sort_order,
                is_active,
                created_at,
                updated_at
              `)
              .eq(
                "restaurant_id",
                restaurant.id,
              )
              .eq(
                "is_active",
                true,
              )
              .order(
                "sort_order",
                {
                  ascending: true,
                },
              ),

            supabase
              .from("menu_items")
              .select(`
                id,
                restaurant_id,
                category_id,
                name,
                description,
                price,
                tax_rate,
                item_type,
                image_url,
                is_available,
                is_popular,
                sort_order,
                created_at,
                updated_at
              `)
              .eq(
                "restaurant_id",
                restaurant.id,
              )
              .eq(
                "is_available",
                true,
              )
              .order(
                "sort_order",
                {
                  ascending: true,
                },
              ),
          ]);

        if (
          branchResult.error
        ) {
          return errorResponse(
            reply,
            500,
            branchResult.error.message,
            branchResult.error,
          );
        }

        if (!branchResult.data) {
          return errorResponse(
            reply,
            400,
            "Invalid or inactive branch for this restaurant.",
          );
        }

        if (
          tablesResult.error
        ) {
          return errorResponse(
            reply,
            500,
            tablesResult.error.message,
            tablesResult.error,
          );
        }

        if (
          categoriesResult.error
        ) {
          return errorResponse(
            reply,
            500,
            categoriesResult.error.message,
            categoriesResult.error,
          );
        }

        if (
          menuResult.error
        ) {
          return errorResponse(
            reply,
            500,
            menuResult.error.message,
            menuResult.error,
          );
        }

        return reply.send({
          success: true,

          restaurant,

          branch:
            branchResult.data,

          tables:
            tablesResult.data ??
            [],

          menu: {
            categories:
              categoriesResult.data ??
              [],

            items:
              menuResult.data ??
              [],
          },
        });
      } catch (error: any) {
        request.log.error(
          error,
          "GET /pos error",
        );

        return errorResponse(
          reply,
          500,
          error?.message ??
          "Unable to load POS.",
          error,
        );
      }
    },
  );

  /* ==========================================================================
   * GET /pos/tables/:tableId/session
   *
   * Return the currently open session and every order in it.
   * ======================================================================== */

  app.get(
    "/pos/tables/:tableId/session",
    async (
      request,
      reply,
    ) => {
      try {
        const { user } =
          await getAuthenticatedUser(
            request,
          );

        const {
          restaurant,
        } =
          await getUserRestaurant(
            user.id,
          );

        const supabase =
          getSupabase();

        const {
          tableId,
        } =
          request.params as TableParams;

        const query =
          request.query as {
            branch_id?: string;
          };

        if (!query.branch_id) {
          return errorResponse(
            reply,
            400,
            "Branch is required.",
          );
        }

        await getTable(
          supabase,
          tableId,
          query.branch_id,
          restaurant.id,
        );

        const session =
          await getOpenTableSession(
            supabase,
            tableId,
            restaurant.id,
            query.branch_id,
          );

        if (!session) {
          return reply.send({
            success: true,
            session: null,
            orders: [],
          });
        }

        const {
          data: orders,
          error,
        } =
          await supabase
            .from("orders")
            .select(
              ORDER_WITH_ITEMS_SELECT,
            )
            .eq(
              "session_id",
              session.id,
            )
            .eq(
              "restaurant_id",
              restaurant.id,
            )
            .order(
              "created_at",
              {
                ascending: true,
              },
            );

        if (error) {
          return errorResponse(
            reply,
            500,
            error.message,
            error,
          );
        }

        return reply.send({
          success: true,
          session,
          orders:
            orders ?? [],
        });
      } catch (error: any) {
        request.log.error(
          error,
          "GET table session error",
        );

        return errorResponse(
          reply,
          500,
          error?.message ??
          "Unable to load table session.",
          error,
        );
      }
    },
  );

  /* ==========================================================================
   * POST /pos/tables/:tableId/session
   *
   * Open or return existing table session.
   *
   * IMPORTANT:
   * This DOES NOT create an order.
   * Orders are created separately.
   * ======================================================================== */

  app.post(
    "/pos/tables/:tableId/session",
    async (
      request,
      reply,
    ) => {
      try {
        const { user } =
          await getAuthenticatedUser(
            request,
          );

        const {
          restaurant,
        } =
          await getUserRestaurant(
            user.id,
          );

        const supabase =
          getSupabase();

        const {
          tableId,
        } =
          request.params as TableParams;

        const body =
          (request.body ??
            {}) as {
              branch_id?: string;
              customer_id?: string | null;
              customer_name?: string | null;
              customer_phone?: string | null;
            };

        if (!body.branch_id) {
          return errorResponse(
            reply,
            400,
            "Branch is required.",
          );
        }

        const table =
          await getTable(
            supabase,
            tableId,
            body.branch_id,
            restaurant.id,
          );

        if (
          table.status ===
          "out_of_service"
        ) {
          return errorResponse(
            reply,
            409,
            "This table is out of service.",
          );
        }

        if (
          table.status ===
          "reserved"
        ) {
          return errorResponse(
            reply,
            409,
            "This table is reserved.",
          );
        }

        const session =
          await createTableSession(
            supabase,
            {
              restaurantId:
                restaurant.id,

              branchId:
                body.branch_id,

              tableId,

              customerId:
                body.customer_id ??
                null,

              customerName:
                body.customer_name ??
                null,

              customerPhone:
                body.customer_phone ??
                null,

              userId:
                user.id,
            },
          );

        const {
          data: updatedTable,
          error:
          tableError,
        } =
          await supabase
            .from(
              "restaurant_tables",
            )
            .update({
              status:
                "occupied",
            })
            .eq(
              "id",
              tableId,
            )
            .eq(
              "branch_id",
              body.branch_id,
            )
            .select(
              TABLE_SELECT,
            )
            .single();

        if (tableError) {
          return errorResponse(
            reply,
            500,
            tableError.message,
            tableError,
          );
        }

        return reply
          .code(200)
          .send({
            success: true,

            message:
              "Table session is active.",

            session,

            table:
              updatedTable,
          });
      } catch (error: any) {
        request.log.error(
          error,
          "Open table session error",
        );

        return errorResponse(
          reply,
          500,
          error?.message ??
          "Unable to open table session.",
          error,
        );
      }
    },
  );

  /* ==========================================================================
   * POST /pos/orders
   *
   * CREATE A NEW ORDER/TICKET.
   *
   * Every submission creates a NEW order.
   *
   * Example:
   *
   * session A
   *   order #1 coffee
   *   order #2 water
   *   order #3 dessert
   *
   * All three have the SAME session_id.
   *
   * order_number is identity-generated.
   * ======================================================================== */

  app.post(
    "/pos/orders",
    async (
      request,
      reply,
    ) => {
      let createdOrderId:
        | string
        | null = null;

      try {
        const { user } =
          await getAuthenticatedUser(
            request,
          );

        const {
          restaurant,
        } =
          await getUserRestaurant(
            user.id,
          );

        const supabase =
          getSupabase();

        const body =
          (request.body ??
            {}) as CreateOrderBody;

        /* ------------------------------------------------------------------ */
        /* Validation                                                         */
        /* ------------------------------------------------------------------ */

        if (
          !Array.isArray(
            body.items,
          ) ||
          body.items.length === 0
        ) {
          return errorResponse(
            reply,
            400,
            "At least one order item is required.",
          );
        }

        if (!body.branch_id) {
          return errorResponse(
            reply,
            400,
            "Branch is required.",
          );
        }

        const orderType =
          body.order_type;

        if (!isOrderType(orderType)) {
          return errorResponse(
            reply,
            400,
            "Invalid order type.",
          );
        }

        /* ------------------------------------------------------------------ */
        /* Validate branch                                                    */
        /* ------------------------------------------------------------------ */

        const {
          data: branch,
          error:
          branchError,
        } =
          await supabase
            .from("branches")
            .select(`
              id,
              restaurant_id,
              is_active
            `)
            .eq(
              "id",
              body.branch_id,
            )
            .eq(
              "restaurant_id",
              restaurant.id,
            )
            .eq(
              "is_active",
              true,
            )
            .maybeSingle();

        if (branchError) {
          return errorResponse(
            reply,
            500,
            branchError.message,
            branchError,
          );
        }

        if (!branch) {
          return errorResponse(
            reply,
            400,
            "Invalid or inactive branch.",
          );
        }

        /* ------------------------------------------------------------------ */
        /* Validate menu items                                                */
        /* ------------------------------------------------------------------ */

        const menuIds = [
          ...new Set(
            body.items.map(
              (item) =>
                item.menu_item_id,
            ),
          ),
        ];

        const {
          data: menuItems,
          error:
          menuError,
        } =
          await supabase
            .from("menu_items")
            .select(`
              id,
              restaurant_id,
              name,
              price,
              tax_rate,
              is_available
            `)
            .in(
              "id",
              menuIds,
            )
            .eq(
              "restaurant_id",
              restaurant.id,
            );

        if (menuError) {
          return errorResponse(
            reply,
            500,
            menuError.message,
            menuError,
          );
        }

        if (
          !menuItems ||
          menuItems.length !==
          menuIds.length
        ) {
          return errorResponse(
            reply,
            400,
            "One or more menu items are invalid.",
          );
        }

        const menuMap =
          new Map(
            menuItems.map(
              (item) => [
                item.id,
                item,
              ],
            ),
          );

        /* ------------------------------------------------------------------ */
        /* Build order items and totals                                       */
        /* ------------------------------------------------------------------ */

        const orderItems: Array<{
          menu_item_id: string;
          item_name: string;
          quantity: number;
          unit_price: number;
          tax_rate: number;
          tax_amount: number;
          discount: number;
          total: number;
          notes: string | null;
        }> = [];

        let subtotal = 0;
        let tax = 0;

        for (const item of body.items) {
          const menuItem =
            menuMap.get(
              item.menu_item_id,
            );

          if (!menuItem) {
            return errorResponse(
              reply,
              400,
              `Menu item ${item.menu_item_id} was not found.`,
            );
          }

          if (
            !menuItem.is_available
          ) {
            return errorResponse(
              reply,
              409,
              `${menuItem.name} is currently unavailable.`,
            );
          }

          const quantity =
            Number(
              item.quantity,
            );

          if (
            !Number.isFinite(
              quantity,
            ) ||
            quantity <= 0
          ) {
            return errorResponse(
              reply,
              400,
              `Invalid quantity for ${menuItem.name}.`,
            );
          }

          const unitPrice =
            Number(
              item.unit_price ??
              menuItem.price,
            );

          const taxRate =
            Number(
              item.tax_rate ??
              menuItem.tax_rate ??
              0,
            );

          if (
            !Number.isFinite(
              unitPrice,
            ) ||
            unitPrice < 0
          ) {
            return errorResponse(
              reply,
              400,
              `Invalid price for ${menuItem.name}.`,
            );
          }

          const lineSubtotal =
            roundMoney(
              unitPrice *
              quantity,
            );

          const lineTax =
            roundMoney(
              lineSubtotal *
              (taxRate / 100),
            );

          subtotal +=
            lineSubtotal;

          tax += lineTax;

          orderItems.push({
            menu_item_id:
              menuItem.id,

            item_name:
              menuItem.name,

            quantity,

            unit_price:
              unitPrice,

            tax_rate:
              taxRate,

            tax_amount:
              lineTax,

            discount: 0,

            total:
              roundMoney(
                lineSubtotal +
                lineTax,
              ),

            notes:
              item.notes ??
              null,
          });
        }

        subtotal =
          roundMoney(
            subtotal,
          );

        tax =
          roundMoney(
            tax,
          );

        const discount =
          roundMoney(
            Number(
              body.discount ?? 0,
            ),
          );

        if (
          !Number.isFinite(
            discount,
          ) ||
          discount < 0
        ) {
          return errorResponse(
            reply,
            400,
            "Invalid discount.",
          );
        }

        const total =
          roundMoney(
            Math.max(
              0,
              subtotal -
              discount +
              tax,
            ),
          );

        /* ------------------------------------------------------------------ */
        /* TABLE SESSION                                                       */
        /* ------------------------------------------------------------------ */

        let session:
          | any
          | null = null;

        let table:
          | any
          | null = null;

        if (
          orderType ===
          "dine_in"
        ) {
          if (
            !body.table_id
          ) {
            return errorResponse(
              reply,
              400,
              "Table is required for dine-in orders.",
            );
          }

          table =
            await getTable(
              supabase,
              body.table_id,
              body.branch_id,
              restaurant.id,
            );

          if (
            table.status ===
            "out_of_service"
          ) {
            return errorResponse(
              reply,
              409,
              "This table is out of service.",
            );
          }

          if (
            table.status ===
            "reserved"
          ) {
            return errorResponse(
              reply,
              409,
              "This table is reserved.",
            );
          }

          /*
           * KEY BEHAVIOUR:
           *
           * If the table is already occupied,
           * DO NOT reject the order.
           *
           * Load its existing open session.
           */
          session =
            await getOpenTableSession(
              supabase,
              body.table_id,
              restaurant.id,
              body.branch_id,
            );

          /*
           * If no session exists, create one.
           */
          if (!session) {
            session =
              await createTableSession(
                supabase,
                {
                  restaurantId:
                    restaurant.id,

                  branchId:
                    body.branch_id,

                  tableId:
                    body.table_id,

                  customerId:
                    body.customer_id ??
                    null,

                  customerName:
                    body.customer_name ??
                    null,

                  customerPhone:
                    body.customer_phone ??
                    null,

                  userId:
                    user.id,
                },
              );
          } else {
            /*
             * Keep customer details updated
             * when the waiter supplies them later.
             */
            const updates: Record<
              string,
              unknown
            > = {};

            if (
              body.customer_id !==
              undefined
            ) {
              updates.customer_id =
                body.customer_id;
            }

            if (
              body.customer_name !==
              undefined
            ) {
              updates.customer_name =
                body.customer_name;
            }

            if (
              body.customer_phone !==
              undefined
            ) {
              updates.customer_phone =
                body.customer_phone;
            }

            if (
              Object.keys(
                updates,
              ).length > 0
            ) {
              const {
                data:
                updatedSession,
                error:
                sessionUpdateError,
              } =
                await supabase
                  .from(
                    "table_sessions",
                  )
                  .update(
                    updates,
                  )
                  .eq(
                    "id",
                    session.id,
                  )
                  .select(
                    SESSION_SELECT,
                  )
                  .single();

              if (
                sessionUpdateError
              ) {
                return errorResponse(
                  reply,
                  500,
                  sessionUpdateError.message,
                  sessionUpdateError,
                );
              }

              session =
                updatedSession;
            }
          }
        }

        /* ------------------------------------------------------------------ */
        /* CREATE NEW ORDER                                                   */
        /* ------------------------------------------------------------------ */

        const {
          data: order,
          error:
          orderError,
        } =
          await supabase
            .from("orders")
            .insert({
              restaurant_id:
                restaurant.id,

              branch_id:
                body.branch_id,

              table_id:
                orderType === "dine_in"
                  ? body.table_id ?? null
                  : null,

              session_id:
                session?.id ??
                null,

              customer_id:
                body.customer_id ??
                session?.customer_id ??
                null,

              /*
               * IMPORTANT:
               *
               * order_number is NOT supplied.
               *
               * PostgreSQL identity generates it.
               */

              order_type:
                orderType,

              status:
                "confirmed",

              subtotal,

              discount,

              tax,

              delivery_charge:
                0,

              total,

              notes:
                body.notes ??
                null,

              created_by:
                user.id,
            })
            .select(
              ORDER_SELECT,
            )
            .single();

        if (
          orderError ||
          !order
        ) {
          request.log.error(
            orderError,
            "Create order error",
          );

          return errorResponse(
            reply,
            500,
            orderError?.message ??
            "Failed to create order.",
            orderError,
          );
        }

        createdOrderId =
          order.id;

        /* ------------------------------------------------------------------ */
        /* CREATE ORDER ITEMS                                                  */
        /* ------------------------------------------------------------------ */

        const rows =
          orderItems.map(
            (item) => ({
              ...item,
              order_id:
                order.id,
            }),
          );

        const {
          error:
          itemsError,
        } =
          await supabase
            .from(
              "order_items",
            )
            .insert(rows);

        if (itemsError) {
          request.log.error(
            itemsError,
            "Create order items error",
          );

          await supabase
            .from("orders")
            .delete()
            .eq(
              "id",
              order.id,
            );

          return errorResponse(
            reply,
            500,
            "Failed to create order items.",
            itemsError,
          );
        }

        /* ------------------------------------------------------------------ */
        /* OCCUPY TABLE                                                       */
        /* ------------------------------------------------------------------ */

        let updatedTable =
          table;

        if (table) {
          const {
            data,
            error:
            tableError,
          } =
            await supabase
              .from(
                "restaurant_tables",
              )
              .update({
                status:
                  "occupied",
              })
              .eq(
                "id",
                table.id,
              )
              .eq(
                "branch_id",
                body.branch_id,
              )
              .select(
                TABLE_SELECT,
              )
              .single();

          if (tableError) {
            request.log.error(
              tableError,
              "Failed to occupy table",
            );

            await supabase
              .from(
                "order_items",
              )
              .delete()
              .eq(
                "order_id",
                order.id,
              );

            await supabase
              .from("orders")
              .delete()
              .eq(
                "id",
                order.id,
              );

            return errorResponse(
              reply,
              500,
              "Failed to occupy table.",
              tableError,
            );
          }

          updatedTable =
            data;
        }

        /* ------------------------------------------------------------------ */
        /* RELOAD ORDER WITH ITEMS                                             */
        /* ------------------------------------------------------------------ */

        const {
          data:
          completeOrder,
          error:
          reloadError,
        } =
          await supabase
            .from("orders")
            .select(
              ORDER_WITH_ITEMS_SELECT,
            )
            .eq(
              "id",
              order.id,
            )
            .single();

        if (
          reloadError ||
          !completeOrder
        ) {
          return errorResponse(
            reply,
            500,
            reloadError?.message ??
            "Unable to reload created order.",
            reloadError,
          );
        }

        /*
         * REALTIME KITCHEN EVENT
         *
         * POS creates new orders directly with status = "confirmed".
         * The Kitchen screen must receive this order immediately over
         * WebSocket instead of waiting for a refresh/polling request.
         *
         * Broadcast only after the order + order_items + table update
         * have all succeeded and the complete order has been reloaded.
         */
        broadcastKitchenOrderEvent(body.branch_id, {
          type: "order.confirmed",
          branch_id: body.branch_id,
          order: completeOrder,
        });

        broadcastPosOrderEvent(
          body.branch_id,
          {
            type: "order.created",
            branch_id: body.branch_id,
            order: completeOrder,
          },
        );

        /* -------------------------------------------------------------------------- */
        /* KOT PRINT                                                                  */
        /* -------------------------------------------------------------------------- */

        try {
          /*
           * KOT printing is fully branch-aware.
           *
           * POS does not know or hardcode a physical printer name.
           * The Print Socket resolves the connected Print Agent and its
           * configured/default printer for this branch.
           */
          const printTarget =
            findAgentAndPrinter(
              body.branch_id,
            );

          if (!printTarget) {
            request.log.warn(
              {
                branchId:
                  body.branch_id,
                orderId:
                  completeOrder.id,
              },
              "No Print Agent/printer configured for this branch.",
            );
          } else {
            const {
              agent: printAgent,
              printerName,
            } = printTarget;
            const kotContent =
              buildKotContent(
                completeOrder,
                updatedTable,
              );

            sendPrintJob(
              printAgent.id,
              {
                printerName,

                paper:
                  "RECEIPT_80MM",

                widthMm: 80,

                heightMm: 200,

                copies: 1,

                content:
                  kotContent,
              },
            );

            request.log.info(
              {
                agentId:
                  printAgent.id,

                printerName,

                orderNumber:
                  completeOrder.order_number,
              },
              "KOT print job sent.",
            );
          }
        } catch (printError) {
          /*
           * IMPORTANT:
           *
           * Printing failure must NOT fail
           * the already-created POS order.
           */
          request.log.error(
            printError,
            "KOT printing failed.",
          );
        }
        return reply
          .code(201)
          .send({
            success: true,

            message:
              `Order #${completeOrder.order_number} created successfully.`,

            order:
              completeOrder,

            session,

            table:
              updatedTable,
          });
      } catch (error: any) {
        request.log.error(
          error,
          "POST /pos/orders error",
        );

        return errorResponse(
          reply,
          500,
          error?.message ??
          "Unable to create order.",
          error,
        );
      }
    },
  );

  /* ==========================================================================
   * POST /pos/orders/:orderId/send-to-kitchen
   *
   * pending -> confirmed
   * ======================================================================== */

  app.post(
    "/pos/orders/:orderId/send-to-kitchen",
    async (
      request,
      reply,
    ) => {
      try {
        const { user } =
          await getAuthenticatedUser(
            request,
          );

        const {
          restaurant,
        } =
          await getUserRestaurant(
            user.id,
          );

        const supabase =
          getSupabase();

        const {
          orderId,
        } =
          request.params as OrderParams;

        const {
          data: order,
          error,
        } =
          await supabase
            .from("orders")
            .select(
              ORDER_WITH_ITEMS_SELECT,
            )
            .eq(
              "id",
              orderId,
            )
            .eq(
              "restaurant_id",
              restaurant.id,
            )
            .maybeSingle();

        if (error) {
          return errorResponse(
            reply,
            500,
            error.message,
            error,
          );
        }

        if (!order) {
          return errorResponse(
            reply,
            404,
            "Order not found.",
          );
        }

        if (
          order.status !==
          "pending"
        ) {
          return errorResponse(
            reply,
            409,
            `Order cannot be sent to kitchen from ${order.status}.`,
          );
        }

        const {
          data:
          updatedOrder,
          error:
          updateError,
        } =
          await supabase
            .from("orders")
            .update({
              status:
                "confirmed",

              updated_at:
                new Date().toISOString(),
            })
            .eq(
              "id",
              order.id,
            )
            .eq(
              "status",
              "pending",
            )
            .select(
              ORDER_WITH_ITEMS_SELECT,
            )
            .single();

        if (
          updateError ||
          !updatedOrder
        ) {
          return errorResponse(
            reply,
            409,
            updateError?.message ??
            "Order could not be sent to kitchen.",
            updateError,
          );
        }

        /*
         * REALTIME KITCHEN EVENT
         *
         * Keep this path realtime as well for any legacy/client flow
         * that creates a pending order and later sends it to kitchen.
         */
        broadcastKitchenOrderEvent(updatedOrder.branch_id, {
          type: "order.confirmed",
          branch_id: updatedOrder.branch_id,
          order: updatedOrder,
        });

        broadcastPosOrderEvent(
          updatedOrder.branch_id,
          {
            type: "order.confirmed",
            branch_id:
              updatedOrder.branch_id,
            order:
              updatedOrder,
          },
        );

        return reply.send({
          success: true,

          message:
            "Order sent to kitchen.",

          order:
            updatedOrder,
        });
      } catch (error: any) {
        request.log.error(
          error,
          "Send to kitchen error",
        );

        return errorResponse(
          reply,
          500,
          error?.message ??
          "Unable to send order to kitchen.",
          error,
        );
      }
    },
  );

  /* ==========================================================================
   * GET /pos/kitchen/orders
   * ======================================================================== */

  app.get(
    "/pos/kitchen/orders",
    async (
      request,
      reply,
    ) => {
      try {
        const { user } =
          await getAuthenticatedUser(
            request,
          );

        const {
          restaurant,
        } =
          await getUserRestaurant(
            user.id,
          );

        const supabase =
          getSupabase();

        const query =
          request.query as {
            branch_id?: string;
          };

        let builder =
          supabase
            .from("orders")
            .select(
              ORDER_WITH_ITEMS_SELECT,
            )
            .eq(
              "restaurant_id",
              restaurant.id,
            )
            .in(
              "status",
              [
                "confirmed",
                "preparing",
                "ready",
                "served",
              ],
            );

        if (
          query.branch_id
        ) {
          builder =
            builder.eq(
              "branch_id",
              query.branch_id,
            );
        }

        const {
          data: orders,
          error,
        } =
          await builder.order(
            "created_at",
            {
              ascending: true,
            },
          );

        if (error) {
          return errorResponse(
            reply,
            500,
            error.message,
            error,
          );
        }

        const enrichedOrders =
          await addPaymentStatusToOrders(
            supabase,
            orders ?? [],
          );

        return reply.send({
          success: true,
          orders: enrichedOrders,
        });
      } catch (error: any) {
        request.log.error(
          error,
          "Kitchen orders error",
        );

        return errorResponse(
          reply,
          500,
          error?.message ??
          "Unable to load kitchen orders.",
          error,
        );
      }
    },
  );

  /* ==========================================================================
   * PATCH /pos/orders/:orderId/kitchen-status
   *
   * confirmed -> preparing
   * preparing -> ready
   * ======================================================================== */

  app.patch(
    "/pos/orders/:orderId/kitchen-status",
    async (
      request,
      reply,
    ) => {
      try {
        const { user } =
          await getAuthenticatedUser(
            request,
          );

        const {
          restaurant,
        } =
          await getUserRestaurant(
            user.id,
          );

        const supabase =
          getSupabase();

        const {
          orderId,
        } =
          request.params as OrderParams;

        const body =
          (request.body ??
            {}) as {
              status?: "preparing" | "ready";
            };

        const nextStatus =
          body.status;

        if (
          nextStatus !==
          "preparing" &&
          nextStatus !==
          "ready"
        ) {
          return errorResponse(
            reply,
            400,
            "Status must be preparing or ready.",
          );
        }

        const {
          data: order,
          error,
        } =
          await supabase
            .from("orders")
            .select(
              ORDER_SELECT,
            )
            .eq(
              "id",
              orderId,
            )
            .eq(
              "restaurant_id",
              restaurant.id,
            )
            .maybeSingle();

        if (error) {
          return errorResponse(
            reply,
            500,
            error.message,
            error,
          );
        }

        if (!order) {
          return errorResponse(
            reply,
            404,
            "Order not found.",
          );
        }

        const valid =
          (
            order.status ===
            "confirmed" &&
            nextStatus ===
            "preparing"
          ) ||
          (
            order.status ===
            "preparing" &&
            nextStatus ===
            "ready"
          );

        if (!valid) {
          return errorResponse(
            reply,
            409,
            `Invalid kitchen transition: ${order.status} → ${nextStatus}.`,
          );
        }

        const {
          data:
          updatedOrder,
          error:
          updateError,
        } =
          await supabase
            .from("orders")
            .update({
              status:
                nextStatus,

              updated_at:
                new Date().toISOString(),
            })
            .eq(
              "id",
              order.id,
            )
            .eq(
              "status",
              order.status,
            )
            .select(
              ORDER_WITH_ITEMS_SELECT,
            )
            .single();

        if (
          updateError ||
          !updatedOrder
        ) {
          return errorResponse(
            reply,
            409,
            updateError?.message ??
            "Kitchen status could not be updated.",
            updateError,
          );
        }

        broadcastKitchenOrderEvent(
          updatedOrder.branch_id,
          {
            type:
              nextStatus === "preparing"
                ? "order.preparing"
                : "order.ready",
            branch_id:
              updatedOrder.branch_id,
            order:
              updatedOrder,
          },
        );

        broadcastPosOrderEvent(
          updatedOrder.branch_id,
          {
            type:
              nextStatus === "preparing"
                ? "order.preparing"
                : "order.ready",
            branch_id:
              updatedOrder.branch_id,
            order:
              updatedOrder,
          },
        );

        return reply.send({
          success: true,

          message:
            nextStatus ===
              "preparing"
              ? "Order is now being prepared."
              : "Order is ready for pickup.",

          order:
            updatedOrder,
        });
      } catch (error: any) {
        request.log.error(
          error,
          "Kitchen status error",
        );

        return errorResponse(
          reply,
          500,
          error?.message ??
          "Unable to update kitchen status.",
          error,
        );
      }
    },
  );

  /* ==========================================================================
   * POST /pos/orders/:orderId/serve
   *
   * ready -> served
   * ======================================================================== */

  app.post(
    "/pos/orders/:orderId/serve",
    async (
      request,
      reply,
    ) => {
      try {
        const { user } =
          await getAuthenticatedUser(
            request,
          );

        const {
          restaurant,
        } =
          await getUserRestaurant(
            user.id,
          );

        const supabase =
          getSupabase();

        const {
          orderId,
        } =
          request.params as OrderParams;

        const {
          data: order,
          error,
        } =
          await supabase
            .from("orders")
            .select(
              ORDER_SELECT,
            )
            .eq(
              "id",
              orderId,
            )
            .eq(
              "restaurant_id",
              restaurant.id,
            )
            .maybeSingle();

        if (error) {
          return errorResponse(
            reply,
            500,
            error.message,
            error,
          );
        }

        if (!order) {
          return errorResponse(
            reply,
            404,
            "Order not found.",
          );
        }

        if (
          order.status !==
          "ready"
        ) {
          return errorResponse(
            reply,
            409,
            `Only ready orders can be served. Current status: ${order.status}.`,
          );
        }

        const {
          data:
          servedOrder,
          error:
          updateError,
        } =
          await supabase
            .from("orders")
            .update({
              status:
                "served",

              updated_at:
                new Date().toISOString(),
            })
            .eq(
              "id",
              order.id,
            )
            .eq(
              "status",
              "ready",
            )
            .select(
              ORDER_WITH_ITEMS_SELECT,
            )
            .single();

        if (
          updateError ||
          !servedOrder
        ) {
          return errorResponse(
            reply,
            409,
            updateError?.message ??
            "Order could not be marked as served.",
            updateError,
          );
        }

        broadcastKitchenOrderEvent(
          servedOrder.branch_id,
          {
            type: "order.served",
            branch_id:
              servedOrder.branch_id,
            order:
              servedOrder,
          },
        );

        broadcastPosOrderEvent(
          servedOrder.branch_id,
          {
            type: "order.served",
            branch_id:
              servedOrder.branch_id,
            order:
              servedOrder,
          },
        );

        return reply.send({
          success: true,

          message:
            "Order served successfully.",

          order:
            servedOrder,
        });
      } catch (error: any) {
        request.log.error(
          error,
          "Serve order error",
        );

        return errorResponse(
          reply,
          500,
          error?.message ??
          "Unable to serve order.",
          error,
        );
      }
    },
  );

  /* ==========================================================================
   * GET /pos/sessions/:sessionId/bill
   *
   * ONE BILL FOR THE ENTIRE TABLE SESSION.
   *
   * All POS orders must be confirmed, served, or completed.
   * ======================================================================== */

  app.get(
    "/pos/sessions/:sessionId/bill",
    async (
      request,
      reply,
    ) => {
      try {
        const { user } =
          await getAuthenticatedUser(
            request,
          );

        const {
          restaurant,
        } =
          await getUserRestaurant(
            user.id,
          );

        const supabase =
          getSupabase();

        const {
          sessionId,
        } =
          request.params as SessionParams;

        const query =
          request.query as {
            branch_id?: string;
          };

        if (!query.branch_id) {
          return errorResponse(
            reply,
            400,
            "Branch is required.",
          );
        }

        const {
          data: session,
          error:
          sessionError,
        } =
          await supabase
            .from(
              "table_sessions",
            )
            .select(
              SESSION_SELECT,
            )
            .eq(
              "id",
              sessionId,
            )
            .eq(
              "restaurant_id",
              restaurant.id,
            )
            .eq(
              "branch_id",
              query.branch_id,
            )
            .maybeSingle();

        if (sessionError) {
          return errorResponse(
            reply,
            500,
            sessionError.message,
            sessionError,
          );
        }

        if (!session) {
          return errorResponse(
            reply,
            404,
            "Table session not found.",
          );
        }

        const {
          data: orders,
          error:
          ordersError,
        } =
          await supabase
            .from("orders")
            .select(
              ORDER_WITH_ITEMS_SELECT,
            )
            .eq(
              "session_id",
              session.id,
            )
            .eq(
              "restaurant_id",
              restaurant.id,
            )
            .neq(
              "status",
              "cancelled",
            )
            .order(
              "created_at",
              {
                ascending: true,
              },
            );

        if (ordersError) {
          return errorResponse(
            reply,
            500,
            ordersError.message,
            ordersError,
          );
        }

        if (
          !orders ||
          orders.length === 0
        ) {
          return errorResponse(
            reply,
            409,
            "There are no orders in this table session.",
          );
        }

        /* ------------------------------------------------------------------ */
        /* BILL CAN ONLY OPEN AFTER ALL ORDERS ARE SERVED                     */
        /* ------------------------------------------------------------------ */

        const unfinishedOrders =
          orders.filter(
            (order) =>
              ![
                "confirmed",
                "served",
                "completed",
              ].includes(order.status),
          );

        if (
          unfinishedOrders.length >
          0
        ) {
          return errorResponse(
            reply,
            409,
            "Bill is not ready yet. Orders must be confirmed before payment.",
            {
              unfinishedOrders:
                unfinishedOrders.map(
                  (order) => ({
                    id:
                      order.id,

                    order_number:
                      order.order_number,

                    status:
                      order.status,
                  }),
                ),
            },
          );
        }

        /* ------------------------------------------------------------------ */
        /* COMBINE EVERYTHING INTO ONE BILL                                   */
        /* ------------------------------------------------------------------ */

        const subtotal =
          roundMoney(
            orders.reduce(
              (
                sum,
                order,
              ) =>
                sum +
                Number(
                  order.subtotal,
                ),
              0,
            ),
          );

        const discount =
          roundMoney(
            orders.reduce(
              (
                sum,
                order,
              ) =>
                sum +
                Number(
                  order.discount,
                ),
              0,
            ),
          );

        const tax =
          roundMoney(
            orders.reduce(
              (
                sum,
                order,
              ) =>
                sum +
                Number(
                  order.tax,
                ),
              0,
            ),
          );

        const deliveryCharge =
          roundMoney(
            orders.reduce(
              (
                sum,
                order,
              ) =>
                sum +
                Number(
                  order.delivery_charge,
                ),
              0,
            ),
          );

        const total =
          roundMoney(
            orders.reduce(
              (
                sum,
                order,
              ) =>
                sum +
                Number(
                  order.total,
                ),
              0,
            ),
          );

        const items =
          orders.flatMap(
            (order) =>
              (
                order.order_items ??
                []
              ).map(
                (item: any) => ({
                  ...item,
                  order_id:
                    order.id,
                  order_number:
                    order.order_number,
                }),
              ),
          );

        return reply.send({
          success: true,

          bill: {
            session,

            orders,

            items,

            subtotal,

            discount,

            tax,

            delivery_charge:
              deliveryCharge,

            total,
          },
        });
      } catch (error: any) {
        request.log.error(
          error,
          "Get session bill error",
        );

        return errorResponse(
          reply,
          500,
          error?.message ??
          "Unable to load table bill.",
          error,
        );
      }
    },
  );

  /* ==========================================================================
   * GET /pos/tables/:tableId/bill
   *
   * Convenience endpoint.
   * ======================================================================== */

  app.get(
    "/pos/tables/:tableId/bill",
    async (
      request,
      reply,
    ) => {
      try {
        const { user } =
          await getAuthenticatedUser(
            request,
          );

        const {
          restaurant,
        } =
          await getUserRestaurant(
            user.id,
          );

        const supabase =
          getSupabase();

        const {
          tableId,
        } =
          request.params as TableParams;

        const query =
          request.query as {
            branch_id?: string;
          };

        if (!query.branch_id) {
          return errorResponse(
            reply,
            400,
            "Branch is required.",
          );
        }

        await getTable(
          supabase,
          tableId,
          query.branch_id,
          restaurant.id,
        );

        const session =
          await getOpenTableSession(
            supabase,
            tableId,
            restaurant.id,
            query.branch_id,
          );

        if (!session) {
          return errorResponse(
            reply,
            404,
            "No active table session.",
          );
        }

        /*
         * Reuse the same bill logic internally.
         *
         * We query the session here directly.
         */

        const {
          data: orders,
          error,
        } =
          await supabase
            .from("orders")
            .select(
              ORDER_WITH_ITEMS_SELECT,
            )
            .eq(
              "session_id",
              session.id,
            )
            .eq(
              "restaurant_id",
              restaurant.id,
            )
            .neq(
              "status",
              "cancelled",
            )
            .order(
              "created_at",
              {
                ascending: true,
              },
            );

        if (error) {
          return errorResponse(
            reply,
            500,
            error.message,
            error,
          );
        }

        const unfinished =
          (
            orders ?? []
          ).filter(
            (order) =>
              ![
                "confirmed",
                "served",
                "completed",
              ].includes(order.status),
          );

        if (
          unfinished.length >
          0
        ) {
          return errorResponse(
            reply,
            409,
            "Bill is not ready yet. Orders must be confirmed before payment.",
          );
        }

        const subtotal =
          roundMoney(
            (
              orders ?? []
            ).reduce(
              (
                sum,
                order,
              ) =>
                sum +
                Number(
                  order.subtotal,
                ),
              0,
            ),
          );

        const discount =
          roundMoney(
            (
              orders ?? []
            ).reduce(
              (
                sum,
                order,
              ) =>
                sum +
                Number(
                  order.discount,
                ),
              0,
            ),
          );

        const tax =
          roundMoney(
            (
              orders ?? []
            ).reduce(
              (
                sum,
                order,
              ) =>
                sum +
                Number(
                  order.tax,
                ),
              0,
            ),
          );

        const deliveryCharge =
          roundMoney(
            (
              orders ?? []
            ).reduce(
              (
                sum,
                order,
              ) =>
                sum +
                Number(
                  order.delivery_charge,
                ),
              0,
            ),
          );

        const total =
          roundMoney(
            (
              orders ?? []
            ).reduce(
              (
                sum,
                order,
              ) =>
                sum +
                Number(
                  order.total,
                ),
              0,
            ),
          );

        const items =
          (
            orders ?? []
          ).flatMap(
            (order) =>
              (
                order.order_items ??
                []
              ).map(
                (item: any) => ({
                  ...item,
                  order_id:
                    order.id,
                  order_number:
                    order.order_number,
                }),
              ),
          );

        return reply.send({
          success: true,

          bill: {
            session,

            orders:
              orders ?? [],

            items,

            subtotal,

            discount,

            tax,

            delivery_charge:
              deliveryCharge,

            total,
          },
        });
      } catch (error: any) {
        request.log.error(
          error,
          "Get table bill error",
        );

        return errorResponse(
          reply,
          500,
          error?.message ??
          "Unable to load table bill.",
          error,
        );
      }
    },
  );

  /* ==========================================================================
   * POST /pos/sessions/:sessionId/payment
   *
   * ONE PAYMENT FOR THE WHOLE TABLE SESSION.
   *
   * Existing payments table still uses order_id.
   *
   * Therefore we create one payment row against
   * each order in the session.
   *
   * All orders are completed together.
   * ======================================================================== */

  app.post(
    "/pos/sessions/:sessionId/payment",
    async (
      request,
      reply,
    ) => {
      try {
        const { user } =
          await getAuthenticatedUser(
            request,
          );

        const {
          restaurant,
        } =
          await getUserRestaurant(
            user.id,
          );

        const supabase =
          getSupabase();

        const {
          sessionId,
        } =
          request.params as SessionParams;

        const body =
          (request.body ??
            {}) as Partial<PaymentBody>;

        if (!body.branch_id) {
          return errorResponse(
            reply,
            400,
            "Branch is required.",
          );
        }

        if (
          !isPaymentMethod(
            body.method,
          )
        ) {
          return errorResponse(
            reply,
            400,
            "Invalid payment method. Use cash, card, upi or other.",
          );
        }

        const {
          data: session,
          error:
          sessionError,
        } =
          await supabase
            .from(
              "table_sessions",
            )
            .select(
              SESSION_SELECT,
            )
            .eq(
              "id",
              sessionId,
            )
            .eq(
              "restaurant_id",
              restaurant.id,
            )
            .eq(
              "branch_id",
              body.branch_id,
            )
            .maybeSingle();

        if (sessionError) {
          return errorResponse(
            reply,
            500,
            sessionError.message,
            sessionError,
          );
        }

        if (!session) {
          return errorResponse(
            reply,
            404,
            "Table session not found.",
          );
        }

        if (
          session.status !==
          "open"
        ) {
          return errorResponse(
            reply,
            409,
            "This table session is already closed.",
          );
        }

        const {
          data: orders,
          error:
          ordersError,
        } =
          await supabase
            .from("orders")
            .select(
              ORDER_WITH_ITEMS_SELECT,
            )
            .eq(
              "session_id",
              session.id,
            )
            .eq(
              "restaurant_id",
              restaurant.id,
            )
            .neq(
              "status",
              "cancelled",
            )
            .order(
              "created_at",
              {
                ascending: true,
              },
            );

        if (ordersError) {
          return errorResponse(
            reply,
            500,
            ordersError.message,
            ordersError,
          );
        }

        if (
          !orders ||
          orders.length === 0
        ) {
          return errorResponse(
            reply,
            409,
            "There are no orders to pay.",
          );
        }

        /* ------------------------------------------------------------------ */
        /* Every order must be served                                         */
        /* ------------------------------------------------------------------ */

        const unfinished =
          orders.filter(
            (order) =>
              ![
                "confirmed",
                "served",
                "completed",
              ].includes(order.status),
          );

        if (
          unfinished.length >
          0
        ) {
          return errorResponse(
            reply,
            409,
            "Payment is available after all POS orders are confirmed.",
          );
        }

        const sessionTotal =
          roundMoney(
            orders.reduce(
              (
                sum,
                order,
              ) =>
                sum +
                Number(
                  order.total,
                ),
              0,
            ),
          );

        const amount =
          Number(
            body.amount ??
            sessionTotal,
          );

        if (
          !Number.isFinite(
            amount,
          ) ||
          amount <= 0
        ) {
          return errorResponse(
            reply,
            400,
            "Invalid payment amount.",
          );
        }

        if (
          amount <
          sessionTotal
        ) {
          return errorResponse(
            reply,
            400,
            `Payment amount must be at least ${sessionTotal}.`,
          );
        }

        /* ------------------------------------------------------------------ */
        /* CHECK ALREADY PAID                                                 */
        /* ------------------------------------------------------------------ */

        const orderIds =
          orders.map(
            (order) =>
              order.id,
          );

        const {
          data:
          existingPayments,
          error:
          existingPaymentError,
        } =
          await supabase
            .from("payments")
            .select(`
              id,
              order_id,
              amount,
              status
            `)
            .in(
              "order_id",
              orderIds,
            )
            .eq(
              "status",
              "paid",
            );

        if (
          existingPaymentError
        ) {
          return errorResponse(
            reply,
            500,
            existingPaymentError.message,
            existingPaymentError,
          );
        }

        if (
          existingPayments &&
          existingPayments.length >
          0
        ) {
          return errorResponse(
            reply,
            409,
            "This table session has already been paid.",
          );
        }

        /* ------------------------------------------------------------------ */
        /* PAYMENT ALLOCATION                                                  */
        /*                                                                      */
        /* If the cashier pays ₹1000 for a ₹980 bill, the order payments      */
        /* receive only ₹980. The extra ₹20 is returned as change.           */
        /* ------------------------------------------------------------------ */

        const change =
          roundMoney(
            Math.max(
              0,
              amount -
              sessionTotal,
            ),
          );

        const createdPayments: any[] =
          [];

        let remaining =
          sessionTotal;

        /* ------------------------------------------------------------------ */
        /* CREATE PAYMENT ROW PER ORDER                                       */
        /* ------------------------------------------------------------------ */

        for (
          const order of orders
        ) {
          // A completed order can still have an unpaid balance.
          // Allocate session payment based on payment records, not order status.
          const orderTotal =
            roundMoney(
              Number(
                order.total,
              ),
            );

          const paymentAmount =
            roundMoney(
              Math.min(
                orderTotal,
                remaining,
              ),
            );

          if (
            paymentAmount <=
            0
          ) {
            continue;
          }

          const {
            data: payment,
            error:
            paymentError,
          } =
            await supabase
              .from("payments")
              .insert({
                order_id:
                  order.id,

                amount:
                  paymentAmount,

                method:
                  body.method,

                status:
                  "paid",

                transaction_id:
                  body.reference ??
                  null,

                paid_at:
                  new Date().toISOString(),
              })
              .select(`
                id,
                order_id,
                amount,
                method,
                status,
                transaction_id,
                paid_at
              `)
              .single();

          if (
            paymentError ||
            !payment
          ) {
            request.log.error(
              paymentError,
              "Session payment creation failed",
            );

            /*
             * Compensating rollback.
             */
            if (
              createdPayments.length >
              0
            ) {
              await supabase
                .from("payments")
                .delete()
                .in(
                  "id",
                  createdPayments.map(
                    (
                      item,
                    ) =>
                      item.id,
                  ),
                );
            }

            return errorResponse(
              reply,
              500,
              paymentError?.message ??
              "Failed to create session payment.",
              paymentError,
            );
          }

          createdPayments.push(
            payment,
          );

          remaining =
            roundMoney(
              remaining -
              paymentAmount,
            );
        }

        /* ------------------------------------------------------------------ */
        /* COMPLETE ALL ORDERS                                                */
        /* ------------------------------------------------------------------ */

        const completedOrderIds: string[] =
          [];

        for (
          const order of orders
        ) {
          if (
            order.status ===
            "completed"
          ) {
            completedOrderIds.push(
              order.id,
            );

            continue;
          }

          const {
            data:
            completedOrder,
            error:
            completeError,
          } =
            await supabase
              .from("orders")
              .update({
                status:
                  "completed",

                updated_at:
                  new Date().toISOString(),
              })
              .eq(
                "id",
                order.id,
              )
              .eq(
                "restaurant_id",
                restaurant.id,
              )
              .in(
                "status",
                ["confirmed", "served"],
              )
              .select(
                ORDER_SELECT,
              )
              .maybeSingle();

          if (
            completeError ||
            !completedOrder
          ) {
            request.log.error(
              completeError,
              "Failed to complete session order",
            );

            /*
             * We don't want to leave
             * payment records for a session
             * that wasn't fully completed.
             */
            if (
              createdPayments.length >
              0
            ) {
              await supabase
                .from("payments")
                .delete()
                .in(
                  "id",
                  createdPayments.map(
                    (
                      item,
                    ) =>
                      item.id,
                  ),
                );
            }

            return errorResponse(
              reply,
              409,
              completeError?.message ??
              "Failed to complete all session orders.",
              completeError,
            );
          }

          completedOrderIds.push(
            completedOrder.id,
          );
        }

        /* ------------------------------------------------------------------ */
        /* CLOSE TABLE SESSION                                                */
        /* ------------------------------------------------------------------ */

        const {
          data:
          closedSession,
          error:
          sessionCloseError,
        } =
          await supabase
            .from(
              "table_sessions",
            )
            .update({
              status:
                "closed",

              closed_at:
                new Date().toISOString(),
            })
            .eq(
              "id",
              session.id,
            )
            .eq(
              "status",
              "open",
            )
            .select(
              SESSION_SELECT,
            )
            .single();

        if (
          sessionCloseError ||
          !closedSession
        ) {
          request.log.error(
            sessionCloseError,
            "Failed to close table session",
          );

          /*
           * The payment and orders are
           * already completed.
           *
           * We do not reverse a successful
           * financial transaction here.
           */
        }

        /* ------------------------------------------------------------------ */
        /* TABLE -> CLEANING                                                   */
        /* ------------------------------------------------------------------ */

        let updatedTable:
          | any
          | null =
          null;

        const {
          data: table,
          error:
          tableError,
        } =
          await supabase
            .from(
              "restaurant_tables",
            )
            .update({
              status:
                "cleaning",
            })
            .eq(
              "id",
              session.table_id,
            )
            .eq(
              "branch_id",
              session.branch_id,
            )
            .eq(
              "status",
              "occupied",
            )
            .select(
              TABLE_SELECT,
            )
            .maybeSingle();

        if (tableError) {
          request.log.error(
            tableError,
            "Failed to move table to cleaning",
          );
        } else {
          updatedTable =
            table;
        }

        const sessionPaymentTimestamp =
          new Date().toISOString();

        for (const order of orders) {
          if (
            completedOrderIds.includes(
              order.id,
            )
          ) {
            broadcastPosOrderEvent(
              order.branch_id,
              {
                type: "order.completed",
                branch_id:
                  order.branch_id,
                order: {
                  ...order,
                  status:
                    "completed",
                  updated_at:
                    sessionPaymentTimestamp,
                },
              },
            );
          }
        }

        return reply.send({
          success: true,

          message:
            updatedTable
              ? "Payment completed. All orders closed and table moved to cleaning."
              : "Payment completed. All orders closed, but the table could not be moved to cleaning.",

          session:
            closedSession ??
            session,

          orders:
            completedOrderIds,

          payments:
            createdPayments,

          total:
            sessionTotal,

          paid:
            amount,

          change,

          table:
            updatedTable,

          nextTableStatus:
            updatedTable
              ? "cleaning"
              : null,
        });
      } catch (error: any) {
        request.log.error(
          error,
          "Session payment error",
        );

        return errorResponse(
          reply,
          500,
          error?.message ??
          "Unable to complete session payment.",
          error,
        );
      }
    },
  );

  /* ==========================================================================
   * LEGACY ORDER BILL
   *
   * Keep this endpoint so existing frontend code does not immediately break.
   *
   * For a session order, redirect the concept to the session bill.
   * ======================================================================== */

  app.get(
    "/pos/orders/:orderId/bill",
    async (
      request,
      reply,
    ) => {
      try {
        const { user } =
          await getAuthenticatedUser(
            request,
          );

        const {
          restaurant,
        } =
          await getUserRestaurant(
            user.id,
          );

        const supabase =
          getSupabase();

        const {
          orderId,
        } =
          request.params as OrderParams;

        const {
          data: order,
          error,
        } =
          await supabase
            .from("orders")
            .select(
              ORDER_SELECT,
            )
            .eq(
              "id",
              orderId,
            )
            .eq(
              "restaurant_id",
              restaurant.id,
            )
            .maybeSingle();

        if (error) {
          return errorResponse(
            reply,
            500,
            error.message,
            error,
          );
        }

        if (!order) {
          return errorResponse(
            reply,
            404,
            "Order not found.",
          );
        }

        if (
          order.session_id
        ) {
          return reply.send({
            success: true,

            message:
              "This order belongs to a table session. Use the session bill.",

            session_id:
              order.session_id,

            order,
          });
        }

        if (
          ![
            "confirmed",
            "served",
            "completed",
          ].includes(order.status)
        ) {
          return errorResponse(
            reply,
            409,
            "Bill is available after the order has been confirmed.",
          );
        }

        const {
          data:
          orderWithItems,
          error:
          itemsError,
        } =
          await supabase
            .from("orders")
            .select(
              ORDER_WITH_ITEMS_SELECT,
            )
            .eq(
              "id",
              order.id,
            )
            .single();

        if (
          itemsError
        ) {
          return errorResponse(
            reply,
            500,
            itemsError.message,
            itemsError,
          );
        }

        return reply.send({
          success: true,

          bill: {
            order:
              orderWithItems,

            items:
              orderWithItems
                ?.order_items ??
              [],

            subtotal:
              Number(
                order.subtotal,
              ),

            discount:
              Number(
                order.discount,
              ),

            tax:
              Number(
                order.tax,
              ),

            delivery_charge:
              Number(
                order.delivery_charge,
              ),

            total:
              Number(
                order.total,
              ),
          },
        });
      } catch (error: any) {
        request.log.error(
          error,
          "Legacy order bill error",
        );

        return errorResponse(
          reply,
          500,
          error?.message ??
          "Unable to load bill.",
          error,
        );
      }
    },
  );

  /* ==========================================================================
   * LEGACY ORDER PAYMENT
   *
   * If the order belongs to a table session,
   * tell frontend to pay the session bill instead.
   * ======================================================================== */

  app.post(
    "/pos/orders/:orderId/payment",
    async (
      request,
      reply,
    ) => {
      try {
        const { user } =
          await getAuthenticatedUser(
            request,
          );

        const {
          restaurant,
        } =
          await getUserRestaurant(
            user.id,
          );

        const supabase =
          getSupabase();

        const {
          orderId,
        } =
          request.params as OrderParams;

        const body =
          request.body as PaymentBody;

        if (
          !body?.branch_id ||
          body.branch_id.trim() === ""
        ) {
          return errorResponse(
            reply,
            400,
            "branch_id is required.",
          );
        }

        if (
          !isPaymentMethod(body.method)
        ) {
          return errorResponse(
            reply,
            400,
            "Invalid payment method.",
          );
        }

        const {
          data: order,
          error: orderError,
        } =
          await supabase
            .from("orders")
            .select(
              ORDER_SELECT,
            )
            .eq(
              "id",
              orderId,
            )
            .eq(
              "restaurant_id",
              restaurant.id,
            )
            .eq(
              "branch_id",
              body.branch_id,
            )
            .maybeSingle();

        if (orderError) {
          return errorResponse(
            reply,
            500,
            orderError.message,
            orderError,
          );
        }

        if (!order) {
          return errorResponse(
            reply,
            404,
            "Order not found.",
          );
        }

        /*
         * Dine-in orders are paid as one table session.
         * Keep that rule intact.
         */
        if (
          order.session_id
        ) {
          return errorResponse(
            reply,
            409,
            "This order belongs to an active table session. Please pay the complete table session bill.",
            {
              session_id:
                order.session_id,
            },
          );
        }

        if (
          [
            "cancelled",
          ].includes(
            order.status,
          )
        ) {
          return errorResponse(
            reply,
            409,
            "Cancelled orders cannot be paid.",
          );
        }

        // Order progress and payment status are separate. A completed
        // takeaway/delivery order may still have an outstanding balance.
        // The remaining-balance check below prevents duplicate payment.

        const {
          data: paidPayments,
          error: paymentsError,
        } =
          await supabase
            .from("payments")
            .select(
              "id, amount, method, status, paid_at",
            )
            .eq(
              "order_id",
              order.id,
            )
            .eq(
              "status",
              "paid",
            )
            .order(
              "paid_at",
              {
                ascending: false,
              },
            );

        if (paymentsError) {
          return errorResponse(
            reply,
            500,
            paymentsError.message,
            paymentsError,
          );
        }

        const total =
          roundMoney(
            Number(
              order.total ?? 0,
            ),
          );

        const alreadyPaid =
          roundMoney(
            (paidPayments ?? []).reduce(
              (
                sum,
                payment,
              ) =>
                sum +
                Number(
                  payment.amount ?? 0,
                ),
              0,
            ),
          );

        const remaining =
          roundMoney(
            Math.max(
              0,
              total -
                alreadyPaid,
            ),
          );

        if (
          remaining <= 0
        ) {
          return reply.send({
            success: true,
            message:
              "Order is already fully paid.",
            total,
            paid:
              alreadyPaid,
            remaining: 0,
            change: 0,
            payment_status:
              "paid",
          });
        }

        const amount =
          roundMoney(
            Number(
              body.amount ??
                remaining,
            ),
          );

        if (
          !Number.isFinite(
            amount,
          ) ||
          amount <= 0
        ) {
          return errorResponse(
            reply,
            400,
            "Payment amount must be greater than zero.",
          );
        }

        /*
         * For partial payments, only the remaining balance
         * stays open. Overpayment is allowed so cash change
         * can be returned.
         */
        // Record only the amount applied to the bill. Any excess tender is
        // returned as change and must not inflate the paid_amount total.
        const paymentAmount = roundMoney(
          Math.min(amount, remaining),
        );

        const paidAfter =
          roundMoney(
            alreadyPaid +
              paymentAmount,
          );

        const newRemaining =
          roundMoney(
            Math.max(
              0,
              total -
                paidAfter,
            ),
          );

        const change =
          roundMoney(
            Math.max(
              0,
              amount - remaining,
            ),
          );

        const {
          data: payment,
          error: paymentError,
        } =
          await supabase
            .from("payments")
            .insert({
              order_id:
                order.id,
              amount: paymentAmount,
              method:
                body.method,
              status:
                "paid",
              transaction_id:
                body.reference?.trim() ||
                null,
              paid_at:
                new Date().toISOString(),
            })
            .select(
              `
                id,
                order_id,
                amount,
                method,
                status,
                transaction_id,
                paid_at,
                created_at
              `,
            )
            .single();

        if (paymentError) {
          return errorResponse(
            reply,
            500,
            paymentError.message,
            paymentError,
          );
        }

        let updatedOrder =
          order;

        if (
          paidAfter >= total &&
          total > 0
        ) {
          const {
            data,
            error:
              updateError,
          } =
            await supabase
              .from("orders")
              .update({
                status:
                  "completed",
              })
              .eq(
                "id",
                order.id,
              )
              .eq(
                "restaurant_id",
                restaurant.id,
              )
              .select(
                ORDER_SELECT,
              )
              .single();

          if (updateError) {
            request.log.error(
              updateError,
              "Payment created but order completion failed",
            );

            return errorResponse(
              reply,
              500,
              "Payment was recorded, but the order could not be completed.",
              updateError,
            );
          }

          updatedOrder =
            data;
        }

        /*
         * Push payment/status changes to connected POS clients.
         * Kitchen does not need payment events.
         */
        try {
          const [enrichedUpdatedOrder] =
            await addPaymentStatusToOrders(
              supabase,
              [updatedOrder],
            );

          broadcastPosOrderEvent(
            body.branch_id,
            {
              type: "order.updated",
              branch_id:
                body.branch_id,
              order:
                enrichedUpdatedOrder ??
                updatedOrder,
              payment,
            },
          );
        } catch (broadcastError) {
          request.log.warn(
            broadcastError,
            "Payment succeeded but POS realtime update failed",
          );
        }

        return reply.send({
          success: true,
          message:
            paidAfter >= total
              ? "Payment completed successfully."
              : "Partial payment recorded successfully.",
          payment,
          order:
            updatedOrder,
          total,
          paid:
            paidAfter,
          remaining:
            newRemaining,
          change,
          payment_status:
            paidAfter >= total &&
            total > 0
              ? "paid"
              : "partial",
        });
      } catch (error: any) {
        request.log.error(
          error,
          "Individual order payment error",
        );

        return errorResponse(
          reply,
          500,
          error?.message ??
            "Unable to process payment.",
          error,
        );
      }
    },
  );

  /* ==========================================================================
   * POST /pos/orders/:orderId/cancel
   * ======================================================================== */

  app.post(
    "/pos/orders/:orderId/cancel",
    async (
      request,
      reply,
    ) => {
      try {
        const { user } =
          await getAuthenticatedUser(
            request,
          );

        const {
          restaurant,
        } =
          await getUserRestaurant(
            user.id,
          );

        const supabase =
          getSupabase();

        const {
          orderId,
        } =
          request.params as OrderParams;

        const {
          data: order,
          error,
        } =
          await supabase
            .from("orders")
            .select(
              ORDER_SELECT,
            )
            .eq(
              "id",
              orderId,
            )
            .eq(
              "restaurant_id",
              restaurant.id,
            )
            .maybeSingle();

        if (error) {
          return errorResponse(
            reply,
            500,
            error.message,
            error,
          );
        }

        if (!order) {
          return errorResponse(
            reply,
            404,
            "Order not found.",
          );
        }

        if (
          [
            "completed",
            "cancelled",
          ].includes(
            order.status,
          )
        ) {
          return errorResponse(
            reply,
            409,
            `Order is already ${order.status}.`,
          );
        }

        const {
          data:
          cancelledOrder,
          error:
          cancelError,
        } =
          await supabase
            .from("orders")
            .update({
              status:
                "cancelled",

              updated_at:
                new Date().toISOString(),
            })
            .eq(
              "id",
              order.id,
            )
            .eq(
              "status",
              order.status,
            )
            .select(
              ORDER_WITH_ITEMS_SELECT,
            )
            .single();

        if (
          cancelError ||
          !cancelledOrder
        ) {
          return errorResponse(
            reply,
            409,
            cancelError?.message ??
            "Order could not be cancelled.",
            cancelError,
          );
        }

        /*
         * If this was the last order in a session,
         * close the session and clean the table.
         *
         * Otherwise the customer can continue ordering.
         */
        if (
          order.session_id
        ) {
          const {
            data:
            remainingOrders,
            error:
            remainingError,
          } =
            await supabase
              .from("orders")
              .select(
                "id, status",
              )
              .eq(
                "session_id",
                order.session_id,
              )
              .neq(
                "status",
                "cancelled",
              );

          if (
            remainingError
          ) {
            request.log.warn(
              remainingError,
              "Unable to inspect remaining session orders",
            );
          } else if (
            !remainingOrders ||
            remainingOrders.length ===
            0
          ) {
            await supabase
              .from(
                "table_sessions",
              )
              .update({
                status:
                  "closed",

                closed_at:
                  new Date().toISOString(),
              })
              .eq(
                "id",
                order.session_id,
              )
              .eq(
                "status",
                "open",
              );

            await supabase
              .from(
                "restaurant_tables",
              )
              .update({
                status:
                  "cleaning",
              })
              .eq(
                "id",
                order.table_id,
              )
              .eq(
                "branch_id",
                order.branch_id,
              )
              .eq(
                "status",
                "occupied",
              );
          }
        }

        broadcastKitchenOrderEvent(
          cancelledOrder.branch_id,
          {
            type: "order.cancelled",
            branch_id:
              cancelledOrder.branch_id,
            order:
              cancelledOrder,
          },
        );

        broadcastPosOrderEvent(
          cancelledOrder.branch_id,
          {
            type: "order.cancelled",
            branch_id:
              cancelledOrder.branch_id,
            order:
              cancelledOrder,
          },
        );

        return reply.send({
          success: true,

          message:
            "Order cancelled successfully.",

          order:
            cancelledOrder,
        });
      } catch (error: any) {
        request.log.error(
          error,
          "Cancel order error",
        );

        return errorResponse(
          reply,
          500,
          error?.message ??
          "Unable to cancel order.",
          error,
        );
      }
    },
  );

  /* ==========================================================================
   * LEGACY START ORDER
   *
   * Existing tables page can continue calling this.
   *
   * It now opens/returns a TABLE SESSION.
   * It DOES NOT create an order.
   *
   * This prevents:
   *
   * "This table already has an active order."
   * ======================================================================== */

  app.post(
    "/tables/:tableId/start-order",
    async (
      request,
      reply,
    ) => {
      try {
        const { user } =
          await getAuthenticatedUser(
            request,
          );

        const {
          restaurant,
        } =
          await getUserRestaurant(
            user.id,
          );

        const supabase =
          getSupabase();

        const {
          tableId,
        } =
          request.params as TableParams;

        const body =
          (request.body ??
            {}) as {
              branch_id?: string;
              customer_id?: string | null;
              customer_name?: string | null;
              customer_phone?: string | null;
            };

        if (!body.branch_id) {
          return errorResponse(
            reply,
            400,
            "Branch is required.",
          );
        }

        const table =
          await getTable(
            supabase,
            tableId,
            body.branch_id,
            restaurant.id,
          );

        if (
          table.status ===
          "out_of_service"
        ) {
          return errorResponse(
            reply,
            409,
            "This table is out of service.",
          );
        }

        if (
          table.status ===
          "reserved"
        ) {
          return errorResponse(
            reply,
            409,
            "This table is reserved.",
          );
        }

        /*
         * If occupied, return the EXISTING
         * session instead of rejecting it.
         */
        const session =
          await createTableSession(
            supabase,
            {
              restaurantId:
                restaurant.id,

              branchId:
                body.branch_id,

              tableId,

              customerId:
                body.customer_id ??
                null,

              customerName:
                body.customer_name ??
                null,

              customerPhone:
                body.customer_phone ??
                null,

              userId:
                user.id,
            },
          );

        const {
          data:
          updatedTable,
          error:
          tableError,
        } =
          await supabase
            .from(
              "restaurant_tables",
            )
            .update({
              status:
                "occupied",
            })
            .eq(
              "id",
              tableId,
            )
            .eq(
              "branch_id",
              body.branch_id,
            )
            .select(
              TABLE_SELECT,
            )
            .single();

        if (tableError) {
          return errorResponse(
            reply,
            500,
            tableError.message,
            tableError,
          );
        }

        return reply.send({
          success: true,

          message:
            "Table session is active.",

          data: {
            session,

            table:
              updatedTable,
          },

          session,

          table:
            updatedTable,
        });
      } catch (error: any) {
        request.log.error(
          error,
          "POST /tables/:tableId/start-order error",
        );

        return errorResponse(
          reply,
          500,
          error?.message ??
          "Unable to start table session.",
          error,
        );
      }
    },
  );
}