import { createClient } from "@/lib/supabase/client";

const API_URL = (
  process.env.NEXT_PUBLIC_API_URL ??
  "http://localhost:4000/api/v1"
).replace(/\/$/, "");

/* -------------------------------------------------------------------------- */
/* Types                                                                      */
/* -------------------------------------------------------------------------- */

export type MenuItemType = "veg" | "non_veg";

export interface MenuCategory {
  id: string;
  restaurant_id: string;
  branch_id: string;
  name: string;
  description: string | null;
  sort_order: number;
  is_active: boolean;
  created_at: string;
  updated_at: string;
  item_count?: number;
}

export interface MenuItem {
  id: string;
  restaurant_id: string;
  branch_id: string;
  category_id: string | null;
  name: string;
  description: string | null;
  price: number;
  tax_rate: number;
  item_type: MenuItemType;
  image_url: string | null;
  is_available: boolean;
  is_popular: boolean;
  sort_order: number;
  created_at: string;
  updated_at: string;
  category?: MenuCategory | null;
}

export interface MenuData {
  categories: MenuCategory[];
  items: MenuItem[];
  branch?: {
    id: string;
    restaurant_id: string;
    name?: string;
    code?: string;
    is_active?: boolean;
  };
}

export interface CreateCategoryInput {
  name: string;
  description?: string | null;
}

export interface UpdateCategoryInput {
  name?: string;
  description?: string | null;
  sort_order?: number;
  is_active?: boolean;
}

export interface CreateMenuItemInput {
  category_id?: string | null;
  name: string;
  description?: string | null;
  price: number;
  tax_rate?: number;
  item_type?: MenuItemType;
  image_url?: string | null;
  is_available?: boolean;
  is_popular?: boolean;
}

export type UpdateMenuItemInput = Partial<CreateMenuItemInput> & {
  sort_order?: number;
};

interface ApiResponse<T> {
  success: boolean;
  message?: string;
  data: T;
}

/* -------------------------------------------------------------------------- */
/* Request helper                                                             */
/* -------------------------------------------------------------------------- */

async function request<T>(
  endpoint: string,
  options: RequestInit = {},
): Promise<T> {
  const supabase = createClient();

  const {
    data: { session },
    error: sessionError,
  } = await supabase.auth.getSession();

  if (sessionError) {
    throw new Error(sessionError.message);
  }

  if (!session?.access_token) {
    throw new Error(
      "Your session has expired. Please sign in again.",
    );
  }

  const response = await fetch(`${API_URL}${endpoint}`, {
    ...options,
    headers: {
      Accept: "application/json",
      "Content-Type": "application/json",
      Authorization: `Bearer ${session.access_token}`,
      ...(options.headers ?? {}),
    },
  });

  const contentType = response.headers.get("content-type") ?? "";

  let payload: unknown;

  if (contentType.includes("application/json")) {
    payload = await response.json();
  } else {
    payload = await response.text();
  }

  if (!response.ok) {
    let message = `Request failed with status ${response.status}`;

    if (
      typeof payload === "object" &&
      payload !== null &&
      "message" in payload
    ) {
      const apiMessage = (payload as { message?: unknown }).message;

      if (apiMessage) {
        message = String(apiMessage);
      }
    }

    throw new Error(message);
  }

  return payload as T;
}

/* -------------------------------------------------------------------------- */
/* Branch helpers                                                             */
/* -------------------------------------------------------------------------- */

function requireBranchId(branchId: string): string {
  const normalized = branchId?.trim();

  if (!normalized) {
    throw new Error("branch_id is required");
  }

  return normalized;
}

function withBranchQuery(
  endpoint: string,
  branchId: string,
): string {
  const normalizedBranchId = requireBranchId(branchId);
  const separator = endpoint.includes("?") ? "&" : "?";

  return `${endpoint}${separator}branch_id=${encodeURIComponent(
    normalizedBranchId,
  )}`;
}

/* -------------------------------------------------------------------------- */
/* Get complete menu                                                          */
/* -------------------------------------------------------------------------- */

export async function getMenu(
  branchId: string,
): Promise<MenuData> {
  const normalizedBranchId = requireBranchId(branchId);

  const response = await request<ApiResponse<MenuData>>(
    withBranchQuery("/menu", normalizedBranchId),
  );

  return response.data;
}

/* -------------------------------------------------------------------------- */
/* Categories                                                                 */
/* -------------------------------------------------------------------------- */

export async function createCategory(
  input: CreateCategoryInput,
  branchId: string,
): Promise<MenuCategory> {
  const normalizedBranchId = requireBranchId(branchId);

  const response = await request<ApiResponse<MenuCategory>>(
    withBranchQuery(
      "/menu/categories",
      normalizedBranchId,
    ),
    {
      method: "POST",
      body: JSON.stringify({
        ...input,
        branch_id: normalizedBranchId,
      }),
    },
  );

  return response.data;
}

