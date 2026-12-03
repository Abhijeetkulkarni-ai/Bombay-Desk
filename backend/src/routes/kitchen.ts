import type {
  FastifyInstance,
  FastifyRequest,
} from "fastify";

import {
  createClient,
  type SupabaseClient,
} from "@supabase/supabase-js";

import { env } from "../config/env.js";
import { broadcastKitchenOrderEvent, registerKitchenSocket, unregisterKitchenSocket } from "./realtime/kitchen-realtime.js";


type OrderParams = {
  orderId: string;
};

type BranchQuery = {
  branch_id?: string;
};

type KOTItem = {
  id: string;
  name: string;
  quantity: number;
  note: string | null;
};

function buildKOT(order: any, restaurantName?: string | null) {
  return {
    order_id: order.id,
    order_number: order.order_number,
    restaurant_name: restaurantName ?? null,
    branch_id: order.branch_id ?? null,
    table_id: order.table_id ?? null,
    order_type: order.order_type ?? null,
    customer_id: order.customer_id ?? null,
    created_at: order.created_at,
    notes: order.notes ?? null,
    items: (order.order_items ?? []).map(
      (item: any): KOTItem => ({
        id: item.id,
        name: item.item_name,
        quantity: Number(item.quantity ?? 0),
        note: item.notes ?? null,
      }),
    ),
  };
}

async function validateBranch(
  supabase: SupabaseClient,
  restaurantId: string,
  branchId?: string | null,
) {
  if (!branchId) {
    throw new Error("branch_id is required");
  }

  const {
    data: branch,
    error,
  } = await supabase
    .from("branches")
    .select(`
      id,
      restaurant_id,
      name,
      is_active
    `)
    .eq("id", branchId)
    .eq("restaurant_id", restaurantId)
    .maybeSingle();

  if (error) {
    throw new Error(
      `Branch lookup failed: ${error.message}`,
    );
  }

  if (!branch) {
    const error = new Error(
      "Branch not found or does not belong to this restaurant.",
    );
    (error as Error & { statusCode?: number }).statusCode = 404;
    throw error;
  }

  if (branch.is_active === false) {
    const error = new Error("Branch is inactive.");
    (error as Error & { statusCode?: number }).statusCode = 409;
    throw error;
  }

  return branch;
}

let supabaseClient: SupabaseClient | null = null;

function getSupabase(): SupabaseClient {
  if (!supabaseClient) {
    supabaseClient = createClient(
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

  return supabaseClient;
}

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
    authorization.trim().split(/\s+/);

  if (
    scheme?.toLowerCase() !== "bearer" ||
    !token
  ) {
    throw new Error(
      "Invalid authorization header",
    );
  }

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

  return { user, token };
}

async function getUserRestaurant(
  userId: string,
) {
  const supabase = getSupabase();

  const {
    data: membership,
    error,
  } = await supabase
    .from("restaurant_members")
    .select(`
      restaurant_id,
      role
    `)
    .eq("user_id", userId)
    .order("id", { ascending: true })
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
  } = await supabase
    .from("restaurants")
    .select(`
      id,
      name
    `)
    .eq("id", membership.restaurant_id)
    .maybeSingle();

  if (restaurantError) {
    throw new Error(
      `Restaurant lookup failed: ${restaurantError.message}`,
    );
  }

  if (!restaurant) {
    throw new Error("Restaurant not found.");
  }

  return {
    restaurant,
    role: membership.role,
  };
}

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
      ...(process.env.NODE_ENV !== "production"
        ? {
            error:
              error instanceof Error
                ? {
                    message: error.message,
                    name: error.name,
                  }
                : error,
          }
        : {}),
    });
}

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


type KitchenSocketCommand = {
  type?: string;
  request_id?: string;
  branch_id?: string;
  order_id?: string;
  status?: "confirmed" | "preparing" | "ready" | "served";
};

function sendKitchenSocket(socket: any, payload: unknown) {
  try {
    if (socket?.readyState === 1) {
      socket.send(JSON.stringify(payload));
    }
  } catch {
    // Ignore sockets that closed between readyState check and send.
  }
}

function kitchenSocketResponse(
  socket: any,
  command: KitchenSocketCommand,
  payload: Record<string, unknown>,
) {
  sendKitchenSocket(socket, {
    type: "response",
    request_id: command.request_id ?? null,
    ...payload,
  });
}

