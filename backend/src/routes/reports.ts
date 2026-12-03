import type { FastifyInstance, FastifyRequest } from "fastify";
import {
  createClient,
  type SupabaseClient,
} from "@supabase/supabase-js";
import { env } from "../config/env.js";

type ReportPeriod = "today" | "7days" | "30days" | "90days";

type ReportsQuery = {
  branch_id?: string;
  period?: ReportPeriod;
};

const VALID_PERIODS: ReportPeriod[] = [
  "today",
  "7days",
  "30days",
  "90days",
];

const ORDER_SELECT = `
  id,
  restaurant_id,
  branch_id,
  customer_id,
  order_number,
  order_type,
  status,
  subtotal,
  discount,
  tax,
  delivery_charge,
  total,
  created_at,
  updated_at
`;

const ORDER_ITEMS_SELECT = `
  id,
  order_id,
  menu_item_id,
  item_name,
  quantity,
  unit_price,
  total,
  created_at
`;

function getSupabase(): SupabaseClient {
  return createClient(env.supabaseUrl, env.supabaseServiceRoleKey, {
    auth: {
      autoRefreshToken: false,
      persistSession: false,
    },
  });
}

async function getAuthenticatedUser(request: FastifyRequest) {
  const authorization = request.headers.authorization;

  if (!authorization) {
    throw new Error("Authorization token required");
  }

  const [scheme, token] = authorization.trim().split(/\s+/);

  if (scheme?.toLowerCase() !== "bearer" || !token) {
    throw new Error("Invalid authorization header");
  }

  const supabase = getSupabase();

  const {
    data: { user },
    error,
  } = await supabase.auth.getUser(token);

  if (error || !user) {
    throw new Error(error?.message ?? "Invalid or expired session");
  }

  return user;
}

async function getUserRestaurant(userId: string) {
  const supabase = getSupabase();

  const { data: membership, error } = await supabase
    .from("restaurant_members")
    .select("restaurant_id, role")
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
    throw new Error("No restaurant is connected to this account.");
  }

  const { data: restaurant, error: restaurantError } = await supabase
    .from("restaurants")
    .select("id, name")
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

  return { restaurant, role: membership.role };
}

function errorResponse(
  reply: any,
  status: number,
  message: string,
  error?: unknown,
) {
  return reply.code(status).send({
    success: false,
    message,
    ...(process.env.NODE_ENV !== "production" && error
      ? {
          error:
            error instanceof Error
              ? { name: error.name, message: error.message }
              : error,
        }
      : {}),
  });
}

function getDateRange(period: ReportPeriod) {
  const now = new Date();
  const end = new Date(now);
  const start = new Date(now);

  start.setHours(0, 0, 0, 0);

  if (period === "7days") start.setDate(start.getDate() - 6);
  if (period === "30days") start.setDate(start.getDate() - 29);
  if (period === "90days") start.setDate(start.getDate() - 89);

  return {
    from: start.toISOString(),
    to: end.toISOString(),
  };
}

function n(value: unknown) {
  const result = Number(value ?? 0);
  return Number.isFinite(result) ? result : 0;
}

