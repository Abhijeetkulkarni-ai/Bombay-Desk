import type { FastifyInstance, FastifyRequest } from "fastify";
import { createClient } from "@supabase/supabase-js";
import { env } from "../config/env.js";
import { getRedis } from "../config/redis.js";
const db = createClient(env.supabaseUrl, env.supabaseServiceRoleKey, {
  auth: { autoRefreshToken: false, persistSession: false },
});

const auth = () =>
  createClient(env.supabaseUrl, env.supabaseServiceRoleKey, {
    auth: { autoRefreshToken: false, persistSession: false },
  });

async function userFrom(request: FastifyRequest) {
  const [scheme, token] =
    request.headers.authorization?.trim().split(/\s+/) ?? [];

  if (scheme?.toLowerCase() !== "bearer" || !token) {
    throw new Error("Authorization token required");
  }

  const {
    data: { user },
    error,
  } = await auth().auth.getUser(token);

  if (error || !user) {
    throw new Error(error?.message ?? "Invalid or expired session");
  }

  return user;
}

async function restaurantFor(userId: string) {
  const { data: member, error: me } = await db
    .from("restaurant_members")
    .select("id,restaurant_id,role,is_active")
    .eq("user_id", userId)
    .eq("is_active", true)
    .order("id", { ascending: true })
    .limit(1)
    .maybeSingle();

  if (me) throw new Error(me.message);
  if (!member) {
    throw new Error("No active restaurant is connected to this account");
  }

  const { data: restaurant, error } = await db
    .from("restaurants")
    .select("id,name,currency,timezone")
    .eq("id", member.restaurant_id)
    .eq("is_active", true)
    .maybeSingle();

  if (error) throw new Error(error.message);
  if (!restaurant) throw new Error("Restaurant not found");

  return { member, restaurant };
}

async function branchFor(branchId: string, restaurantId: string) {
  const { data, error } = await db
    .from("branches")
    .select("id,restaurant_id,name,code,is_active")
    .eq("id", branchId)
    .eq("restaurant_id", restaurantId)
    .eq("is_active", true)
    .maybeSingle();

  if (error) throw new Error(error.message);
  if (!data) throw new Error("Invalid or inactive branch");

  return data;
}

const str = (v: unknown) =>
  typeof v === "string" && v.trim() ? v.trim() : null;

const typeOf = (v: unknown): "veg" | "non_veg" =>
  v === "non_veg" || v === "Non-Veg" || v === "non-veg" || v === "nonveg"
    ? "non_veg"
    : "veg";

const itemSelect = `
  id,
  restaurant_id,
  branch_id,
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
  updated_at,
  category:menu_categories(
    id,
    restaurant_id,
    branch_id,
    name,
    description,
    sort_order,
    is_active,
    created_at,
    updated_at
  )
`;

function statusFor(error: unknown) {
  const message = error instanceof Error ? error.message : String(error ?? "");
  return /Authorization|session|Invalid or expired/i.test(message) ? 401 : 500;
}
const MENU_CACHE_TTL = 60;

function menuCacheKey(restaurantId: string, branchId: string) {
  return `menu:${restaurantId}:${branchId}`;
}

