
import { createClient } from "@/lib/supabase/client";

import type { OnboardingPayload } from "./onboarding-schema";

/*
 * Shared onboarding types.
 * Re-exported to preserve existing imports.
 */
export type {
  OnboardingPayload,
  RestaurantTableInput,
  MenuCategoryInput,
  MenuItemInput,
} from "./onboarding-schema";

/* -------------------------------------------------------------------------- */
/* API CONFIG                                                                 */
/* -------------------------------------------------------------------------- */

const API_URL = (
  process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:4000/api/v1"
).replace(/\/$/, "");

const IS_DEV = process.env.NODE_ENV !== "production";

/* -------------------------------------------------------------------------- */
/* TYPES                                                                      */
/* -------------------------------------------------------------------------- */

export type OnboardingResponse = {
  success: boolean;
  message?: string;

  restaurant?: {
    id: string;
    name: string;
    slug?: string;
  };

  restaurantId?: string;

  branch?: {
    id: string;
    name: string;
    code?: string;
  };

  membership?: {
    id: string;
    role: string;
    isActive: boolean;
  };

  branchMembership?: {
    id: string;
    role: string;
    isActive: boolean;
  };

  created?: {
    tables: number;
    menuCategories: number;
    menuItems: number;
    staff: number;
  };

  alreadyExists?: boolean;
  completed?: boolean;
  nextStep?: string | null;
  requestId?: string;
  retryable?: boolean;

  [key: string]: unknown;
};

/* -------------------------------------------------------------------------- */
/* API ERROR                                                                  */
/* -------------------------------------------------------------------------- */

export class OnboardingApiError extends Error {
  status?: number;
  details?: unknown;

  constructor(message: string, status?: number, details?: unknown) {
    super(message);
    this.name = "OnboardingApiError";
    this.status = status;
    this.details = details;
  }
}

/* -------------------------------------------------------------------------- */
/* VALIDATION                                                                 */
/* -------------------------------------------------------------------------- */

function isValidUUID(value: string): boolean {
  return /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(
    value,
  );
}

/* -------------------------------------------------------------------------- */
/* SUBMIT ONBOARDING                                                          */
/* -------------------------------------------------------------------------- */

export async function submitOnboarding(
  payload: OnboardingPayload,
): Promise<OnboardingResponse> {
  const supabase = createClient();

  /* Validate payload ------------------------------------------------------- */

  if (!payload?.restaurant?.name?.trim()) {
    throw new OnboardingApiError("Restaurant name is required.");
  }

  if (
    !payload.onboardingRequestId ||
    !isValidUUID(payload.onboardingRequestId)
  ) {
    throw new OnboardingApiError(
      "Invalid onboarding request. Please refresh and try again.",
    );
  }

  const tableNumbers = payload.tables.map((table) =>
    table.table_number.trim().toLowerCase(),
  );

  if (new Set(tableNumbers).size !== tableNumbers.length) {
    throw new OnboardingApiError("Table numbers must be unique.");
  }

  const categoryNames = payload.menuCategories.map((category) =>
    category.name.trim().toLowerCase(),
  );

  if (new Set(categoryNames).size !== categoryNames.length) {
    throw new OnboardingApiError("Menu category names must be unique.");
  }

  const unknownCategory = payload.menuItems.find(
    (item) =>
      !categoryNames.includes(item.category.trim().toLowerCase()),
  );

  if (unknownCategory) {
    throw new OnboardingApiError(
      `"${unknownCategory.name}" uses a category that doesn't exist.`,
    );
  }

  /* Get Supabase session --------------------------------------------------- */

  const {
    data: { session },
    error: sessionError,
  } = await supabase.auth.getSession();

  if (sessionError) {
    console.error("Supabase session error:", sessionError);

    throw new OnboardingApiError(
      sessionError.message || "Unable to read your login session.",
    );
  }

  if (!session?.access_token) {
    throw new OnboardingApiError(
      "Your login session has expired. Please sign in again.",
    );
  }

  /* Endpoint --------------------------------------------------------------- */

  const endpoint = `${API_URL}/onboarding`;

  if (IS_DEV) {
    console.log("Submitting onboarding", {
      endpoint,
      restaurant: payload.restaurant.name,
      tables: payload.tables.length,
      menuCategories: payload.menuCategories.length,
      menuItems: payload.menuItems.length,
      staff: payload.staff.length,
    });
  }

  /* Send request ----------------------------------------------------------- */

  let response: Response;

  try {
    response = await fetch(endpoint, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Accept: "application/json",
        Authorization: `Bearer ${session.access_token}`,
      },
      body: JSON.stringify(payload),
      cache: "no-store",
    });
  } catch (error) {
    console.error("Network error calling", endpoint, error);

    throw new OnboardingApiError(
      [
        "Unable to connect to the Bombay Desk backend.",
        "",
        `Backend URL: ${endpoint}`,
        "",
        "Make sure the backend is running on port 4000.",
      ].join("\n"),
      undefined,
      error,
    );
  }

  /* Read response ---------------------------------------------------------- */

  const contentType = response.headers.get("content-type") ?? "";

  let result: OnboardingResponse | null = null;
  let rawResponse: string | null = null;

  try {
    if (contentType.includes("application/json")) {
      result = (await response.json()) as OnboardingResponse;
    } else {
      rawResponse = await response.text();

      if (rawResponse) {
        try {
          result = JSON.parse(rawResponse) as OnboardingResponse;
        } catch {
          // Backend returned a non-JSON response.
        }
      }
    }
  } catch (error) {
    console.error("Failed reading backend response:", error);

    throw new OnboardingApiError(
      `Backend returned an invalid response (${response.status}).`,
      response.status,
      error,
    );
  }

  /* HTTP error ------------------------------------------------------------- */

  if (!response.ok) {
    console.error("Onboarding API error", {
      status: response.status,
      statusText: response.statusText,
      response: result ?? rawResponse,
    });

    throw new OnboardingApiError(
      result?.message ??
        rawResponse ??
        `Unable to complete onboarding (${response.status}).`,
      response.status,
      result ?? rawResponse,
    );
  }

  /* Backend success:false -------------------------------------------------- */

  if (result?.success === false) {
    console.error("Backend returned success:false:", result);

    throw new OnboardingApiError(
      result.message ?? "Unable to complete onboarding.",
      response.status,
      result,
    );
  }

  /* Safety checks ---------------------------------------------------------- */

  if (!result) {
    throw new OnboardingApiError(
      "Backend returned an empty response.",
      response.status,
    );
  }

  if (result.success !== true) {
    throw new OnboardingApiError(
      result.message ?? "Backend returned an unexpected response.",
      response.status,
      result,
    );
  }

  if (!result.restaurant?.id || !result.branch?.id) {
    throw new OnboardingApiError(
      "Onboarding completed but restaurant or branch information is missing.",
      response.status,
      result,
    );
  }

  /* Success ---------------------------------------------------------------- */

  if (IS_DEV) {
    console.log("Onboarding completed", {
      restaurant: result.restaurant,
      branch: result.branch,
      created: result.created,
    });
  }

  return result;
}
