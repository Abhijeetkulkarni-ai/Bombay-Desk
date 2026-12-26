import type { FastifyInstance, FastifyRequest } from "fastify";
import { createClient } from "@supabase/supabase-js";

import { env } from "../config/env.js";

function getSupabaseAdmin() {
  return createClient(env.supabaseUrl, env.supabaseServiceRoleKey, {
    auth: {
      autoRefreshToken: false,
      persistSession: false,
    },
  });
}

function getBearerToken(authorization?: string): string | null {
  if (!authorization) {
    return null;
  }

  const parts = authorization.trim().split(/\s+/);

  if (parts.length !== 2) {
    return null;
  }

  const [scheme, token] = parts;

  if (scheme.toLowerCase() !== "bearer" || !token) {
    return null;
  }

  return token;
}

function getBranchIdFromQuery(request: FastifyRequest): string | null {
  const query = request.query as {
    branch_id?: string;
  };

  const branchId = query.branch_id?.trim();

  return branchId || null;
}

const PAGE_SIZE = 1000;
const IN_FILTER_SIZE = 500;

function roundMoney(value: number) {
  return Math.round(value * 100) / 100;
}

function getLocalDayRange(timeZone: string, now = new Date()) {
  const formatter = new Intl.DateTimeFormat("en-CA", {
    timeZone,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    hourCycle: "h23",
  });

  const parts = formatter.formatToParts(now);
  const values = Object.fromEntries(
    parts.map((part) => [part.type, part.value]),
  );

  const year = Number(values.year);
  const month = Number(values.month);
  const day = Number(values.day);

  function midnightUtc(y: number, m: number, d: number) {
    const target = Date.UTC(y, m - 1, d);

    // Convert local midnight into its UTC equivalent.
    let guess = target;

    for (let i = 0; i < 3; i++) {
      const p = Object.fromEntries(
        formatter
          .formatToParts(new Date(guess))
          .map((part) => [part.type, part.value]),
      );

      const representedAsUtc = Date.UTC(
        Number(p.year),
        Number(p.month) - 1,
        Number(p.day),
        Number(p.hour),
      );

      guess += target - representedAsUtc;
    }

    return new Date(guess);
  }

  const start = midnightUtc(year, month, day);
  const nextDay = new Date(Date.UTC(year, month - 1, day + 1));
  const end = midnightUtc(
    nextDay.getUTCFullYear(),
    nextDay.getUTCMonth() + 1,
    nextDay.getUTCDate(),
  );

  return {
    from: start.toISOString(),
    to: new Date(end.getTime() - 1).toISOString(),
  };
}

