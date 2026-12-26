import type { FastifyInstance, FastifyRequest } from "fastify";
import { createClient } from "@supabase/supabase-js";
import { env } from "../config/env.js";

const PAGE_SIZE = 1000;
const IN_FILTER_SIZE = 500;

type CloseBody = {
  branch_id?: string;
  shift?: string;
  counted_cash?: number | null;
};

function getSupabase() {
  return createClient(env.supabaseUrl, env.supabaseServiceRoleKey, {
    auth: {
      autoRefreshToken: false,
      persistSession: false,
    },
  });
}

function getBearerToken(authorization?: string) {
  if (!authorization?.startsWith("Bearer ")) return null;
  return authorization.slice(7).trim() || null;
}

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
    businessDate: `${values.year}-${values.month}-${values.day}`,
  };
}

function formatReport(row: any) {
  return {
    ...row.snapshot,
    id: row.id,
    number: row.report_number,
    businessDate: row.business_date,
    shift: row.shift,
    generatedAt: row.closed_at,
    closedBy: row.snapshot?.closedBy ?? "Unknown",
  };
}

export async function shiftsRoutes(app: FastifyInstance) {
  app.get("/shifts/report", async (request, reply) => {
    try {
      const token = getBearerToken(request.headers.authorization);
      if (!token) {
        return reply.code(401).send({
          success: false,
          message: "Authorization token required",
        });
      }

      const query = request.query as { branch_id?: string };
      const branchId = query.branch_id?.trim();

      if (!branchId) {
        return reply.code(400).send({
          success: false,
          message: "branch_id is required",
        });
      }

      const supabase = getSupabase();

      const {
        data: { user },
        error: authError,
      } = await supabase.auth.getUser(token);

      if (authError || !user) {
        return reply.code(401).send({
          success: false,
          message: "Invalid or expired session",
        });
      }

      const { data: branch, error: branchError } = await supabase
        .from("branches")
        .select("id, restaurant_id, is_active")
        .eq("id", branchId)
        .maybeSingle();

      if (branchError) {
        request.log.error({ error: branchError }, "Unable to load report branch");
        return reply.code(500).send({
          success: false,
          message: "Unable to verify selected branch",
        });
      }

      if (!branch || !branch.is_active) {
        return reply.code(404).send({
          success: false,
          message: "Selected branch was not found or is inactive",
        });
      }

      const { data: membership, error: membershipError } = await supabase
        .from("restaurant_members")
        .select("id, role")
        .eq("user_id", user.id)
        .eq("restaurant_id", branch.restaurant_id)
        .eq("is_active", true)
        .maybeSingle();

      if (membershipError) {
        request.log.error(
          { error: membershipError },
          "Unable to verify report membership",
        );
        return reply.code(500).send({
          success: false,
          message: "Unable to verify restaurant membership",
        });
      }

      if (!membership) {
        return reply.code(403).send({
          success: false,
          message: "You do not have access to this restaurant",
        });
      }

      const role = String(membership.role ?? "").toLowerCase();

      if (!["owner", "restaurant_admin", "admin"].includes(role)) {
        return reply.code(403).send({
          success: false,
          message: "Your restaurant role is not allowed to view this report",
        });
      }

      const { data: restaurant, error: restaurantError } = await supabase
        .from("restaurants")
        .select("id, timezone")
        .eq("id", branch.restaurant_id)
        .maybeSingle();

      if (restaurantError || !restaurant) {
        request.log.error(
          { error: restaurantError },
          "Unable to load report restaurant",
        );
        return reply.code(500).send({
          success: false,
          message: "Unable to load restaurant information",
        });
      }

      const timezone = restaurant.timezone || "Asia/Kolkata";
      const { businessDate } = getLocalDayRange(timezone);

      const { data: existing, error: reportError } = await supabase
        .from("z_reports")
        .select("id, report_number, business_date, shift, snapshot, closed_at")
        .eq("restaurant_id", restaurant.id)
        .eq("branch_id", branch.id)
        .eq("business_date", businessDate)
        .eq("shift", "All Day")
        .maybeSingle();

      if (reportError) {
        request.log.error(
          { error: reportError },
          "Unable to retrieve existing Z-Report",
        );
        return reply.code(500).send({
          success: false,
          message: "Unable to retrieve existing Z-Report",
        });
      }

      return reply.send({
        success: true,
        report: existing ? formatReport(existing) : null,
      });
    } catch (error) {
      request.log.error({ error }, "Unexpected error retrieving Z-Report");
      return reply.code(500).send({
        success: false,
        message: "Unable to retrieve Z-Report",
      });
    }
  });
}
