import { createClient } from "@/lib/supabase/client";

const API_URL = (
  process.env.NEXT_PUBLIC_API_URL ??
  "http://localhost:4000/api/v1"
).replace(/\/$/, "");

const supabase = createClient();

export type TableStatus =
  | "available"
  | "occupied"
  | "reserved"
  | "cleaning"
  | "out_of_service";

export type RestaurantBranch = {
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
};

export type RestaurantTable = {
  id: string;
  branch_id: string;
  table_number: string;
  capacity: number;
  status: TableStatus;
  created_at: string;
  updated_at: string;
};

export type CreateTableInput = {
  branch_id: string;
  table_number: string;
  capacity?: number;
  status?: TableStatus;
};

export type UpdateTableInput = {
  table_number?: string;
  capacity?: number;
  status?: TableStatus;
};

export type ApiResponse<T> = {
  success: boolean;
  message?: string;
  data: T;
};

export type StartOrderResponse = {
  success: boolean;
  message: string;
  data: {
    order: {
      id: string;
      restaurant_id: string;
      branch_id: string;
      table_id: string;
      order_number: number;
      order_type: string;
      status: string;
      subtotal: number;
      discount: number;
      tax: number;
      delivery_charge: number;
      total: number;
      notes?: string | null;
      created_by?: string | null;
      created_at: string;
      updated_at: string;
    };
    table: RestaurantTable;
  };
};

/* -------------------------------------------------------------------------- */
/* Authentication                                                             */
/* -------------------------------------------------------------------------- */

async function getHeaders(): Promise<HeadersInit> {
  const {
    data: { session },
    error,
  } = await supabase.auth.getSession();

  if (error) {
    throw new Error(
      error.message ||
        "Unable to read your login session.",
    );
  }

  if (!session?.access_token) {
    throw new Error(
      "Your login session has expired. Please sign in again.",
    );
  }

  return {
    Accept: "application/json",
    "Content-Type": "application/json",
    Authorization:
      `Bearer ${session.access_token}`,
  };
}

/* -------------------------------------------------------------------------- */
/* Generic API request                                                        */
/* -------------------------------------------------------------------------- */

async function request<T>(
  endpoint: string,
  options: RequestInit = {},
): Promise<T> {
  const headers =
    await getHeaders();

  let response: Response;

  try {
    response = await fetch(
      `${API_URL}${endpoint}`,
      {
        ...options,
        headers: {
          ...headers,
          ...(options.headers ?? {}),
        },
      },
    );
  } catch (error) {
    console.error(
      "Tables API network error:",
      error,
    );

    throw new Error(
      "Unable to connect to the Bombay Desk backend. Make sure the backend is running on port 4000.",
    );
  }

  const contentType =
    response.headers.get(
      "content-type",
    ) ?? "";

  let payload: unknown;

  if (
    contentType.includes(
      "application/json",
    )
  ) {
    payload =
      await response.json();
  } else {
    payload =
      await response.text();
  }

  if (!response.ok) {
    let message =
      `Request failed with status ${response.status}`;

    if (
      typeof payload ===
        "object" &&
      payload !== null &&
      "message" in payload
    ) {
      message =
        String(
          (
            payload as {
              message?: unknown;
            }
          ).message ??
            message,
        );
    }

    throw new Error(message);
  }

  return payload as T;
}

/* -------------------------------------------------------------------------- */
/* Current restaurant + branch                                                */
/* -------------------------------------------------------------------------- */

