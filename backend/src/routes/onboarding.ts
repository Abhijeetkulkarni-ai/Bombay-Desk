import type {
  FastifyInstance,
  FastifyRequest,
  FastifyReply,
} from "fastify";

import { createClient } from "@supabase/supabase-js";

import { env } from "../config/env.js";

/* -------------------------------------------------------------------------- */
/* SUPABASE ADMIN                                                             */
/* -------------------------------------------------------------------------- */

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

/* -------------------------------------------------------------------------- */
/* TYPES                                                                      */
/* -------------------------------------------------------------------------- */

type TableInput = {
  name?: string;
  number?: number;
  capacity?: number;
  section?: string;
};

type MenuItemInput = {
  name?: string;
  price?: number;
  category?: string;
  description?: string;
  tax?: number;
  type?: string;
  available?: boolean;
};

type StaffInput = {
  name?: string;
  email?: string;
  phone?: string;
  role?: string;
};

type OnboardingBody = {
  restaurant?: {
    name?: string;
    type?: string;
    phone?: string;
    email?: string;
  };

  location?: {
    address?: string;
    city?: string;
    state?: string;
    pincode?: string;
    country?: string;
  };

  business?: {
    gstEnabled?: boolean;
    gstNumber?: string;
    currency?: string;
    timezone?: string;
  };

  tables?: TableInput[];

  menuItems?: MenuItemInput[];

  staff?: StaffInput[];
};

/* -------------------------------------------------------------------------- */
/* HELPERS                                                                    */
/* -------------------------------------------------------------------------- */

function getBearerToken(
  request: FastifyRequest,
): string | null {
  const authorization =
    request.headers.authorization;

  if (!authorization) {
    return null;
  }

  const match =
    authorization.match(
      /^Bearer\s+(.+)$/i,
    );

  return match?.[1] ?? null;
}

async function getUser(
  request: FastifyRequest,
) {
  const token =
    getBearerToken(request);

  if (!token) {
    return null;
  }

  const {
    data,
    error,
  } =
    await supabaseAdmin.auth.getUser(
      token,
    );

  if (error || !data.user) {
    return null;
  }

  return data.user;
}

function stringValue(
  value: unknown,
): string | null {
  if (
    typeof value !== "string"
  ) {
    return null;
  }

  const result =
    value.trim();

  return result.length > 0
    ? result
    : null;
}

function numberValue(
  value: unknown,
  fallback: number,
): number {
  const result =
    Number(value);

  if (
    !Number.isFinite(result) ||
    result < 0
  ) {
    return fallback;
  }

  return result;
}

function integerValue(
  value: unknown,
  fallback: number,
): number {
  const result =
    Math.floor(
      Number(value),
    );

  if (
    !Number.isFinite(result) ||
    result < 1
  ) {
    return fallback;
  }

  return result;
}

function createSlug(
  name: string,
): string {
  const base =
    name
      .toLowerCase()
      .trim()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-+|-+$/g, "")
      .slice(0, 60) ||
    "restaurant";

  return `${base}-${crypto
    .randomUUID()
    .slice(0, 8)}`;
}

/* -------------------------------------------------------------------------- */
/* ROUTES                                                                     */
/* -------------------------------------------------------------------------- */

