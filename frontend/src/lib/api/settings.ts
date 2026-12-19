
import { createClient } from "@/lib/supabase/client";

const API_URL = (
  process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:4000/api/v1"
).replace(/\/$/, "");

const IS_DEV = process.env.NODE_ENV === "development";

/* -------------------------------------------------------------------------- */
/* TYPES                                                                      */
/* -------------------------------------------------------------------------- */

export type RestaurantSettings = {
  restaurant: {
    id: string;
    name: string;
    slug: string;
    phone: string | null;
    email: string | null;
    website: string | null;
    description: string | null;
    address: string | null;
    city: string | null;
    state: string | null;
    postal_code: string | null;
    country: string | null;
    currency: string;
    timezone: string;
    logo_url: string | null;
    is_active: boolean;
  };

  branch: {
    id: string;
    name: string;
    address: string | null;
    city: string | null;
    state: string | null;
    pincode: string | null;
    country: string | null;
    phone: string | null;
    currency: string | null;
    timezone: string | null;
    is_main: boolean | null;
    status: string | null;
  } | null;

  branches?: Array<{
    id: string;
    restaurant_id: string;
    name: string;
    address?: string | null;
    city?: string | null;
    state?: string | null;
    pincode?: string | null;
    country?: string | null;
    phone?: string | null;
    currency?: string | null;
    timezone?: string | null;
    is_main?: boolean | null;
    is_active?: boolean;
    status?: string | null;
  }>;

  business: {
    gst_enabled: boolean;
    gst_number: string | null;
    currency: string;
    timezone: string;
  } | null;

  settings?: Record<string, unknown>;

  role: string | null;

  user: {
    id: string;
    email: string | null;
    name: string | null;
  };
};

export type UpdateSettingsPayload = {
  restaurant?: {
    name?: string;
    phone?: string | null;
    email?: string | null;
    website?: string | null;
    description?: string | null;
    address?: string | null;
    city?: string | null;
    state?: string | null;
    postal_code?: string | null;
    country?: string | null;
    currency?: string;
    timezone?: string;
    logo_url?: string | null;
  };

  branch?: {
    id?: string;
    name?: string;
    address?: string | null;
    city?: string | null;
    state?: string | null;
    pincode?: string | null;
    country?: string | null;
    phone?: string | null;
    currency?: string | null;
    timezone?: string | null;
  };

  business?: {
    gst_enabled?: boolean;
    gst_number?: string | null;
    currency?: string;
    timezone?: string;
  };

  settings?: Record<string, unknown>;
};

export type SettingsResponse = {
  success: boolean;
  message?: string;

  restaurant?: RestaurantSettings["restaurant"];
  branch?: RestaurantSettings["branch"];
  branches?: RestaurantSettings["branches"];
  business?: RestaurantSettings["business"];
  settings?: Record<string, unknown>;
  role?: string | null;
  user?: RestaurantSettings["user"];

  data?: {
    restaurant?: RestaurantSettings["restaurant"];
    branch?: RestaurantSettings["branch"];
    branches?: RestaurantSettings["branches"];
    business?: RestaurantSettings["business"];
    settings?: Record<string, unknown>;
    role?: string | null;
    user?: RestaurantSettings["user"];
  };

  [key: string]: unknown;
};

/* -------------------------------------------------------------------------- */
/* AUTH                                                                       */
/* -------------------------------------------------------------------------- */

async function getAccessToken(): Promise<string> {
  const supabase = createClient();

  const {
    data: { session },
    error,
  } = await supabase.auth.getSession();

  if (error) {
    console.error("Supabase session error:", error);

    throw new Error(
      error.message || "Unable to read your login session.",
    );
  }

  if (!session?.access_token) {
    throw new Error(
      "Your login session has expired. Please login again.",
    );
  }

  return session.access_token;
}

/* -------------------------------------------------------------------------- */
/* REQUEST HELPER                                                             */
/* -------------------------------------------------------------------------- */