function bucketKey(date: Date, period: ReportPeriod) {
  if (period === "today") {
    return `hour:${date.getHours()}`;
  }

  if (period === "90days") {
    return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}`;
  }

  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;
}

function bucketSort(key: string) {
  if (key.startsWith("hour:")) {
    return Number(key.slice(5));
  }

  return new Date(`${key}${key.length === 7 ? "-01" : ""}T00:00:00`).getTime();
}

function bucketLabel(key: string, period: ReportPeriod) {
  if (period === "today") {
    const hour = Number(key.slice(5));
    const date = new Date();
    date.setHours(hour, 0, 0, 0);

    return date.toLocaleTimeString("en-IN", {
      hour: "numeric",
      hour12: true,
    });
  }

  const date = new Date(
    `${key}${key.length === 7 ? "-01" : ""}T00:00:00`,
  );

  return date.toLocaleDateString(
    "en-IN",
    period === "90days"
      ? { month: "short", year: "numeric" }
      : { day: "2-digit", month: "short" },
  );
}

export async function reportsRoutes(app: FastifyInstance) {
  app.get(
    "/reports",
    async (
      request: FastifyRequest<{ Querystring: ReportsQuery }>,
      reply,
    ) => {
      try {
        const branchId = request.query.branch_id?.trim();
        const period = request.query.period ?? "7days";

        if (!branchId) {
          return errorResponse(
            reply,
            400,
            "branch_id is required for Reports.",
          );
        }

        if (!VALID_PERIODS.includes(period)) {
          return errorResponse(
            reply,
            400,
            "Invalid period. Use today, 7days, 30days or 90days.",
          );
        }

        const user = await getAuthenticatedUser(request);
        const { restaurant } = await getUserRestaurant(user.id);
        const supabase = getSupabase();

        const { data: branch, error: branchError } = await supabase
          .from("branches")
          .select("id, restaurant_id, name, code, is_active")
          .eq("id", branchId)
          .eq("restaurant_id", restaurant.id)
          .maybeSingle();

        if (branchError) {
          request.log.error(branchError, "Reports branch lookup failed");
          return errorResponse(
            reply,
            500,
            `Branch lookup failed: ${branchError.message}`,
            branchError,
          );
        }

        if (!branch) {
          return errorResponse(
            reply,
            404,
            "Branch not found for this restaurant.",
          );
        }

        if (!branch.is_active) {
          return errorResponse(
            reply,
            400,
            "The selected branch is inactive.",
          );
        }

        const { from, to } = getDateRange(period);

        const {
          data: orders,
          error: ordersError,
        } = await supabase
          .from("orders")
          .select(ORDER_SELECT)
          .eq("restaurant_id", restaurant.id)
          .eq("branch_id", branch.id)
          .gte("created_at", from)
          .lt("created_at", to)
          .order("created_at", { ascending: true });

        if (ordersError) {
          request.log.error(ordersError, "Reports orders query failed");
          return errorResponse(
            reply,
            500,
            `Orders report query failed: ${ordersError.message}`,
            ordersError,
          );
        }

        const allOrders = orders ?? [];

        // Finalized orders are the sales source. If there are no finalized
        // orders in the selected range, keep non-cancelled orders visible.
        const finalized = allOrders.filter(
          (order: any) =>
            order.status === "completed" || order.status === "paid",
        );

        const sourceOrders =
          finalized.length > 0
            ? finalized
            : allOrders.filter(
                (order: any) => order.status !== "cancelled",
              );

        const orderIds = sourceOrders.map((order: any) => order.id);

        let orderItems: any[] = [];

        if (orderIds.length > 0) {
          const {
            data,
            error,
          } = await supabase
            .from("order_items")
            .select(ORDER_ITEMS_SELECT)
            .in("order_id", orderIds);

          if (error) {
            request.log.error(
              error,
              "Reports order_items query failed",
            );

            return errorResponse(
              reply,
              500,
              `Order items report query failed: ${error.message}`,
              error,
            );
          }

          orderItems = data ?? [];
        }

        const grossSales = sourceOrders.reduce(
          (sum: number, order: any) => sum + n(order.subtotal),
          0,
        );

        const discounts = sourceOrders.reduce(
          (sum: number, order: any) => sum + n(order.discount),
          0,
        );

        const tax = sourceOrders.reduce(
          (sum: number, order: any) => sum + n(order.tax),
          0,
        );

        const deliveryCharges = sourceOrders.reduce(
          (sum: number, order: any) => sum + n(order.delivery_charge),
          0,
        );

        const netSales = sourceOrders.reduce(
          (sum: number, order: any) => sum + n(order.total),
          0,
        );

        const customerIds = new Set(
          sourceOrders
            .map((order: any) => order.customer_id)
            .filter(Boolean),
        );

        const itemsSold = orderItems.reduce(
          (sum: number, item: any) => sum + n(item.quantity),
          0,
        );

        /*
         * Menu metadata is optional. Reports are based on order_items, so
         * missing/changed menu metadata must not make the entire report fail.
         *
         * We intentionally do NOT require branch_id here. This keeps Reports
         * compatible with the current menu schema while the menu migration is
         * being rolled out.
         */
        const menuItemIds = [
          ...new Set(
            orderItems
              .map((item: any) => item.menu_item_id)
              .filter(Boolean),
          ),
        ];

        let menuItems: any[] = [];

        if (menuItemIds.length > 0) {
          const { data, error } = await supabase
            .from("menu_items")
            .select("id, category_id")
            .eq("restaurant_id", restaurant.id)
            .in("id", menuItemIds);

          if (error) {
            request.log.warn(
              error,
              "Reports menu item metadata unavailable",
            );
          } else {
            menuItems = data ?? [];
          }
        }

        const categoryIds = [
          ...new Set(
            menuItems
              .map((item: any) => item.category_id)
              .filter(Boolean),
          ),
        ];

        let categories: any[] = [];

        if (categoryIds.length > 0) {
          const { data, error } = await supabase
            .from("menu_categories")
            .select("id, name")
            .eq("restaurant_id", restaurant.id)
            .in("id", categoryIds);

          if (error) {
            request.log.warn(
              error,
              "Reports category metadata unavailable",
            );
          } else {
            categories = data ?? [];
          }
        }

        const categoryByItemId = new Map(
          menuItems.map((item: any) => [
            item.id,
            item.category_id,
          ]),
        );

        const categoryNameById = new Map(
          categories.map((category: any) => [
            category.id,
            category.name,
          ]),
        );

        const categoryMap = new Map<
          string,
          { revenue: number; orders: Set<string> }
        >();

        const itemMap = new Map<
          string,
          {
            id: string;
            name: string;
            quantity: number;
            revenue: number;
          }
        >();

        for (const item of orderItems) {
          const revenue =
            n(item.total) ||
            n(item.unit_price) * n(item.quantity);

          const itemKey = String(
            item.menu_item_id ?? item.item_name ?? item.id,
          );

          const existingItem = itemMap.get(itemKey);

          if (existingItem) {
            existingItem.quantity += n(item.quantity);
            existingItem.revenue += revenue;
          } else {
            itemMap.set(itemKey, {
              id: itemKey,
              name: item.item_name ?? "Unknown item",
              quantity: n(item.quantity),
              revenue,
            });
          }

          const categoryId = categoryByItemId.get(item.menu_item_id);
          const categoryName =
            categoryNameById.get(categoryId) ?? "Uncategorized";

          const existingCategory = categoryMap.get(categoryName);

          if (existingCategory) {
            existingCategory.revenue += revenue;
            existingCategory.orders.add(item.order_id);
          } else {
            categoryMap.set(categoryName, {
              revenue,
              orders: new Set([item.order_id]),
            });
          }
        }

        const categoryRows = [...categoryMap.entries()]
          .map(([name, value]) => ({
            name,
            revenue: value.revenue,
            orders: value.orders.size,
          }))
          .sort((a, b) => b.revenue - a.revenue);

        const categoryTotal = categoryRows.reduce(
          (sum, item) => sum + item.revenue,
          0,
        );

        const categoryReport = categoryRows.map((item) => ({
          name: item.name,
          revenue: item.revenue,
          value:
            categoryTotal > 0
              ? Math.round((item.revenue / categoryTotal) * 100)
              : 0,
          orders: item.orders,
        }));

        const topItems = [...itemMap.values()]
          .sort((a, b) => b.revenue - a.revenue)
          .slice(0, 10)
          .map((item) => {
            const categoryId = categoryByItemId.get(item.id);

            return {
              id: item.id,
              name: item.name,
              category:
                categoryNameById.get(categoryId) ?? "Uncategorized",
              quantity: item.quantity,
              revenue: item.revenue,
            };
          });

        const salesMap = new Map<
          string,
          { sales: number; orders: number }
        >();

        for (const order of sourceOrders) {
          const key = bucketKey(
            new Date(order.created_at),
            period,
          );

          const current = salesMap.get(key);

          if (current) {
            current.sales += n(order.total);
            current.orders += 1;
          } else {
            salesMap.set(key, {
              sales: n(order.total),
              orders: 1,
            });
          }
        }

        const sales = [...salesMap.entries()]
          .sort(
            ([a], [b]) => bucketSort(a) - bucketSort(b),
          )
          .map(([key, value]) => ({
            label: bucketLabel(key, period),
            sales: value.sales,
            orders: value.orders,
          }));

        /*
         * We intentionally return an empty payments array here because the
         * exact payment-table schema was not provided in the source file.
         * This avoids guessing column names and causing a 500.
         */
        const uniqueCustomers =
          customerIds.size > 0
            ? customerIds.size
            : sourceOrders.length;

        return reply.send({
          success: true,

          branch: {
            id: branch.id,
            name: branch.name,
            code: branch.code,
            restaurant_id: restaurant.id,
          },

          period,

          range: {
            from,
            to,
          },

          summary: {
            gross_sales: grossSales,
            discounts,
            tax,
            delivery_charges: deliveryCharges,
            net_sales: netSales,
            orders: sourceOrders.length,
            average_order_value:
              sourceOrders.length > 0
                ? netSales / sourceOrders.length
                : 0,
            customers: uniqueCustomers,
            items_sold: itemsSold,
          },

          sales,

          categories: categoryReport,

          top_items: topItems,

          payments: [],
        });
      } catch (error: any) {
        request.log.error(
          error,
          "GET /reports error",
        );

        return errorResponse(
          reply,
          500,
          error?.message ?? "Unable to generate report.",
          error,
        );
      }
    },
  );
}
