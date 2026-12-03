import { createClient } from "@/lib/supabase/client";

const API_URL = (
  process.env.NEXT_PUBLIC_API_URL ??
  "http://localhost:4000/api/v1"
).replace(/\/$/, "");

/* -------------------------------------------------------------------------- */
/* Types                                                                      */
/* -------------------------------------------------------------------------- */

export type POSCategory = {
  id: string;
  name: string;
  description?: string | null;
  sort_order?: number | null;
};

export type POSMenuItem = {
  id: string;
  name: string;
  description?: string | null;
  price: number;
  tax?: number | null;
  type?: string | null;
  available: boolean;
  category_id?: string | null;
  category?: {
    id: string;
    name: string;
  } | null;
};

export type POSTable = {
  id: string;
  name: string;
  number?: number | null;
  capacity?: number | null;
  section?: string | null;
  status: string;
};

export type POSBranch = {
  id: string;
  name: string;
  city?: string | null;
};

export type POSRestaurant = {
  id: string;
  name: string;
  currency: string;
  timezone: string;
};

export type POSData = {
  success: boolean;

  user: {
    id: string;
    email?: string | null;
    name?: string | null;
  };

  restaurant: POSRestaurant;

  branch: POSBranch | null;

  categories: POSCategory[];

  menuItems: POSMenuItem[];

  tables: POSTable[];

  role?: string | null;
};

export type POSOrderItemPayload = {
  menu_item_id: string;
  quantity: number;
  unit_price: number;
  tax_rate?: number;
  notes?: string | null;
};

export type CreatePOSOrderPayload = {
  order_type: "dine_in" | "takeaway" | "delivery";

  branch_id: string;

  table_id?: string | null;

  customer_id?: string | null;

  customer_name?: string | null;

  customer_phone?: string | null;

  notes?: string | null;

  discount?: number;

  items: POSOrderItemPayload[];
};

export type POSOrderResponse = {
  success: boolean;

  message?: string;

  order?: {
    id: string;
    order_number: string;
    status: string;
    order_type: string;
    subtotal: number;
    tax: number;
    discount: number;
    total: number;
    table_id?: string | null;
  };
};

export type POSPaymentResponse = {
  success: boolean;

  message?: string;

  payment?: {
    id: string;
    order_id: string;
    method: string;
    amount: number;
    status: string;
    reference?: string | null;
  };

  order?: {
    id: string;
    status: string;
    total: number;
  };
};

/* -------------------------------------------------------------------------- */
/* Auth                                                                       */
/* -------------------------------------------------------------------------- */

async function getAccessToken(): Promise<string> {
  const supabase = createClient();

  const {
    data: { session },
    error,
  } = await supabase.auth.getSession();

  if (error) {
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
/* API Request Helper                                                         */
/* -------------------------------------------------------------------------- */

async function apiRequest<T>(
  path: string,
  options: RequestInit = {},
): Promise<T> {
  const token = await getAccessToken();

  const response = await fetch(`${API_URL}${path}`, {
    ...options,

    headers: {
      Accept: "application/json",

      "Content-Type": "application/json",

      ...(options.headers ?? {}),

      Authorization: `Bearer ${token}`,
    },
  });

  let result: unknown = null;

  try {
    result = await response.json();
  } catch {
    throw new Error(
      `Backend returned an invalid response (${response.status}).`,
    );
  }

  if (!response.ok) {
    console.error("❌ POS API error:", {
      path,
      status: response.status,
      result,
    });

    const errorResult = result as {
      message?: string;
      error?: {
        message?: string;
      };
    };

    throw new Error(
      errorResult?.message ??
        errorResult?.error?.message ??
        `POS request failed (${response.status}).`,
    );
  }

  const successResult = result as {
    success?: boolean;
    message?: string;
  };

  if (successResult?.success === false) {
    throw new Error(
      successResult.message ?? "POS request failed.",
    );
  }

  return result as T;
}

/* -------------------------------------------------------------------------- */
/* Get POS                                                                    */
/* -------------------------------------------------------------------------- */

export async function getPOS(): Promise<POSData> {
  return apiRequest<POSData>("/pos");
}

/* -------------------------------------------------------------------------- */
/* Create Order                                                               */
/* -------------------------------------------------------------------------- */

export async function createPOSOrder(
  payload: CreatePOSOrderPayload,
): Promise<POSOrderResponse> {
  return apiRequest<POSOrderResponse>(
    "/pos/orders",
    {
      method: "POST",

      body: JSON.stringify(payload),
    },
  );
}

/* -------------------------------------------------------------------------- */
/* Complete Payment                                                           */
/* -------------------------------------------------------------------------- */

export async function completePOSPayment(
  orderId: string,
  payload: {
    method:
      | "cash"
      | "card"
      | "upi"
      | "other";

    amount: number;

    reference?: string | null;
  },
): Promise<POSPaymentResponse> {
  return apiRequest<POSPaymentResponse>(
    `/pos/orders/${orderId}/payment`,
    {
      method: "POST",

      body: JSON.stringify(payload),
    },
  );
}