async function apiRequest<T>(
  path: string,
  options: RequestInit = {},
): Promise<T> {
  const token = await getAccessToken();
  const endpoint = `${API_URL}${path}`;

  let response: Response;

  try {
    response = await fetch(endpoint, {
      ...options,

      headers: {
        Accept: "application/json",
        "Content-Type": "application/json",
        Authorization: `Bearer ${token}`,
        ...(options.headers ?? {}),
      },

      cache: "no-store",
    });
  } catch (error) {
    if (IS_DEV) {
      console.error("Settings API network error:", error);
    }

    throw new Error(
      "Unable to connect to the Bombay Desk backend. Make sure the backend is running on port 4000.",
    );
  }

  const contentType = response.headers.get("content-type") ?? "";

  let result: unknown = null;

  try {
    if (contentType.includes("application/json")) {
      result = await response.json();
    } else {
      result = await response.text();
    }
  } catch (error) {
    if (IS_DEV) {
      console.error("Failed to parse Settings API response:", error);
    }

    throw new Error(
      `Backend returned an invalid response (${response.status}).`,
    );
  }

  if (IS_DEV) {
    console.log("Settings API response:", {
      method: options.method ?? "GET",
      endpoint,
      status: response.status,
      statusText: response.statusText,
      result,
    });
  }

  if (!response.ok) {
    let message = `Request failed with status ${response.status}`;

    if (typeof result === "object" && result !== null) {
      const body = result as {
        message?: unknown;
        error?: unknown;
        detail?: unknown;
      };

      if (typeof body.message === "string") {
        message = body.message;
      } else if (typeof body.error === "string") {
        message = body.error;
      } else if (typeof body.detail === "string") {
        message = body.detail;
      } else if (
        typeof body.error === "object" &&
        body.error !== null
      ) {
        const nestedError = body.error as {
          message?: unknown;
        };

        if (typeof nestedError.message === "string") {
          message = nestedError.message;
        }
      }
    } else if (typeof result === "string" && result.trim()) {
      message = result;
    }

    if (IS_DEV) {
      console.error("Settings API error:", {
        status: response.status,
        statusText: response.statusText,
        endpoint,
        result,
        message,
      });
    }

    throw new Error(message);
  }

  if (
    typeof result === "object" &&
    result !== null &&
    "success" in result &&
    (result as { success?: unknown }).success === false
  ) {
    const body = result as {
      message?: unknown;
    };

    throw new Error(
      typeof body.message === "string"
        ? body.message
        : "Settings request failed.",
    );
  }

  return result as T;
}

/* -------------------------------------------------------------------------- */
/* GET SETTINGS                                                               */
/* -------------------------------------------------------------------------- */

export async function getSettings(): Promise<RestaurantSettings> {
  if (IS_DEV) {
    console.log("Loading restaurant settings...");
  }

  const result = await apiRequest<SettingsResponse>("/settings", {
    method: "GET",
  });

  const source = result.data ?? result;

  if (!source.restaurant) {
    throw new Error(
      "Restaurant details were not returned by the backend.",
    );
  }

  if (!source.user) {
    throw new Error(
      "User details were not returned by the backend.",
    );
  }

  const settings: RestaurantSettings = {
    restaurant: source.restaurant,

    branch: source.branch ?? null,

    branches: source.branches ?? [],

    business: source.business ?? null,

    settings: source.settings ?? {},

    role: source.role ?? null,

    user: source.user,
  };

  if (IS_DEV) {
    console.log("Settings loaded:", settings);
  }

  return settings;
}

/* -------------------------------------------------------------------------- */
/* UPDATE SETTINGS                                                            */
/* -------------------------------------------------------------------------- */

export async function updateSettings(
  payload: UpdateSettingsPayload,
): Promise<SettingsResponse> {
  if (IS_DEV) {
    console.log("Updating settings:", payload);
  }

  const results: SettingsResponse[] = [];

  /* ------------------------------------------------------------------------ */
  /* Restaurant                                                               */
  /* ------------------------------------------------------------------------ */

  if (payload.restaurant || payload.settings) {
    const result = await apiRequest<SettingsResponse>("/settings", {
      method: "PATCH",

      body: JSON.stringify({
        ...(payload.restaurant
          ? { restaurant: payload.restaurant }
          : {}),

        ...(payload.settings
          ? { settings: payload.settings }
          : {}),
      }),
    });

    results.push(result);
  }

  /* ------------------------------------------------------------------------ */
  /* Branch                                                                   */
  /* ------------------------------------------------------------------------ */

  if (payload.branch) {
    const branchId = payload.branch.id;

    if (!branchId) {
      throw new Error(
        "Branch ID is required to update branch settings.",
      );
    }

    const { id: _id, ...branchPayload } = payload.branch;

    const result = await apiRequest<SettingsResponse>(
      `/settings/branches/${encodeURIComponent(branchId)}`,
      {
        method: "PATCH",

        body: JSON.stringify(branchPayload),
      },
    );

    results.push(result);
  }

  /* ------------------------------------------------------------------------ */
  /* Business                                                                 */
  /* ------------------------------------------------------------------------ */

  if (payload.business) {
    const result = await apiRequest<SettingsResponse>("/settings", {
      method: "PATCH",

      body: JSON.stringify({
        settings: {
          tax: {
            ...(payload.business.gst_enabled !== undefined
              ? { gstEnabled: payload.business.gst_enabled }
              : {}),

            ...(payload.business.gst_number !== undefined
              ? { gstNumber: payload.business.gst_number }
              : {}),
          },
        },

        restaurant: {
          ...(payload.business.currency !== undefined
            ? { currency: payload.business.currency }
            : {}),

          ...(payload.business.timezone !== undefined
            ? { timezone: payload.business.timezone }
            : {}),
        },
      }),
    });

    results.push(result);
  }

  if (results.length === 0) {
    throw new Error("No settings were provided to update.");
  }

  const lastResult = results[results.length - 1];

  if (IS_DEV) {
    console.log("Settings updated:", lastResult);
  }

  return {
    ...lastResult,

    success: results.every(
      (result) => result.success !== false,
    ),
  };
}