async function invalidateMenuCache(
  restaurantId: string,
  branchId: string,
  request: FastifyRequest,
) {
  try {
    const redis = await getRedis();

    if (redis) {
      await redis.del(menuCacheKey(restaurantId, branchId));
    }
  } catch (error) {
    request.log.warn({ err: error }, "Menu cache invalidation failed");
  }
}
export async function menuRoutes(app: FastifyInstance) {
  /* ---------------------------------------------------------------------- */
  /* GET MENU                                                               */
  /* ---------------------------------------------------------------------- */

  app.get("/menu", async (request, reply) => {
    try {
      const user = await userFrom(request);
      const { restaurant } = await restaurantFor(user.id);

      const query = request.query as { branch_id?: string };
      const branchId = query.branch_id?.trim();

      if (!branchId) {
        return reply.code(400).send({
          success: false,
          message: "branch_id is required",
        });
      }

      // Always validate branch access before reading the cache.
      const branch = await branchFor(branchId, restaurant.id);

      const cacheKey = menuCacheKey(restaurant.id, branch.id);

      // Redis cache lookup.
      try {
        const redis = await getRedis();

        if (redis) {
          const cached = await redis.get(cacheKey);

          if (cached) {
            try {
              return reply.send(JSON.parse(cached));
            } catch {
              // Remove corrupted cache and fetch fresh data.
              await redis.del(cacheKey).catch(() => undefined);
            }
          }
        }
      } catch (error) {
        request.log.warn(
          { err: error },
          "Menu Redis cache read failed; using Supabase",
        );
      }

      // Cache miss: fetch from Supabase.
      const [c, i] = await Promise.all([
        db
          .from("menu_categories")
          .select("*")
          .eq("restaurant_id", restaurant.id)
          .eq("branch_id", branch.id)
          .eq("is_active", true)
          .order("sort_order")
          .order("name"),

        db
          .from("menu_items")
          .select(itemSelect)
          .eq("restaurant_id", restaurant.id)
          .eq("branch_id", branch.id)
          .order("sort_order")
          .order("name"),
      ]);

      if (c.error) throw new Error(c.error.message);
      if (i.error) throw new Error(i.error.message);

      const items = i.data ?? [];

      const categories = (c.data ?? []).map((x: any) => ({
        ...x,
        item_count: items.filter((y: any) => y.category_id === x.id).length,
      }));

      const response = {
        success: true,
        branch: {
          id: branch.id,
          restaurant_id: branch.restaurant_id,
          name: branch.name,
          code: branch.code,
        },
        data: { categories, items },
        categories,
        items,
      };

      // Store the response in Redis for 60 seconds.
      try {
        const redis = await getRedis();

        if (redis) {
          await redis.set(cacheKey, JSON.stringify(response), {
            EX: MENU_CACHE_TTL,
          });
        }
      } catch (error) {
        request.log.warn({ err: error }, "Menu Redis cache write failed");
      }

      return reply.send(response);
    } catch (e: any) {
      request.log.error(e, "GET /menu error");

      const message = e?.message ?? "Failed to load menu";

      return reply.code(statusFor(e)).send({
        success: false,
        message,
      });
    }
  });

  /* ---------------------------------------------------------------------- */
  /* CREATE CATEGORY                                                        */
  /* ---------------------------------------------------------------------- */

  app.post("/menu/categories", async (request, reply) => {
    try {
      const user = await userFrom(request);
      const { restaurant } = await restaurantFor(user.id);
      const body = (request.body ?? {}) as any;
      const branchId = str(body.branch_id);
      const name = str(body.name);

      if (!branchId) {
        return reply.code(400).send({
          success: false,
          message: "branch_id is required",
        });
      }

      const branch = await branchFor(branchId, restaurant.id);

      if (!name) {
        return reply.code(400).send({
          success: false,
          message: "Category name is required",
        });
      }

      const dup = await db
        .from("menu_categories")
        .select("id")
        .eq("restaurant_id", restaurant.id)
        .eq("branch_id", branch.id)
        .ilike("name", name)
        .maybeSingle();

      if (dup.data) {
        return reply.code(409).send({
          success: false,
          message: "A category with this name already exists in this branch",
        });
      }

      const last = await db
        .from("menu_categories")
        .select("sort_order")
        .eq("restaurant_id", restaurant.id)
        .eq("branch_id", branch.id)
        .order("sort_order", { ascending: false })
        .limit(1)
        .maybeSingle();

      const r = await db
        .from("menu_categories")
        .insert({
          restaurant_id: restaurant.id,
          branch_id: branch.id,
          name,
          description: str(body.description),
          sort_order: Number(last.data?.sort_order ?? -1) + 1,
          is_active: true,
        })
        .select("*")
        .single();

      if (r.error) throw new Error(r.error.message);
      await invalidateMenuCache(restaurant.id, branch.id, request);

      return reply.code(201).send({
        success: true,
        message: "Category created successfully",
        data: r.data,
      });
    } catch (e: any) {
      request.log.error(e, "POST /menu/categories error");
      return reply.code(statusFor(e)).send({
        success: false,
        message: e?.message ?? "Failed to create category",
      });
    }
  });

  /* ---------------------------------------------------------------------- */
  /* UPDATE CATEGORY                                                        */
  /* ---------------------------------------------------------------------- */

  app.patch("/menu/categories/:id", async (request, reply) => {
    try {
      const user = await userFrom(request);
      const { restaurant } = await restaurantFor(user.id);
      const { id } = request.params as { id: string };
      const body = (request.body ?? {}) as any;
      const branchId = str(body.branch_id);

      if (!branchId) {
        return reply.code(400).send({
          success: false,
          message: "branch_id is required",
        });
      }

      const branch = await branchFor(branchId, restaurant.id);

      const existing = await db
        .from("menu_categories")
        .select("id")
        .eq("id", id)
        .eq("restaurant_id", restaurant.id)
        .eq("branch_id", branch.id)
        .maybeSingle();

      if (!existing.data) {
        return reply.code(404).send({
          success: false,
          message: "Category not found in this branch",
        });
      }

      const updates: any = {};

      if (body.name !== undefined) {
        const name = str(body.name);
        if (!name) {
          return reply.code(400).send({
            success: false,
            message: "Category name cannot be empty",
          });
        }
        updates.name = name;
      }

      if (body.description !== undefined) {
        updates.description = str(body.description);
      }

      if (body.sort_order !== undefined) {
        updates.sort_order = Math.max(0, Number(body.sort_order) || 0);
      }

      if (body.is_active !== undefined) {
        updates.is_active = Boolean(body.is_active);
      }

      if (!Object.keys(updates).length) {
        return reply.code(400).send({
          success: false,
          message: "No category changes supplied",
        });
      }

      const r = await db
        .from("menu_categories")
        .update(updates)
        .eq("id", id)
        .eq("restaurant_id", restaurant.id)
        .eq("branch_id", branch.id)
        .select("*")
        .single();

      if (r.error) throw new Error(r.error.message);
      await invalidateMenuCache(restaurant.id, branch.id, request);
      return reply.send({
        success: true,
        message: "Category updated successfully",
        data: r.data,
      });
    } catch (e: any) {
      request.log.error(e, "PATCH category error");
      return reply.code(statusFor(e)).send({
        success: false,
        message: e?.message ?? "Failed to update category",
      });
    }
  });

  /* ---------------------------------------------------------------------- */
  /* DELETE CATEGORY                                                        */
  /* ---------------------------------------------------------------------- */

  app.delete("/menu/categories/:id", async (request, reply) => {
    try {
      const user = await userFrom(request);
      const { restaurant } = await restaurantFor(user.id);
      const { id } = request.params as { id: string };
      const query = request.query as { branch_id?: string };
      const branchId = query.branch_id?.trim();

      if (!branchId) {
        return reply.code(400).send({
          success: false,
          message: "branch_id is required",
        });
      }

      const branch = await branchFor(branchId, restaurant.id);

      const r = await db
        .from("menu_categories")
        .delete()
        .eq("id", id)
        .eq("restaurant_id", restaurant.id)
        .eq("branch_id", branch.id);

      if (r.error) throw new Error(r.error.message);
      await invalidateMenuCache(restaurant.id, branch.id, request);
      return reply.send({
        success: true,
        message: "Category deleted successfully",
        data: null,
      });
    } catch (e: any) {
      request.log.error(e, "DELETE category error");
      return reply.code(statusFor(e)).send({
        success: false,
        message: e?.message ?? "Failed to delete category",
      });
    }
  });

  /* ---------------------------------------------------------------------- */
  /* CREATE ITEM                                                            */
  /* ---------------------------------------------------------------------- */

  app.post("/menu/items", async (request, reply) => {
    try {
      const user = await userFrom(request);
      const { restaurant } = await restaurantFor(user.id);
      const body = (request.body ?? {}) as any;

      const branchId = str(body.branch_id);
      const categoryId = str(body.category_id);
      const name = str(body.name);
      const price = Number(body.price);
      const tax = body.tax_rate === undefined ? 5 : Number(body.tax_rate);

      if (!branchId) {
        return reply.code(400).send({
          success: false,
          message: "branch_id is required",
        });
      }

      const branch = await branchFor(branchId, restaurant.id);

      if (!name) {
        return reply.code(400).send({
          success: false,
          message: "Menu item name is required",
        });
      }

      if (!Number.isFinite(price) || price < 0) {
        return reply.code(400).send({
          success: false,
          message: "A valid non-negative price is required",
        });
      }

      if (!Number.isFinite(tax) || tax < 0 || tax > 100) {
        return reply.code(400).send({
          success: false,
          message: "Tax rate must be between 0 and 100",
        });
      }

      if (categoryId) {
        const c = await db
          .from("menu_categories")
          .select("id")
          .eq("id", categoryId)
          .eq("restaurant_id", restaurant.id)
          .eq("branch_id", branch.id)
          .maybeSingle();

        if (!c.data) {
          return reply.code(400).send({
            success: false,
            message: "Invalid category for this branch",
          });
        }
      }

      const last = await db
        .from("menu_items")
        .select("sort_order")
        .eq("restaurant_id", restaurant.id)
        .eq("branch_id", branch.id)
        .order("sort_order", { ascending: false })
        .limit(1)
        .maybeSingle();

      const r = await db
        .from("menu_items")
        .insert({
          restaurant_id: restaurant.id,
          branch_id: branch.id,
          category_id: categoryId,
          name,
          description: str(body.description),
          price,
          tax_rate: tax,
          item_type: typeOf(body.item_type),
          image_url: str(body.image_url),
          is_available:
            body.is_available === undefined ? true : Boolean(body.is_available),
          is_popular:
            body.is_popular === undefined ? false : Boolean(body.is_popular),
          sort_order: Number(last.data?.sort_order ?? -1) + 1,
        })
        .select(itemSelect)
        .single();

      if (r.error) throw new Error(r.error.message);

      await invalidateMenuCache(restaurant.id, branch.id, request);
      return reply.code(201).send({
        success: true,
        message: "Menu item created successfully",
        data: r.data,
      });
    } catch (e: any) {
      request.log.error(e, "POST menu item error");
      return reply.code(statusFor(e)).send({
        success: false,
        message: e?.message ?? "Failed to create menu item",
      });
    }
  });

  /* ---------------------------------------------------------------------- */
  /* UPDATE ITEM                                                            */
  /* ---------------------------------------------------------------------- */

  app.patch("/menu/items/:id", async (request, reply) => {
    try {
      const user = await userFrom(request);
      const { restaurant } = await restaurantFor(user.id);
      const { id } = request.params as { id: string };
      const body = (request.body ?? {}) as any;
      const branchId = str(body.branch_id);

      if (!branchId) {
        return reply.code(400).send({
          success: false,
          message: "branch_id is required",
        });
      }

      const branch = await branchFor(branchId, restaurant.id);

      const own = await db
        .from("menu_items")
        .select("id")
        .eq("id", id)
        .eq("restaurant_id", restaurant.id)
        .eq("branch_id", branch.id)
        .maybeSingle();

      if (!own.data) {
        return reply.code(404).send({
          success: false,
          message: "Menu item not found in this branch",
        });
      }

      const updates: any = {};

      if (body.name !== undefined) {
        const name = str(body.name);
        if (!name) {
          return reply.code(400).send({
            success: false,
            message: "Menu item name cannot be empty",
          });
        }
        updates.name = name;
      }

      if (body.description !== undefined) {
        updates.description = str(body.description);
      }

      if (body.category_id !== undefined) {
        const categoryId = str(body.category_id);

        if (categoryId) {
          const c = await db
            .from("menu_categories")
            .select("id")
            .eq("id", categoryId)
            .eq("restaurant_id", restaurant.id)
            .eq("branch_id", branch.id)
            .maybeSingle();

          if (!c.data) {
            return reply.code(400).send({
              success: false,
              message: "Invalid category for this branch",
            });
          }
        }

        updates.category_id = categoryId;
      }

      if (body.price !== undefined) {
        const price = Number(body.price);
        if (!Number.isFinite(price) || price < 0) {
          return reply.code(400).send({
            success: false,
            message: "Invalid price",
          });
        }
        updates.price = price;
      }

      if (body.tax_rate !== undefined) {
        const tax = Number(body.tax_rate);
        if (!Number.isFinite(tax) || tax < 0 || tax > 100) {
          return reply.code(400).send({
            success: false,
            message: "Invalid tax rate",
          });
        }
        updates.tax_rate = tax;
      }

      if (body.item_type !== undefined) {
        updates.item_type = typeOf(body.item_type);
      }

      if (body.image_url !== undefined) {
        updates.image_url = str(body.image_url);
      }

      if (body.is_available !== undefined) {
        updates.is_available = Boolean(body.is_available);
      }

      if (body.is_popular !== undefined) {
        updates.is_popular = Boolean(body.is_popular);
      }

      if (body.sort_order !== undefined) {
        updates.sort_order = Math.max(0, Number(body.sort_order) || 0);
      }

      if (!Object.keys(updates).length) {
        return reply.code(400).send({
          success: false,
          message: "No menu item changes supplied",
        });
      }

      const r = await db
        .from("menu_items")
        .update(updates)
        .eq("id", id)
        .eq("restaurant_id", restaurant.id)
        .eq("branch_id", branch.id)
        .select(itemSelect)
        .single();

      if (r.error) throw new Error(r.error.message);
      await invalidateMenuCache(restaurant.id, branch.id, request);
      return reply.send({
        success: true,
        message: "Menu item updated successfully",
        data: r.data,
      });
    } catch (e: any) {
      request.log.error(e, "PATCH menu item error");
      return reply.code(statusFor(e)).send({
        success: false,
        message: e?.message ?? "Failed to update menu item",
      });
    }
  });

  /* ---------------------------------------------------------------------- */
  /* DELETE ITEM                                                            */
  /* ---------------------------------------------------------------------- */

  app.delete("/menu/items/:id", async (request, reply) => {
    try {
      const user = await userFrom(request);
      const { restaurant } = await restaurantFor(user.id);
      const { id } = request.params as { id: string };
      const query = request.query as { branch_id?: string };
      const branchId = query.branch_id?.trim();

      if (!branchId) {
        return reply.code(400).send({
          success: false,
          message: "branch_id is required",
        });
      }

      const branch = await branchFor(branchId, restaurant.id);

      const r = await db
        .from("menu_items")
        .delete()
        .eq("id", id)
        .eq("restaurant_id", restaurant.id)
        .eq("branch_id", branch.id);

      if (r.error) throw new Error(r.error.message);
      await invalidateMenuCache(restaurant.id, branch.id, request);
      return reply.send({
        success: true,
        message: "Menu item deleted successfully",
        data: null,
      });
    } catch (e: any) {
      request.log.error(e, "DELETE menu item error");
      return reply.code(statusFor(e)).send({
        success: false,
        message: e?.message ?? "Failed to delete menu item",
      });
    }
  });

  /* ---------------------------------------------------------------------- */
  /* AVAILABILITY                                                           */
  /* ---------------------------------------------------------------------- */

  app.patch("/menu/items/:id/availability", async (request, reply) => {
    try {
      const user = await userFrom(request);
      const { restaurant } = await restaurantFor(user.id);
      const { id } = request.params as { id: string };
      const body = (request.body ?? {}) as any;
      const branchId = str(body.branch_id);

      if (!branchId) {
        return reply.code(400).send({
          success: false,
          message: "branch_id is required",
        });
      }

      const branch = await branchFor(branchId, restaurant.id);

      if (typeof body.is_available !== "boolean") {
        return reply.code(400).send({
          success: false,
          message: "is_available must be a boolean",
        });
      }

      const r = await db
        .from("menu_items")
        .update({ is_available: body.is_available })
        .eq("id", id)
        .eq("restaurant_id", restaurant.id)
        .eq("branch_id", branch.id)
        .select(itemSelect)
        .single();

      if (r.error) throw new Error(r.error.message);
      await invalidateMenuCache(restaurant.id, branch.id, request);
      return reply.send({
        success: true,
        message: "Availability updated successfully",
        data: r.data,
      });
    } catch (e: any) {
      request.log.error(e, "PATCH availability error");
      return reply.code(statusFor(e)).send({
        success: false,
        message: e?.message ?? "Failed to update availability",
      });
    }
  });
}
