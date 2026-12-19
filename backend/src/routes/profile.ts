
import type { FastifyInstance, FastifyRequest } from "fastify";
import { createClient } from "@supabase/supabase-js";
import { env } from "../config/env.js";

const supabaseAdmin = createClient(
  env.supabaseUrl,
  env.supabaseServiceRoleKey,
  {
    auth: {
      autoRefreshToken: false,
      persistSession: false,
    },
  },
);

type RestaurantMembership = {
  restaurant_id: string;
  restaurant_name: string;
  role: string;
  is_active: boolean;
  created_at: string;
  restaurant_created_at: string | null;
};

type MembershipType =
  | "founding_member"
  | "restaurant_employee"
  | "standard_member";

const PROFILE_COLUMNS =
  "id, full_name, email, phone, avatar_url, job_title, is_founder, notification_preferences, created_at, updated_at";

function getBearerToken(request: FastifyRequest): string | null {
  const authorization = request.headers.authorization;
  const match = authorization?.match(/^Bearer\s+(.+)$/i);

  return match?.[1] ?? null;
}

async function getAuthenticatedUser(request: FastifyRequest) {
  const token = getBearerToken(request);

  if (!token) return null;

  const { data, error } = await supabaseAdmin.auth.getUser(token);

  if (error || !data.user) return null;

  return data.user;
}

function cleanString(value: unknown): string | undefined {
  if (typeof value !== "string") return undefined;
  return value.trim();
}

function splitName(fullName: string) {
  const parts = fullName.trim().split(/\s+/).filter(Boolean);

  return {
    first_name: parts[0] ?? "",
    last_name: parts.slice(1).join(" "),
  };
}

async function getRestaurantMemberships(
  userId: string,
): Promise<RestaurantMembership[]> {
  const { data: memberships, error } = await supabaseAdmin
    .from("restaurant_members")
    .select("restaurant_id, role, is_active, created_at")
    .eq("user_id", userId)
    .eq("is_active", true);

  if (error) throw error;

  if (!memberships?.length) return [];

  const restaurantIds = [
    ...new Set(memberships.map((membership) => membership.restaurant_id)),
  ];

  const { data: restaurants, error: restaurantError } =
    await supabaseAdmin
      .from("restaurants")
      .select("id, name, created_at")
      .in("id", restaurantIds);

  if (restaurantError) throw restaurantError;

  const restaurantMap = new Map(
    (restaurants ?? []).map((restaurant) => [
      restaurant.id,
      {
        name: restaurant.name,
        created_at: restaurant.created_at,
      },
    ]),
  );

  return memberships.map((membership) => {
    const restaurant = restaurantMap.get(membership.restaurant_id);

    return {
      restaurant_id: membership.restaurant_id,
      restaurant_name: restaurant?.name ?? "Restaurant",
      role: membership.role,
      is_active: membership.is_active,
      created_at: membership.created_at,
      restaurant_created_at: restaurant?.created_at ?? null,
    };
  });
}

function formatProfile(
  profile: any,
  email: string | null,
  restaurantMemberships: RestaurantMembership[],
) {
  const name = splitName(profile.full_name ?? "");
  const isFounder = profile.is_founder === true;

  const membershipType: MembershipType = isFounder
    ? "founding_member"
    : restaurantMemberships.length > 0
      ? "restaurant_employee"
      : "standard_member";

  const visibleMemberships = restaurantMemberships.map(
    ({ restaurant_created_at, created_at, ...membership }) => ({
      ...membership,

      ...(isFounder
        ? { software_started_at: restaurant_created_at }
        : membershipType === "restaurant_employee"
          ? { joined_at: created_at }
          : {}),
    }),
  );

  return {
    id: profile.id,
    first_name: name.first_name,
    last_name: name.last_name,
    full_name: profile.full_name,
    email: email ?? profile.email ?? "",
    phone: profile.phone ?? "",
    avatar_url: profile.avatar_url ?? null,
    job_title: profile.job_title ?? "",
    is_founder: isFounder,
    membership_type: membershipType,
    restaurant_memberships: visibleMemberships,
    notification_preferences:
      profile.notification_preferences ?? {
        email_notifications: true,
        order_alerts: true,
      },
    created_at: profile.created_at,
    updated_at: profile.updated_at,
  };
}

export async function profileRoutes(app: FastifyInstance) {
  // GET /api/v1/profile
  app.get("/profile", async (request, reply) => {
    try {
      const user = await getAuthenticatedUser(request);

      if (!user) {
        return reply.code(401).send({
          success: false,
          message: "Unauthorized. Please sign in again.",
        });
      }

      let { data: profile, error } = await supabaseAdmin
        .from("profiles")
        .select(PROFILE_COLUMNS)
        .eq("id", user.id)
        .maybeSingle();

      if (error) {
        request.log.error(error);

        return reply.code(500).send({
          success: false,
          message: "Unable to load your profile.",
        });
      }

      if (!profile) {
        const fullName =
          cleanString(user.user_metadata?.full_name) ??
          cleanString(user.user_metadata?.name) ??
          user.email?.split("@")[0] ??
          "User";

        const { data: createdProfile, error: createError } =
          await supabaseAdmin
            .from("profiles")
            .insert({
              id: user.id,
              full_name: fullName,
              email: user.email ?? null,
              phone: user.phone ?? null,
            })
            .select(PROFILE_COLUMNS)
            .single();

        if (createError || !createdProfile) {
          request.log.error(createError);

          return reply.code(500).send({
            success: false,
            message: "Unable to initialize your profile.",
          });
        }

        profile = createdProfile;
      }

      const restaurantMemberships = await getRestaurantMemberships(user.id);

      return reply.send({
        success: true,
        data: formatProfile(
          profile,
          user.email ?? null,
          restaurantMemberships,
        ),
      });
    } catch (error) {
      request.log.error(error);

      return reply.code(500).send({
        success: false,
        message: "Unable to load your profile.",
      });
    }
  });

  // PATCH /api/v1/profile
  // Profile information is read-only. Password changes use Supabase Auth.
  app.patch("/profile", async (request, reply) => {
    const user = await getAuthenticatedUser(request);

    if (!user) {
      return reply.code(401).send({
        success: false,
        message: "Unauthorized. Please sign in again.",
      });
    }

    return reply.code(403).send({
      success: false,
      message:
        "Profile details cannot be edited. Use account security to change your password.",
    });
  });
}