export async function getCurrentBranch(): Promise<RestaurantBranch | null> {
  const {
    data: { user },
    error: userError,
  } =
    await supabase.auth.getUser();

  if (userError) {
    throw new Error(
      userError.message,
    );
  }

  if (!user) {
    throw new Error(
      "You are not signed in.",
    );
  }

  /* ------------------------------------------------------------------------ */
  /* Restaurant membership                                                    */
  /* ------------------------------------------------------------------------ */

  const {
    data: membership,
    error: membershipError,
  } =
    await supabase
      .from(
        "restaurant_members",
      )
      .select(
        `
          restaurant_id,
          role,
          is_active
        `,
      )
      .eq(
        "user_id",
        user.id,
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

  if (membershipError) {
    throw new Error(
      `Unable to load restaurant membership: ${membershipError.message}`,
    );
  }

  if (!membership) {
    return null;
  }

  /* ------------------------------------------------------------------------ */
  /* Active branch                                                            */
  /* ------------------------------------------------------------------------ */

  const {
    data: branch,
    error: branchError,
  } =
    await supabase
      .from("branches")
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
          is_active
        `,
      )
      .eq(
        "restaurant_id",
        membership.restaurant_id,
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

  if (branchError) {
    throw new Error(
      `Unable to load restaurant branch: ${branchError.message}`,
    );
  }

  return branch ?? null;
}

/* -------------------------------------------------------------------------- */
/* Tables                                                                     */
/* -------------------------------------------------------------------------- */

export async function getTables(
  branchId: string,
): Promise<RestaurantTable[]> {
  if (!branchId) {
    throw new Error(
      "branch_id is required.",
    );
  }

  const response =
    await request<
      ApiResponse<
        RestaurantTable[]
      >
    >(
      `/tables?branch_id=${encodeURIComponent(
        branchId,
      )}`,
    );

  return response.data ?? [];
}

/* -------------------------------------------------------------------------- */
/* Create                                                                     */
/* -------------------------------------------------------------------------- */

export async function createTable(
  input: CreateTableInput,
): Promise<RestaurantTable> {
  const response =
    await request<
      ApiResponse<RestaurantTable>
    >(
      "/tables",
      {
        method: "POST",
        body: JSON.stringify({
          branch_id:
            input.branch_id,

          table_number:
            input.table_number.trim(),

          capacity:
            input.capacity ?? 4,

          status:
            input.status ??
            "available",
        }),
      },
    );

  return response.data;
}

/* -------------------------------------------------------------------------- */
/* Update                                                                     */
/* -------------------------------------------------------------------------- */

export async function updateTable(
  tableId: string,
  input: UpdateTableInput,
): Promise<RestaurantTable> {
  const response =
    await request<
      ApiResponse<RestaurantTable>
    >(
      `/tables/${encodeURIComponent(
        tableId,
      )}`,
      {
        method: "PATCH",
        body: JSON.stringify(
          input,
        ),
      },
    );

  return response.data;
}

/* -------------------------------------------------------------------------- */
/* Status                                                                     */
/* -------------------------------------------------------------------------- */

export async function updateTableStatus(
  tableId: string,
  status: TableStatus,
): Promise<RestaurantTable> {
  const response =
    await request<
      ApiResponse<RestaurantTable>
    >(
      `/tables/${encodeURIComponent(
        tableId,
      )}/status`,
      {
        method: "PATCH",
        body: JSON.stringify({
          status,
        }),
      },
    );

  return response.data;
}

/* -------------------------------------------------------------------------- */
/* Delete                                                                     */
/* -------------------------------------------------------------------------- */

export async function deleteTable(
  tableId: string,
): Promise<void> {
  await request<
    ApiResponse<null>
  >(
    `/tables/${encodeURIComponent(
      tableId,
    )}`,
    {
      method: "DELETE",
    },
  );
}

/* -------------------------------------------------------------------------- */
/* Start order                                                                */
/* -------------------------------------------------------------------------- */

export async function startTableOrder(
  tableId: string,
): Promise<StartOrderResponse["data"]> {
  const response =
    await request<StartOrderResponse>(
      `/tables/${encodeURIComponent(
        tableId,
      )}/start-order`,
      {
        method: "POST",
        body: JSON.stringify({}),
      },
    );

  return response.data;
}

/* -------------------------------------------------------------------------- */
/* Seat guests                                                                */
/* -------------------------------------------------------------------------- */

export async function seatGuests(
  tableId: string,
  guests: number,
): Promise<RestaurantTable> {
  const response =
    await request<
      ApiResponse<RestaurantTable>
    >(
      `/tables/${encodeURIComponent(
        tableId,
      )}/seat`,
      {
        method: "POST",
        body: JSON.stringify({
          guests,
        }),
      },
    );

  return response.data;
}