/* -------------------------------------------------------------------------- */
/* BRANCH CRUD                                                                */
/* -------------------------------------------------------------------------- */

export type Branch = {
  id: string;
  restaurant_id: string;
  name: string;
  code?: string | null;
  phone?: string | null;
  address?: string | null;
  city?: string | null;
  state?: string | null;
  pincode?: string | null;
  is_active: boolean;
  created_at?: string;
  updated_at?: string;
};

export type BranchPayload = {
  name: string;
  code?: string | null;
  phone?: string | null;
  address?: string | null;
  city?: string | null;
  state?: string | null;
  pincode?: string | null;
  is_active?: boolean;
};

export async function getBranches(): Promise<{
  success: boolean;
  branches: Branch[];
}> {
  return apiRequest("/settings/branches", {
    method: "GET",
  });
}

export async function createBranch(
  payload: BranchPayload,
): Promise<{ success: boolean; branch: Branch }> {
  return apiRequest("/settings/branches", {
    method: "POST",
    body: JSON.stringify(payload),
  });
}

export async function updateBranch(
  branchId: string,
  payload: Partial<BranchPayload>,
): Promise<{ success: boolean; branch: Branch }> {
  return apiRequest(
    `/settings/branches/${encodeURIComponent(branchId)}`,
    {
      method: "PATCH",
      body: JSON.stringify(payload),
    },
  );
}

export async function deleteBranch(
  branchId: string,
): Promise<{ success: boolean; message?: string }> {
  return apiRequest(
    `/settings/branches/${encodeURIComponent(branchId)}`,
    {
      method: "DELETE",
    },
  );
}

/* -------------------------------------------------------------------------- */
/* BRANCH-SPECIFIC KITCHEN SETTINGS                                           */
/* -------------------------------------------------------------------------- */

export type KitchenPrintSettings = {
  branch_id: string;
  restaurant_id?: string;
  auto_print_kot: boolean;
  manual_print_kot: boolean;
  kot_copies: number;
  print_preview: boolean;
};

export async function getKitchenSettings(
  branchId: string,
): Promise<{
  success: boolean;
  settings: KitchenPrintSettings;
}> {
  return apiRequest(
    `/settings/kitchen?branch_id=${encodeURIComponent(branchId)}`,
    {
      method: "GET",
    },
  );
}

export async function updateKitchenSettings(
  branchId: string,
  payload: Partial<
    Pick<
      KitchenPrintSettings,
      | "auto_print_kot"
      | "manual_print_kot"
      | "kot_copies"
      | "print_preview"
    >
  >,
): Promise<{
  success: boolean;
  settings: KitchenPrintSettings;
}> {
  return apiRequest(
    `/settings/kitchen?branch_id=${encodeURIComponent(branchId)}`,
    {
      method: "PATCH",
      body: JSON.stringify(payload),
    },
  );
}

/* -------------------------------------------------------------------------- */
/* INDIVIDUAL UPDATE HELPERS                                                  */
/* -------------------------------------------------------------------------- */

export async function updateRestaurantSettings(
  payload: NonNullable<UpdateSettingsPayload["restaurant"]>,
): Promise<SettingsResponse> {
  return updateSettings({
    restaurant: payload,
  });
}

export async function updateBranchSettings(
  payload: NonNullable<UpdateSettingsPayload["branch"]>,
): Promise<SettingsResponse> {
  return updateSettings({
    branch: payload,
  });
}

export async function updateBusinessSettings(
  payload: NonNullable<UpdateSettingsPayload["business"]>,
): Promise<SettingsResponse> {
  return updateSettings({
    business: payload,
  });
}

/* -------------------------------------------------------------------------- */
/* SAVE MULTIPLE SECTIONS                                                     */
/* -------------------------------------------------------------------------- */

export async function saveSettings(
  payload: UpdateSettingsPayload,
): Promise<SettingsResponse> {
  return updateSettings(payload);
}