export async function kitchenRoutes(
  app: FastifyInstance,
) {
  /* ==========================================================================
   * WS /kitchen/ws
   *
   * Branch-scoped live Kitchen updates.
   * Browser clients authenticate with the Supabase access token in the query
   * string because a browser WebSocket cannot send a custom Authorization header.
   *
   * Requires @fastify/websocket to be registered on the Fastify instance.
   * ======================================================================== */

  app.get(
    "/kitchen/ws",
    { websocket: true },
    async (socket: any, request: any) => {
      let branchId = "";
      let restaurantId = "";
      let userId = "";

      try {
        branchId = String(request.query?.branch_id ?? "").trim();
        const accessToken = String(
          request.query?.access_token ?? "",
        ).trim();

        if (!branchId || !accessToken) {
          socket.close(1008, "branch_id and access_token are required.");
          return;
        }

        const supabase = getSupabase();
        const {
          data: { user },
          error: authError,
        } = await supabase.auth.getUser(accessToken);

        if (authError || !user) {
          socket.close(1008, "Invalid or expired session.");
          return;
        }

        userId = user.id;

        const { restaurant } = await getUserRestaurant(user.id);
        restaurantId = restaurant.id;

        await validateBranch(
          supabase,
          restaurant.id,
          branchId,
        );

        registerKitchenSocket(
          branchId,
          socket,
          request.log,
        );

        // The first frame is a complete snapshot. From this point forward
        // the Kitchen UI is event-driven and does not poll /kitchen/orders.
        const { data: initialOrders, error: initialOrdersError } =
          await supabase
            .from("orders")
            .select(ORDER_WITH_ITEMS_SELECT)
            .eq("restaurant_id", restaurant.id)
            .eq("branch_id", branchId)
            .in("status", [
              "confirmed",
              "preparing",
              "ready",
            ])
            .order("created_at", { ascending: true });

        if (initialOrdersError) {
          throw initialOrdersError;
        }

        sendKitchenSocket(socket, {
          type: "connection.ready",
          branch_id: branchId,
          user_id: userId,
          restaurant_id: restaurantId,
          orders: initialOrders ?? [],
        });

        socket.on("message", async (raw: any) => {
          const command: KitchenSocketCommand = (() => {
            try {
              return JSON.parse(raw.toString());
            } catch {
              return {};
            }
          })();

          try {
            const type = String(command.type ?? "");

            if (type === "kitchen.sync") {
              const { data: orders, error } = await supabase
                .from("orders")
                .select(ORDER_WITH_ITEMS_SELECT)
                .eq("restaurant_id", restaurant.id)
                .eq("branch_id", branchId)
                .in("status", [
                  "confirmed",
                  "preparing",
                  "ready",
                ])
                .order("created_at", { ascending: true });

              if (error) throw error;

              kitchenSocketResponse(socket, command, {
                type: "kitchen.snapshot",
                branch_id: branchId,
                orders: orders ?? [],
              });
              return;
            }

            if (
              type === "kitchen.status" ||
              type === "kitchen.serve"
            ) {
              const orderId = String(command.order_id ?? "").trim();
              if (!orderId) {
                kitchenSocketResponse(socket, command, {
                  type: "error",
                  message: "order_id is required.",
                });
                return;
              }

              const { data: order, error } = await supabase
                .from("orders")
                .select(ORDER_WITH_ITEMS_SELECT)
                .eq("id", orderId)
                .eq("restaurant_id", restaurant.id)
                .eq("branch_id", branchId)
                .maybeSingle();

              if (error) throw error;

              if (!order) {
                kitchenSocketResponse(socket, command, {
                  type: "error",
                  message: "Order not found.",
                });
                return;
              }

              const nextStatus =
                type === "kitchen.serve"
                  ? "served"
                  : command.status;

              const valid =
                (order.status === "confirmed" &&
                  nextStatus === "preparing") ||
                (order.status === "preparing" &&
                  nextStatus === "ready") ||
                (order.status === "ready" &&
                  nextStatus === "served") ||
                (order.status === "served" &&
                  nextStatus === "served");

              if (!valid) {
                kitchenSocketResponse(socket, command, {
                  type: "error",
                  message: `Invalid kitchen transition: ${order.status} → ${nextStatus}.`,
                  order,
                });
                return;
              }

              if (nextStatus === "served" && order.status === "served") {
                kitchenSocketResponse(socket, command, {
                  type: "kitchen.updated",
                  branch_id: branchId,
                  order,
                });
                return;
              }

              const { data: updatedOrder, error: updateError } =
                await supabase
                  .from("orders")
                  .update({
                    status: nextStatus,
                    updated_at: new Date().toISOString(),
                  })
                  .eq("id", order.id)
                  .eq("restaurant_id", restaurant.id)
                  .eq("branch_id", branchId)
                  .eq("status", order.status)
                  .select(ORDER_WITH_ITEMS_SELECT)
                  .single();

              if (updateError || !updatedOrder) {
                throw updateError ?? new Error("Kitchen status update failed.");
              }

              const eventType =
                nextStatus === "preparing"
                  ? "order.preparing"
                  : nextStatus === "ready"
                    ? "order.ready"
                    : "order.served";

              const event = {
                type: eventType,
                branch_id: branchId,
                order: updatedOrder,
              };

              broadcastKitchenOrderEvent(branchId, event);

              kitchenSocketResponse(socket, command, {
                type: "kitchen.updated",
                branch_id: branchId,
                order: updatedOrder,
              });
              return;
            }

            if (type === "kitchen.confirm") {
              const orderId = String(command.order_id ?? "").trim();
              if (!orderId) {
                kitchenSocketResponse(socket, command, {
                  type: "error",
                  message: "order_id is required.",
                });
                return;
              }

              const { data: order, error } = await supabase
                .from("orders")
                .select(ORDER_WITH_ITEMS_SELECT)
                .eq("id", orderId)
                .eq("restaurant_id", restaurant.id)
                .eq("branch_id", branchId)
                .maybeSingle();

              if (error) throw error;
              if (!order) {
                kitchenSocketResponse(socket, command, {
                  type: "error",
                  message: "Order not found.",
                });
                return;
              }

              if (order.status !== "pending" && order.status !== "confirmed") {
                kitchenSocketResponse(socket, command, {
                  type: "error",
                  message: `Order cannot be confirmed from ${order.status}.`,
                });
                return;
              }

              if (order.status === "confirmed") {
                kitchenSocketResponse(socket, command, {
                  type: "kitchen.updated",
                  branch_id: branchId,
                  order,
                });
                return;
              }

              const { data: updatedOrder, error: updateError } =
                await supabase
                  .from("orders")
                  .update({
                    status: "confirmed",
                    updated_at: new Date().toISOString(),
                  })
                  .eq("id", order.id)
                  .eq("status", "pending")
                  .select(ORDER_WITH_ITEMS_SELECT)
                  .single();

              if (updateError || !updatedOrder) {
                throw updateError ?? new Error("Order confirmation failed.");
              }

              const event = {
                type: "order.confirmed",
                branch_id: branchId,
                order: updatedOrder,
                kot: buildKOT(updatedOrder, restaurant.name),
              };

              broadcastKitchenOrderEvent(branchId, event);

              kitchenSocketResponse(socket, command, {
                type: "kitchen.updated",
                branch_id: branchId,
                order: updatedOrder,
                kot: event.kot,
              });
              return;
            }

            kitchenSocketResponse(socket, command, {
              type: "error",
              message: `Unknown Kitchen WebSocket command: ${type || "empty"}.`,
            });
          } catch (error: any) {
            request.log.error(
              error,
              "Kitchen WebSocket command error",
            );

            kitchenSocketResponse(socket, command, {
              type: "error",
              message: error?.message ?? "Kitchen command failed.",
            });
          }
        });

        socket.on("close", () => {
          unregisterKitchenSocket(branchId, socket);
        });

        socket.on("error", () => {
          unregisterKitchenSocket(branchId, socket);
        });
      } catch (error) {
        request.log.error(
          error,
          "Kitchen WebSocket connection error",
        );

        try {
          socket.close(1011, "Unable to establish Kitchen WebSocket.");
        } catch {
          // Socket may already be closed.
        }
      }
    },
  );

  /*
   * LEGACY HTTP KITCHEN ROUTES
   *
   * Kept temporarily for backward compatibility with older clients.
   * The new Kitchen page should use ONLY /kitchen/ws commands:
   *   kitchen.sync
   *   kitchen.confirm
   *   kitchen.status
   *   kitchen.serve
   *
   * No Kitchen polling is required once the frontend uses the socket.
   */
  /* ==========================================================================
   * POST /kitchen/orders/:orderId/confirm
   *
   * pending -> confirmed
   * ======================================================================== */

  app.post(
    "/kitchen/orders/:orderId/confirm",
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
          branch_id: branchId,
        } =
          (request.query ?? {}) as BranchQuery;

        await validateBranch(
          supabase,
          restaurant.id,
          branchId,
        );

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
            .eq(
              "branch_id",
              branchId,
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
          order.status !== "pending" &&
          order.status !== "confirmed"
        ) {
          return errorResponse(
            reply,
            409,
            `Order cannot be sent to kitchen from ${order.status}.`,
          );
        }

        if (order.status === "confirmed") {
          return reply.send({
            success: true,
            message: "Order is already confirmed for kitchen.",
            order,
            kot: buildKOT(order, restaurant.name),
          });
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

        const kitchenEvent = {
          type: "order.confirmed",
          branch_id: branchId,
          order: updatedOrder,
          kot: buildKOT(updatedOrder, restaurant.name),
        } as const;

        broadcastKitchenOrderEvent(
          branchId!,
          kitchenEvent,
        );

        return reply.send({
          success: true,

          message:
            "Order sent to kitchen.",

          order:
            updatedOrder,

          kot:
            kitchenEvent.kot,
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
   * GET /kitchen/orders
   * ======================================================================== */

  app.get(
    "/kitchen/orders",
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
          request.query as BranchQuery;

        const branch =
          await validateBranch(
            supabase,
            restaurant.id,
            query.branch_id,
          );

        const builder =
          supabase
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
              branch.id,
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

        return reply.send({
          success: true,
          orders:
            orders ?? [],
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
   * PATCH /kitchen/orders/:orderId/status
   *
   * confirmed -> preparing
   * preparing -> ready
   * ======================================================================== */

  app.patch(
    "/kitchen/orders/:orderId/status",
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
          branch_id: branchId,
        } =
          (request.query ?? {}) as BranchQuery;

        await validateBranch(
          supabase,
          restaurant.id,
          branchId,
        );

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
            .eq(
              "branch_id",
              branchId,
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
          branchId!,
          {
            type:
              nextStatus === "preparing"
                ? "order.preparing"
                : "order.ready",
            branch_id: branchId,
            order: updatedOrder,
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
   * GET /kitchen/orders/:orderId/kot
   *
   * Returns a print-ready KOT payload. Printing itself stays in the browser
   * because the backend cannot silently print to a local thermal printer.
   * ======================================================================== */

  app.get(
    "/kitchen/orders/:orderId/kot",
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
          branch_id: branchId,
        } =
          (request.query ?? {}) as BranchQuery;

        await validateBranch(
          supabase,
          restaurant.id,
          branchId,
        );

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
            .eq(
              "branch_id",
              branchId,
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

        return reply.send({
          success: true,
          kot:
            buildKOT(
              order,
              restaurant.name,
            ),
        });
      } catch (error: any) {
        request.log.error(
          error,
          "KOT lookup error",
        );

        return errorResponse(
          reply,
          error?.statusCode ?? 500,
          error?.message ??
            "Unable to load KOT.",
          error,
        );
      }
    },
  );

  /* ==========================================================================
   * POST /kitchen/orders/:orderId/serve
   *
   * ready -> served
   * ======================================================================== */

  app.post(
    "/kitchen/orders/:orderId/serve",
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
          branch_id: branchId,
        } =
          (request.query ?? {}) as BranchQuery;

        await validateBranch(
          supabase,
          restaurant.id,
          branchId,
        );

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
            .eq(
              "branch_id",
              branchId,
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

        // Make the endpoint idempotent. If the kitchen screen retries
        // after a successful request, do not turn that into an error.
        if (order.status === "served") {
          return reply.send({
            success: true,
            message: "Order is already served.",
            order,
          });
        }

        if (order.status !== "ready") {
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
          branchId!,
          {
            type: "order.served",
            branch_id: branchId,
            order: servedOrder,
          },
        );

        return reply.send({
          success: true,

          message:
            "Order served successfully.",

          order:
            servedOrder,

          kot:
            buildKOT(
              servedOrder,
              restaurant.name,
            ),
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
   * GET /settings/kitchen
   *
   * Branch-specific KOT printing settings.
   * ======================================================================== */

  app.get(
    "/settings/kitchen",
    async (request, reply) => {
      try {
        const { user } = await getAuthenticatedUser(request);

        const { restaurant } = await getUserRestaurant(user.id);
        const supabase = getSupabase();

        const { branch_id: branchId } =
          (request.query ?? {}) as BranchQuery;

        if (!branchId) {
          return errorResponse(
            reply,
            400,
            "branch_id is required.",
          );
        }

        await validateBranch(
          supabase,
          restaurant.id,
          branchId,
        );

        const {
          data: settings,
          error,
        } = await supabase
          .from("branch_kitchen_settings")
          .select(`
            branch_id,
            restaurant_id,
            auto_print_kot,
            manual_print_kot,
            kot_copies,
            print_preview,
            created_at,
            updated_at
          `)
          .eq("branch_id", branchId)
          .eq("restaurant_id", restaurant.id)
          .maybeSingle();

        if (error) {
          return errorResponse(
            reply,
            500,
            `Failed to load kitchen settings: ${error.message}`,
            error,
          );
        }

        if (!settings) {
          const {
            data: createdSettings,
            error: createError,
          } = await supabase
            .from("branch_kitchen_settings")
            .insert({
              branch_id: branchId,
              restaurant_id: restaurant.id,
            })
            .select(`
              branch_id,
              restaurant_id,
              auto_print_kot,
              manual_print_kot,
              kot_copies,
              print_preview,
              created_at,
              updated_at
            `)
            .single();

          if (createError) {
            return errorResponse(
              reply,
              500,
              `Failed to create kitchen settings: ${createError.message}`,
              createError,
            );
          }

          return reply.send({
            success: true,
            settings: createdSettings,
          });
        }

        return reply.send({
          success: true,
          settings,
        });
      } catch (error: any) {
        request.log.error(
          error,
          "Kitchen settings GET error",
        );

        return errorResponse(
          reply,
          error?.statusCode ?? 500,
          error?.message ??
            "Unable to load kitchen settings.",
          error,
        );
      }
    },
  );

  /* ==========================================================================
   * PATCH /settings/kitchen
   *
   * Saves branch-specific KOT printing settings.
   * ======================================================================== */

  app.patch(
    "/settings/kitchen",
    async (request, reply) => {
      try {
        const { user } = await getAuthenticatedUser(request);

        const { restaurant } = await getUserRestaurant(user.id);
        const supabase = getSupabase();

        const { branch_id: branchId } =
          (request.query ?? {}) as BranchQuery;

        if (!branchId) {
          return errorResponse(
            reply,
            400,
            "branch_id is required.",
          );
        }

        await validateBranch(
          supabase,
          restaurant.id,
          branchId,
        );

        const body =
          (request.body ?? {}) as {
            auto_print_kot?: boolean;
            manual_print_kot?: boolean;
            kot_copies?: number;
            print_preview?: boolean;
          };

        const update: {
          auto_print_kot?: boolean;
          manual_print_kot?: boolean;
          kot_copies?: number;
          print_preview?: boolean;
        } = {};

        if (body.auto_print_kot !== undefined) {
          update.auto_print_kot =
            Boolean(body.auto_print_kot);
        }

        if (body.manual_print_kot !== undefined) {
          update.manual_print_kot =
            Boolean(body.manual_print_kot);
        }

        if (body.kot_copies !== undefined) {
          const copies = Number(body.kot_copies);

          if (
            !Number.isInteger(copies) ||
            copies < 1 ||
            copies > 3
          ) {
            return errorResponse(
              reply,
              400,
              "kot_copies must be 1, 2, or 3.",
            );
          }

          update.kot_copies = copies;
        }

        if (body.print_preview !== undefined) {
          update.print_preview =
            Boolean(body.print_preview);
        }

        const {
          data: settings,
          error,
        } = await supabase
          .from("branch_kitchen_settings")
          .upsert(
            {
              branch_id: branchId,
              restaurant_id: restaurant.id,
              ...update,
            },
            {
              onConflict: "branch_id",
            },
          )
          .select(`
            branch_id,
            restaurant_id,
            auto_print_kot,
            manual_print_kot,
            kot_copies,
            print_preview,
            created_at,
            updated_at
          `)
          .single();

        if (error) {
          return errorResponse(
            reply,
            500,
            `Failed to save kitchen settings: ${error.message}`,
            error,
          );
        }

        return reply.send({
          success: true,
          message: "Kitchen settings saved.",
          settings,
        });
      } catch (error: any) {
        request.log.error(
          error,
          "Kitchen settings PATCH error",
        );

        return errorResponse(
          reply,
          error?.statusCode ?? 500,
          error?.message ??
            "Unable to save kitchen settings.",
          error,
        );
      }
    },
  );

}