export const createMenuCategory = createCategory;

export async function updateCategory(
  id: string,
  input: UpdateCategoryInput,
  branchId: string,
): Promise<MenuCategory> {
  const normalizedBranchId = requireBranchId(branchId);

  const response = await request<ApiResponse<MenuCategory>>(
    withBranchQuery(
      `/menu/categories/${encodeURIComponent(id)}`,
      normalizedBranchId,
    ),
    {
      method: "PATCH",
      body: JSON.stringify({
        ...input,
        branch_id: normalizedBranchId,
      }),
    },
  );

  return response.data;
}

export const updateMenuCategory = updateCategory;

export async function deleteCategory(
  id: string,
  branchId: string,
): Promise<void> {
  const normalizedBranchId = requireBranchId(branchId);

  await request<ApiResponse<null>>(
    withBranchQuery(
      `/menu/categories/${encodeURIComponent(id)}`,
      normalizedBranchId,
    ),
    {
      method: "DELETE",
    },
  );
}

export const deleteMenuCategory = deleteCategory;

/* -------------------------------------------------------------------------- */
/* Menu items                                                                 */
/* -------------------------------------------------------------------------- */

export async function createMenuItem(
  input: CreateMenuItemInput,
  branchId: string,
): Promise<MenuItem> {
  const normalizedBranchId = requireBranchId(branchId);

  const response = await request<ApiResponse<MenuItem>>(
    withBranchQuery(
      "/menu/items",
      normalizedBranchId,
    ),
    {
      method: "POST",
      body: JSON.stringify({
        ...input,
        branch_id: normalizedBranchId,
      }),
    },
  );

  return response.data;
}

export async function updateMenuItem(
  id: string,
  input: UpdateMenuItemInput,
  branchId: string,
): Promise<MenuItem> {
  const normalizedBranchId = requireBranchId(branchId);

  const response = await request<ApiResponse<MenuItem>>(
    withBranchQuery(
      `/menu/items/${encodeURIComponent(id)}`,
      normalizedBranchId,
    ),
    {
      method: "PATCH",
      body: JSON.stringify({
        ...input,
        branch_id: normalizedBranchId,
      }),
    },
  );

  return response.data;
}

export async function deleteMenuItem(
  id: string,
  branchId: string,
): Promise<void> {
  const normalizedBranchId = requireBranchId(branchId);

  await request<ApiResponse<null>>(
    withBranchQuery(
      `/menu/items/${encodeURIComponent(id)}`,
      normalizedBranchId,
    ),
    {
      method: "DELETE",
    },
  );
}

/* -------------------------------------------------------------------------- */
/* Availability                                                               */
/* -------------------------------------------------------------------------- */

export async function updateMenuItemAvailability(
  id: string,
  isAvailable: boolean,
  branchId: string,
): Promise<MenuItem> {
  const normalizedBranchId = requireBranchId(branchId);

  const response = await request<ApiResponse<MenuItem>>(
    withBranchQuery(
      `/menu/items/${encodeURIComponent(id)}/availability`,
      normalizedBranchId,
    ),
    {
      method: "PATCH",
      body: JSON.stringify({
        is_available: isAvailable,
        branch_id: normalizedBranchId,
      }),
    },
  );

  return response.data;
}

/* -------------------------------------------------------------------------- */
/* Popular                                                                    */
/* -------------------------------------------------------------------------- */

export async function updateMenuItemPopular(
  id: string,
  isPopular: boolean,
  branchId: string,
): Promise<MenuItem> {
  const normalizedBranchId = requireBranchId(branchId);

  const response = await request<ApiResponse<MenuItem>>(
    withBranchQuery(
      `/menu/items/${encodeURIComponent(id)}/popular`,
      normalizedBranchId,
    ),
    {
      method: "PATCH",
      body: JSON.stringify({
        is_popular: isPopular,
        branch_id: normalizedBranchId,
      }),
    },
  );

  return response.data;
}

/* -------------------------------------------------------------------------- */
/* Reordering                                                                 */
/* -------------------------------------------------------------------------- */

export async function updateCategoryOrder(
  id: string,
  sortOrder: number,
  branchId: string,
): Promise<MenuCategory> {
  return updateCategory(
    id,
    {
      sort_order: sortOrder,
    },
    branchId,
  );
}

export async function updateMenuItemOrder(
  id: string,
  sortOrder: number,
  branchId: string,
): Promise<MenuItem> {
  return updateMenuItem(
    id,
    {
      sort_order: sortOrder,
    },
    branchId,
  );
}