function getLocalHour(value: string, timeZone: string) {
  return Number(
    new Intl.DateTimeFormat("en-US", {
      timeZone,
      hour: "2-digit",
      hourCycle: "h23",
    }).format(new Date(value)),
  );
}
export async function dashboardRoutes(app: FastifyInstance) {
  /**
   * GET /dashboard
   *
   * Returns the dashboard data for the
   * currently authenticated restaurant user.
   */
  app.get("/dashboard", async (request, reply) => {
    try {
      /**
       * --------------------------------------------------
       * 1. Get access token
       * --------------------------------------------------
       */

      const token = getBearerToken(request.headers.authorization);

      if (!token) {
        return reply.code(401).send({
          success: false,
          message: "Authorization token required",
        });
      }

      /**
       * --------------------------------------------------
       * 2. Create Supabase admin client
       * --------------------------------------------------
       */

      const supabase = getSupabaseAdmin();

      /**
       * --------------------------------------------------
       * 3. Verify Supabase user
       * --------------------------------------------------
       */

      const {
        data: { user },
        error: userError,
      } = await supabase.auth.getUser(token);

      if (userError || !user) {
        request.log.warn(
          {
            error: userError,
          },
          "Invalid Supabase session",
        );

        return reply.code(401).send({
          success: false,
          message: "Invalid or expired session",
        });
      }

      /**
       * --------------------------------------------------
       * 4. Find restaurant membership
       * --------------------------------------------------
       *
       * Actual table:
       *
       * restaurant_members
       *
       * Columns:
       * id
       * restaurant_id
       * user_id
       * role
       * is_active
       * created_at
       * updated_at
       */

      const { data: membership, error: membershipError } = await supabase
        .from("restaurant_members")
        .select(
          `
              id,
              restaurant_id,
              user_id,
              role,
              is_active
            `,
        )
        .eq("user_id", user.id)
        .eq("is_active", true)
        .order("created_at", {
          ascending: true,
        })
        .limit(1)
        .maybeSingle();

      if (membershipError) {
        request.log.error(
          {
            error: membershipError,
            userId: user.id,
          },
          "Failed to load restaurant membership",
        );

        return reply.code(500).send({
          success: false,
          message: "Unable to load restaurant membership",
        });
      }

      if (!membership) {
        return reply.code(404).send({
          success: false,
          message: "No restaurant is connected to this account",
        });
      }

      /**
       * --------------------------------------------------
       * 5. Load restaurant
       * --------------------------------------------------
       *
       * IMPORTANT:
       * This matches your actual restaurants table.
       *
       * There is NO:
       * - type
       * - owner_id
       * - plan
       * - subscription_status
       * - founding_position
       *
       * Your actual columns are:
       *
       * id
       * name
       * slug
       * phone
       * email
       * address
       * city
       * state
       * country
       * currency
       * timezone
       * logo_url
       * is_active
       * created_at
       * updated_at
       * created_by
       * founding_member
       */

      const { data: restaurant, error: restaurantError } = await supabase
        .from("restaurants")
        .select(
          `
              id,
              name,
              slug,
              phone,
              email,
              address,
              city,
              state,
              country,
              currency,
              timezone,
              logo_url,
              is_active,
              created_at,
              updated_at,
              created_by,
              founding_member
            `,
        )
        .eq("id", membership.restaurant_id)
        .maybeSingle();

      if (restaurantError) {
        request.log.error(
          {
            error: restaurantError,
            restaurantId: membership.restaurant_id,
            userId: user.id,
          },
          "Failed to load restaurant",
        );

        return reply.code(500).send({
          success: false,
          message: "Unable to load restaurant",
        });
      }

      if (!restaurant) {
        return reply.code(404).send({
          success: false,
          message: "Restaurant not found",
        });
      }

      /**
       * --------------------------------------------------
       * 6. Load the globally selected branch
       * --------------------------------------------------
       *
       * Dashboard is branch-scoped.
       *
       * The frontend sends:
       *
       *   GET /dashboard?branch_id=<BRANCH_ID>
       *
       * NEVER fall back to the first branch here.
       * Doing that makes Branch A's data appear while
       * Branch B is selected.
       */

      const requestedBranchId = getBranchIdFromQuery(request);

      request.log.info(
        {
          requestedBranchId,
          restaurantId: restaurant.id,
          userId: user.id,
        },
        "Loading dashboard for selected branch",
      );

      if (!requestedBranchId) {
        return reply.code(400).send({
          success: false,
          message: "branch_id is required for dashboard",
        });
      }

      const { data: branch, error: branchError } = await supabase
        .from("branches")
        .select(
          `
              id,
              restaurant_id,
              name,
              city,
              created_at
            `,
        )
        .eq("restaurant_id", restaurant.id)
        .eq("id", requestedBranchId)
        .eq("is_active", true)
        .maybeSingle();

      if (branchError) {
        request.log.error(
          {
            error: branchError,
            restaurantId: restaurant.id,
            requestedBranchId,
          },
          "Unable to load selected branch",
        );

        return reply.code(500).send({
          success: false,
          message: "Unable to load selected branch",
        });
      }

      if (!branch) {
        return reply.code(403).send({
          success: false,
          message: "Selected branch is not available for this restaurant",
        });
      }

      /**
       * --------------------------------------------------
       * 7. Load restaurant tables
       * --------------------------------------------------
       *
       * IMPORTANT:
       *
       * Your database has:
       *
       * restaurant_tables
       *
       * NOT:
       *
       * tables
       */

      let tableTotal = 0;
      let tableAvailable = 0;
      let tableOccupied = 0;
      let tableReserved = 0;
      let tableCleaning = 0;

      if (branch?.id) {
        const { data: tables, error: tablesError } = await supabase
          .from("restaurant_tables")
          .select(
            `
                id,
                branch_id,
                table_number,
                capacity,
                status
              `,
          )
          .eq("branch_id", branch.id);

        if (tablesError) {
          request.log.warn(
            {
              error: tablesError,
              branchId: branch.id,
            },
            "Unable to load restaurant tables",
          );
        } else {
          tableTotal = tables?.length ?? 0;

          for (const table of tables ?? []) {
            const status = String(table.status ?? "").toLowerCase();

            switch (status) {
              case "available":
                tableAvailable++;
                break;

              case "occupied":
                tableOccupied++;
                break;

              case "reserved":
                tableReserved++;
                break;

              case "cleaning":
                tableCleaning++;
                break;

              default:
                break;
            }
          }
        }
      }
      /**
       * --------------------------------------------------
       * 8. Today's orders and actual collected payments
       * --------------------------------------------------
       */

      const timezone = restaurant.timezone || "Asia/Kolkata";
      const { from, to } = getLocalDayRange(timezone);

      const todayOrders: any[] = [];
      const paidPayments: any[] = [];

      let orderOffset = 0;
      let ordersError: any = null;

      // Fetch all today's eligible orders, handling Supabase row limits.
      while (true) {
        const { data, error } = await supabase
          .from("orders")
          .select("id, total, created_at, order_type")
          .eq("restaurant_id", restaurant.id)
          .eq("branch_id", branch.id)
          .neq("status", "cancelled")
          .gte("created_at", from)
          .lte("created_at", to)
          .order("created_at", { ascending: true })
          .range(orderOffset, orderOffset + PAGE_SIZE - 1);

        if (error) {
          ordersError = error;
          break;
        }

        const rows = data ?? [];
        todayOrders.push(...rows);

        if (rows.length < PAGE_SIZE) break;

        orderOffset += PAGE_SIZE;
      }

      if (ordersError) {
        request.log.error(
          { error: ordersError, branchId: branch.id },
          "Unable to load today's dashboard orders",
        );

        return reply.code(500).send({
          success: false,
          message: "Unable to load today's orders",
        });
      }

      // Payments are selected by paid_at, not order creation time.
      // This includes payments received today for older orders.
      let paymentOffset = 0;
      let paymentsError: any = null;

      while (true) {
        const { data, error } = await supabase
          .from("payments")
          .select("id, order_id, amount, method, paid_at")
          .eq("status", "paid")
          .gte("paid_at", from)
          .lte("paid_at", to)
          .order("paid_at", { ascending: true })
          .range(paymentOffset, paymentOffset + PAGE_SIZE - 1);

        if (error) {
          paymentsError = error;
          break;
        }

        const rows = data ?? [];
        paidPayments.push(...rows);

        if (rows.length < PAGE_SIZE) break;

        paymentOffset += PAGE_SIZE;
      }

      if (paymentsError) {
        request.log.error(
          { error: paymentsError, branchId: branch.id },
          "Unable to load today's dashboard payments",
        );

        return reply.code(500).send({
          success: false,
          message: "Unable to load payment information",
        });
      }

      // Verify that today's payments belong to this restaurant and branch.
      // Payments are linked to orders through order_id.
      const paymentOrderIds = [
        ...new Set(
          paidPayments
            .map((payment) => String(payment.order_id))
            .filter(Boolean),
        ),
      ];

      const paymentOrders = new Map<string, any>();

      for (
        let offset = 0;
        offset < paymentOrderIds.length;
        offset += IN_FILTER_SIZE
      ) {
        const ids = paymentOrderIds.slice(offset, offset + IN_FILTER_SIZE);

        let pageOffset = 0;

        while (true) {
          const { data, error } = await supabase
            .from("orders")
            .select("id, branch_id, restaurant_id, order_type")
            .eq("restaurant_id", restaurant.id)
            .eq("branch_id", branch.id)
            .in("id", ids)
            .range(pageOffset, pageOffset + PAGE_SIZE - 1);

          if (error) {
            request.log.error(
              { error, branchId: branch.id },
              "Unable to verify dashboard payment orders",
            );

            return reply.code(500).send({
              success: false,
              message: "Unable to verify payment orders",
            });
          }

          const rows = data ?? [];

          for (const order of rows) {
            paymentOrders.set(String(order.id), order);
          }

          if (rows.length < PAGE_SIZE) break;

          pageOffset += PAGE_SIZE;
        }
      }

      const branchPayments = paidPayments.filter((payment) =>
        paymentOrders.has(String(payment.order_id)),
      );

      // Actual collected revenue.
      const collectedSales = roundMoney(
        branchPayments.reduce(
          (sum, payment) => sum + Number(payment.amount ?? 0),
          0,
        ),
      );

      const paymentCount = branchPayments.length;

      const averageCollectedPayment =
        paymentCount > 0 ? collectedSales / paymentCount : 0;

      // Actual payment method totals.
      const paymentMap = new Map<
        string,
        { method: string; amount: number; count: number }
      >();

      for (const payment of branchPayments) {
        const method = ["cash", "card", "upi", "other"].includes(
          String(payment.method).toLowerCase(),
        )
          ? String(payment.method).toLowerCase()
          : "other";

        const existing = paymentMap.get(method);

        if (existing) {
          existing.amount += Number(payment.amount ?? 0);
          existing.count += 1;
        } else {
          paymentMap.set(method, {
            method,
            amount: Number(payment.amount ?? 0),
            count: 1,
          });
        }
      }

      const paymentBreakdown = [...paymentMap.values()].map((item) => ({
        ...item,
        amount: roundMoney(item.amount),
      }));

      // Actual hourly collected revenue, based on payment time.
      const hourlyMap = new Map<
        number,
        { hour: number; amount: number; payments: number }
      >();

      for (const payment of branchPayments) {
        if (!payment.paid_at) continue;

        const hour = getLocalHour(payment.paid_at, timezone);
        const existing = hourlyMap.get(hour);

        if (existing) {
          existing.amount += Number(payment.amount ?? 0);
          existing.payments += 1;
        } else {
          hourlyMap.set(hour, {
            hour,
            amount: Number(payment.amount ?? 0),
            payments: 1,
          });
        }
      }

      const hourlySales = [...hourlyMap.values()]
        .sort((a, b) => a.hour - b.hour)
        .map((item) => ({
          ...item,
          amount: roundMoney(item.amount),
        }));

      // Actual order channels.
      const channelMap = new Map<string, number>();

      for (const order of todayOrders) {
        const type = String(order.order_type ?? "other");

        channelMap.set(type, (channelMap.get(type) ?? 0) + 1);
      }

      const channels = [...channelMap.entries()].map(([type, count]) => ({
        type,
        orders: count,
      }));

      // Preserve the existing order count and average order-value semantics.
      const orders = todayOrders.length;

      const orderValue = todayOrders.reduce(
        (sum, order) => sum + Number(order.total ?? 0),
        0,
      );

      const averageOrder = orders > 0 ? orderValue / orders : 0;

      // Dashboard sales now means actual collected revenue.
      const sales = collectedSales;

      /**
       * --------------------------------------------------
       * 9. Dashboard calculations
       * --------------------------------------------------
       */



      const tableOccupancy =
        tableTotal > 0 ? Math.round((tableOccupied / tableTotal) * 100) : 0;

      /**
       * --------------------------------------------------
       * 10. Return dashboard
       * --------------------------------------------------
       */

      return reply.send({
        success: true,

        user: {
          id: user.id,
          email: user.email ?? null,
          phone: user.phone ?? null,

          name:
            user.user_metadata?.name ?? user.user_metadata?.full_name ?? null,
        },

        restaurant: {
          id: restaurant.id,
          name: restaurant.name,
          slug: restaurant.slug,

          phone: restaurant.phone ?? null,

          email: restaurant.email ?? null,

          address: restaurant.address ?? null,

          city: restaurant.city ?? null,

          state: restaurant.state ?? null,

          country: restaurant.country ?? null,

          currency: restaurant.currency,

          timezone: restaurant.timezone,

          logoUrl: restaurant.logo_url ?? null,

          isActive: restaurant.is_active,

          createdAt: restaurant.created_at,
        },

        membership: {
          id: membership.id,
          role: membership.role,
          isActive: membership.is_active,
        },

        requestedBranchId,

        branch: {
          id: branch.id,
          name: branch.name,
          city: branch.city ?? null,
        },

        stats: {
          sales,
          orders,
          averageOrder,
          tableOccupancy,
        },
        financials: {
          collectedSales,
          paymentCount,
          averageCollectedPayment: roundMoney(averageCollectedPayment),

          payments: paymentBreakdown,

          channels,

          hourlySales,
        },

        tables: {
          total: tableTotal,
          available: tableAvailable,
          occupied: tableOccupied,
          reserved: tableReserved,
          cleaning: tableCleaning,
        },
      });
    } catch (error) {
      request.log.error(error, "Dashboard API error");

      return reply.code(500).send({
        success: false,
        message: "Internal server error",
      });
    }
  });
}