export async function onboardingRoutes(
  app: FastifyInstance,
) {
  app.post(
    "/onboarding",
    async (
      request: FastifyRequest<{
        Body: OnboardingBody;
      }>,
      reply: FastifyReply,
    ) => {
      const body =
        request.body ?? {};

      /* -------------------------------------------------------------------- */
      /* AUTH                                                                 */
      /* -------------------------------------------------------------------- */

      const user =
        await getUser(request);

      if (!user) {
        return reply
          .code(401)
          .send({
            success: false,
            message:
              "Unauthorized. Please sign in again.",
          });
      }

      /* -------------------------------------------------------------------- */
      /* RESTAURANT VALIDATION                                                */
      /* -------------------------------------------------------------------- */

      const restaurantName =
        stringValue(
          body.restaurant?.name,
        );

      if (!restaurantName) {
        return reply
          .code(400)
          .send({
            success: false,
            message:
              "Restaurant name is required.",
          });
      }

      /* -------------------------------------------------------------------- */
      /* CHECK EXISTING MEMBERSHIP                                            */
      /* -------------------------------------------------------------------- */

      const {
        data: existingMembership,
        error:
          membershipCheckError,
      } =
        await supabaseAdmin
          .from(
            "restaurant_members",
          )
          .select(
            "id, restaurant_id, role, is_active",
          )
          .eq(
            "user_id",
            user.id,
          )
          .eq(
            "is_active",
            true,
          )
          .limit(1)
          .maybeSingle();

      if (
        membershipCheckError
      ) {
        request.log.error(
          membershipCheckError,
        );

        return reply
          .code(500)
          .send({
            success: false,
            message:
              "Unable to check restaurant membership.",
          });
      }

      if (
        existingMembership
      ) {
        return reply.send({
          success: true,
          alreadyExists: true,
          restaurantId:
            existingMembership.restaurant_id,
          message:
            "Restaurant already exists for this account.",
        });
      }

      /* -------------------------------------------------------------------- */
      /* PROFILE                                                              */
      /* -------------------------------------------------------------------- */

      const profileName =
        stringValue(
          user.user_metadata
            ?.full_name,
        ) ??
        stringValue(
          user.user_metadata?.name,
        ) ??
        user.email?.split(
          "@",
        )[0] ??
        "Owner";

      const {
        error: profileError,
      } =
        await supabaseAdmin
          .from("profiles")
          .upsert(
            {
              id: user.id,
              full_name:
                profileName,
              email:
                user.email ?? null,
              phone:
                stringValue(
                  body.restaurant
                    ?.phone,
                ) ??
                user.phone ??
                null,
            },
            {
              onConflict: "id",
            },
          );

      if (profileError) {
        request.log.error(
          profileError,
        );

        return reply
          .code(500)
          .send({
            success: false,
            message:
              "Unable to create your profile.",
          });
      }

      /* -------------------------------------------------------------------- */
      /* LOCATION / BUSINESS                                                 */
      /* -------------------------------------------------------------------- */

      const phone =
        stringValue(
          body.restaurant?.phone,
        );

      const email =
        stringValue(
          body.restaurant?.email,
        ) ??
        user.email ??
        null;

      const address =
        stringValue(
          body.location?.address,
        );

      const city =
        stringValue(
          body.location?.city,
        );

      const state =
        stringValue(
          body.location?.state,
        );

      const pincode =
        stringValue(
          body.location?.pincode,
        );

      const country =
        stringValue(
          body.location?.country,
        ) ??
        "India";

      const currency =
        stringValue(
          body.business?.currency,
        ) ??
        "INR";

      const timezone =
        stringValue(
          body.business?.timezone,
        ) ??
        "Asia/Kolkata";

      /* -------------------------------------------------------------------- */
      /* CREATE RESTAURANT                                                    */
      /* -------------------------------------------------------------------- */

      const slug =
        createSlug(
          restaurantName,
        );

      const {
        data: restaurant,
        error:
          restaurantError,
      } =
        await supabaseAdmin
          .from("restaurants")
          .insert({
            name:
              restaurantName,

            slug,

            phone,

            email,

            address,

            city,

            state,

            country,

            currency,

            timezone,

            is_active: true,

            created_by:
              user.id,

            founding_member:
              user.id,
          })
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
              is_active,
              created_by,
              founding_member
            `,
          )
          .single();

      if (
        restaurantError ||
        !restaurant
      ) {
        request.log.error(
          restaurantError,
        );

        return reply
          .code(500)
          .send({
            success: false,
            message:
              restaurantError?.message ??
              "Unable to create restaurant.",
          });
      }

      /* -------------------------------------------------------------------- */
      /* CREATE RESTAURANT OWNER MEMBERSHIP                                  */
      /* -------------------------------------------------------------------- */

      const {
        data: membership,
        error:
          membershipError,
      } =
        await supabaseAdmin
          .from(
            "restaurant_members",
          )
          .insert({
            restaurant_id:
              restaurant.id,

            user_id:
              user.id,

            role: "owner",

            is_active: true,
          })
          .select(
            `
              id,
              restaurant_id,
              user_id,
              role,
              is_active
            `,
          )
          .single();

      if (
        membershipError ||
        !membership
      ) {
        request.log.error(
          membershipError,
        );

        return reply
          .code(500)
          .send({
            success: false,
            message:
              membershipError?.message ??
              "Unable to create owner membership.",
          });
      }

      /* -------------------------------------------------------------------- */
      /* CREATE MAIN BRANCH                                                   */
      /* -------------------------------------------------------------------- */

      /*
       * There is no is_main column in branches.
       *
       * The first branch created during onboarding
       * is therefore the restaurant's Main Branch.
       */

      const {
        data: branch,
        error:
          branchError,
      } =
        await supabaseAdmin
          .from("branches")
          .insert({
            restaurant_id:
              restaurant.id,

            name:
              "Main Branch",

            code:
              "MAIN",

            phone,

            address,

            city,

            state,

            pincode,

            is_active: true,
          })
          .select(
            `
              id,
              restaurant_id,
              name,
              code,
              phone,
              address,
              city,
              state,
              pincode,
              is_active,
              created_at,
              updated_at
            `,
          )
          .single();

      if (
        branchError ||
        !branch
      ) {
        request.log.error(
          branchError,
        );

        return reply
          .code(500)
          .send({
            success: false,
            message:
              branchError?.message ??
              "Unable to create Main Branch.",
          });
      }

      /* -------------------------------------------------------------------- */
      /* ADD OWNER TO MAIN BRANCH                                             */
      /* -------------------------------------------------------------------- */

      const {
        error:
          branchMemberError,
      } =
        await supabaseAdmin
          .from("branch_members")
          .insert({
            branch_id:
              branch.id,

            user_id:
              user.id,
          });

      if (
        branchMemberError
      ) {
        request.log.error(
          branchMemberError,
        );

        return reply
          .code(500)
          .send({
            success: false,
            message:
              branchMemberError.message,
          });
      }

      /* -------------------------------------------------------------------- */
      /* TABLES                                                               */
      /* -------------------------------------------------------------------- */

      const tables =
        Array.isArray(
          body.tables,
        )
          ? body.tables
          : [];

      const tableRows =
        tables
          .map(
            (
              table,
              index,
            ) => {
              const suppliedName =
                stringValue(
                  table.name,
                );

              const number =
                table.number ??
                index + 1;

              return {
                branch_id:
                  branch.id,

                table_number:
                  suppliedName ??
                  String(number),

                capacity:
                  integerValue(
                    table.capacity,
                    4,
                  ),

                status:
                  "available",
              };
            },
          )
          .filter(
            (table) =>
              Boolean(
                table.table_number,
              ),
          );

      let createdTables: unknown[] =
        [];

      if (
        tableRows.length > 0
      ) {
        const {
          data,
          error:
            tablesError,
        } =
          await supabaseAdmin
            .from(
              "restaurant_tables",
            )
            .insert(
              tableRows,
            )
            .select(
              `
                id,
                branch_id,
                table_number,
                capacity,
                status,
                created_at,
                updated_at
              `,
            );

        if (tablesError) {
          request.log.error(
            tablesError,
          );

          return reply
            .code(500)
            .send({
              success: false,
              message:
                tablesError.message,
            });
        }

        createdTables =
          data ?? [];
      }

      /* -------------------------------------------------------------------- */
      /* MENU                                                                 */
      /* -------------------------------------------------------------------- */

      const menuItems =
        Array.isArray(
          body.menuItems,
        )
          ? body.menuItems.filter(
              (item) =>
                Boolean(
                  stringValue(
                    item.name,
                  ),
                ),
            )
          : [];

      /* -------------------------------------------------------------------- */
      /* UNIQUE CATEGORIES                                                    */
      /* -------------------------------------------------------------------- */

      const categoryNames =
        Array.from(
          new Set(
            menuItems
              .map(
                (item) =>
                  stringValue(
                    item.category,
                  ),
              )
              .filter(
                (
                  category,
                ): category is string =>
                  Boolean(category),
              ),
          ),
        );

      const categoryMap =
        new Map<
          string,
          string
        >();

      let createdCategories:
        unknown[] = [];

      if (
        categoryNames.length > 0
      ) {
        const {
          data,
          error:
            categoriesError,
        } =
          await supabaseAdmin
            .from(
              "menu_categories",
            )
            .insert(
              categoryNames.map(
                (
                  category,
                  index,
                ) => ({
                  restaurant_id:
                    restaurant.id,

                  name:
                    category,

                  description:
                    null,

                  sort_order:
                    index,

                  is_active:
                    true,
                }),
              ),
            )
            .select(
              `
                id,
                restaurant_id,
                name,
                description,
                sort_order,
                is_active,
                created_at,
                updated_at
              `,
            );

        if (
          categoriesError
        ) {
          request.log.error(
            categoriesError,
          );

          return reply
            .code(500)
            .send({
              success: false,
              message:
                categoriesError.message,
            });
        }

        createdCategories =
          data ?? [];

        for (
          const category of
            data ?? []
        ) {
          categoryMap.set(
            category.name
              .trim()
              .toLowerCase(),
            category.id,
          );
        }
      }

      /* -------------------------------------------------------------------- */
      /* MENU ITEMS                                                           */
      /* -------------------------------------------------------------------- */

      let createdMenuItems:
        unknown[] = [];

      if (
        menuItems.length > 0
      ) {
        /*
         * Do NOT send `type` here.
         *
         * Your database has:
         *
         * item_type public.menu_item_type
         *
         * and its default is `veg`.
         *
         * Therefore PostgreSQL safely applies
         * the database default.
         */

        const menuRows =
          menuItems.map(
            (
              item,
              index,
            ) => {
              const categoryName =
                stringValue(
                  item.category,
                );

              const categoryId =
                categoryName
                  ? categoryMap.get(
                      categoryName
                        .toLowerCase(),
                    ) ??
                    null
                  : null;

              return {
                restaurant_id:
                  restaurant.id,

                category_id:
                  categoryId,

                name:
                  stringValue(
                    item.name,
                  )!,

                description:
                  stringValue(
                    item.description,
                  ),

                price:
                  numberValue(
                    item.price,
                    0,
                  ),

                tax_rate:
                  numberValue(
                    item.tax,
                    5,
                  ),

                is_available:
                  item.available ??
                  true,

                is_popular:
                  false,

                sort_order:
                  index,
              };
            },
          );

        const {
          data,
          error:
            menuItemsError,
        } =
          await supabaseAdmin
            .from(
              "menu_items",
            )
            .insert(
              menuRows,
            )
            .select(
              `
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
              `,
            );

        if (
          menuItemsError
        ) {
          request.log.error(
            menuItemsError,
          );

          return reply
            .code(500)
            .send({
              success: false,
              message:
                menuItemsError.message,
            });
        }

        createdMenuItems =
          data ?? [];
      }

      /* -------------------------------------------------------------------- */
      /* STAFF                                                                */
      /* -------------------------------------------------------------------- */

      /*
       * No staff table was provided in your schema.
       *
       * Therefore staff are not inserted into the
       * database yet.
       */

      const staff =
        Array.isArray(
          body.staff,
        )
          ? body.staff
          : [];

      /* -------------------------------------------------------------------- */
      /* SUCCESS                                                              */
      /* -------------------------------------------------------------------- */

      return reply
        .code(201)
        .send({
          success: true,

          message:
            "Restaurant onboarding completed successfully.",

          restaurant: {
            id:
              restaurant.id,

            name:
              restaurant.name,

            slug:
              restaurant.slug,

            phone:
              restaurant.phone,

            email:
              restaurant.email,

            address:
              restaurant.address,

            city:
              restaurant.city,

            state:
              restaurant.state,

            country:
              restaurant.country,

            currency:
              restaurant.currency,

            timezone:
              restaurant.timezone,

            isActive:
              restaurant.is_active,
          },

          membership: {
            id:
              membership.id,

            role:
              membership.role,

            isActive:
              membership.is_active,
          },

          branch: {
            id:
              branch.id,

            name:
              branch.name,

            code:
              branch.code,

            phone:
              branch.phone,

            address:
              branch.address,

            city:
              branch.city,

            state:
              branch.state,

            pincode:
              branch.pincode,

            isActive:
              branch.is_active,
          },

          created: {
            tables:
              createdTables.length,

            menuCategories:
              createdCategories.length,

            menuItems:
              createdMenuItems.length,

            staff:
              staff.length,
          },
        });
    },
  );
}
