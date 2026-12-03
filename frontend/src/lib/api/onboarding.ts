
import { createClient } from "@/lib/supabase/client";

/* -------------------------------------------------------------------------- */
/* API CONFIG                                                                 */
/* -------------------------------------------------------------------------- */

/*
 * Your Fastify backend should be running on:
 *
 * http://localhost:4000
 *
 * And the onboarding route should be:
 *
 * POST /api/v1/onboarding
 *
 * Therefore the final URL becomes:
 *
 * http://localhost:4000/api/v1/onboarding
 */

const API_URL = (
  process.env.NEXT_PUBLIC_API_URL ??
  "http://localhost:4000/api/v1"
).replace(/\/$/, "");

/* -------------------------------------------------------------------------- */
/* TYPES                                                                      */
/* -------------------------------------------------------------------------- */

export type OnboardingPayload = {
  restaurant: {
    name: string;
    type?: string;
    phone?: string;
    email?: string;
  };

  location: {
    address?: string;
    city?: string;
    state?: string;
    pincode?: string;
    country?: string;
  };

  business: {
    gstEnabled?: boolean;
    gstNumber?: string;
    currency?: string;
    timezone?: string;
  };

  tables?: Array<{
    name?: string;
    number?: number;
    capacity?: number;
    section?: string;
  }>;

  menuItems?: Array<{
    name: string;
    price: number;
    category?: string;
    description?: string;
    tax?: number;
    type?: string;
    available?: boolean;
  }>;

  staff?: Array<{
    name: string;
    email?: string;
    phone?: string;
    role?: string;
  }>;
};

export type OnboardingResponse = {
  success: boolean;

  message?: string;

  restaurant?: {
    id: string;
    name: string;
    slug?: string;
  };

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

  created?: {
    tables: number;
    menuCategories: number;
    menuItems: number;
    staff: number;
  };

  [key: string]: unknown;
};

/* -------------------------------------------------------------------------- */
/* API ERROR                                                                  */
/* -------------------------------------------------------------------------- */

export class OnboardingApiError extends Error {
  status?: number;

  details?: unknown;

  constructor(
    message: string,
    status?: number,
    details?: unknown,
  ) {
    super(message);

    this.name =
      "OnboardingApiError";

    this.status =
      status;

    this.details =
      details;
  }
}

/* -------------------------------------------------------------------------- */
/* SUBMIT ONBOARDING                                                          */
/* -------------------------------------------------------------------------- */

export async function submitOnboarding(
  payload: OnboardingPayload,
): Promise<OnboardingResponse> {
  const supabase =
    createClient();

  /* ------------------------------------------------------------------------ */
  /* Validate payload                                                         */
  /* ------------------------------------------------------------------------ */

  if (
    !payload?.restaurant?.name?.trim()
  ) {
    throw new OnboardingApiError(
      "Restaurant name is required.",
    );
  }

  /* ------------------------------------------------------------------------ */
  /* Get Supabase session                                                     */
  /* ------------------------------------------------------------------------ */

  const {
    data: {
      session,
    },
    error:
      sessionError,
  } =
    await supabase.auth.getSession();

  if (sessionError) {
    console.error(
      "❌ Supabase session error:",
      sessionError,
    );

    throw new OnboardingApiError(
      sessionError.message ||
        "Unable to read your login session.",
    );
  }

  if (
    !session?.access_token
  ) {
    throw new OnboardingApiError(
      "Your login session has expired. Please sign in again.",
    );
  }

  /* ------------------------------------------------------------------------ */
  /* Endpoint                                                                 */
  /* ------------------------------------------------------------------------ */

  const endpoint =
    `${API_URL}/onboarding`;

  console.log(
    "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━",
  );

  console.log(
    "📤 SUBMITTING ONBOARDING",
  );

  console.log(
    "🌐 API URL:",
    API_URL,
  );

  console.log(
    "📍 Endpoint:",
    endpoint,
  );

  console.log(
    "🔐 Has access token:",
    Boolean(
      session.access_token,
    ),
  );

  console.log(
    "🏪 Restaurant:",
    payload.restaurant.name,
  );

  console.log(
    "🪑 Tables:",
    payload.tables?.length ?? 0,
  );

  console.log(
    "🍽️ Menu items:",
    payload.menuItems?.length ?? 0,
  );

  console.log(
    "👥 Staff:",
    payload.staff?.length ?? 0,
  );

  console.log(
    "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━",
  );

  /* ------------------------------------------------------------------------ */
  /* Send request                                                             */
  /* ------------------------------------------------------------------------ */

  let response: Response;

  try {
    response =
      await fetch(
        endpoint,
        {
          method: "POST",

          headers: {
            "Content-Type":
              "application/json",

            Accept:
              "application/json",

            Authorization:
              `Bearer ${session.access_token}`,
          },

          body:
            JSON.stringify(
              payload,
            ),

          /*
           * Don't cache onboarding
           * requests.
           */
          cache: "no-store",
        },
      );
  } catch (error) {
    console.error(
      "❌ NETWORK ERROR:",
      error,
    );

    console.error(
      "❌ Failed endpoint:",
      endpoint,
    );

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

  /* ------------------------------------------------------------------------ */
  /* Read response                                                            */
  /* ------------------------------------------------------------------------ */

  const contentType =
    response.headers.get(
      "content-type",
    ) ?? "";

  let result:
    | OnboardingResponse
    | null = null;

  let rawResponse:
    | string
    | null = null;

  try {
    if (
      contentType.includes(
        "application/json",
      )
    ) {
      result =
        (await response.json()) as OnboardingResponse;
    } else {
      rawResponse =
        await response.text();

      if (
        rawResponse
      ) {
        try {
          result =
            JSON.parse(
              rawResponse,
            ) as OnboardingResponse;
        } catch {
          // Not JSON.
        }
      }
    }
  } catch (error) {
    console.error(
      "❌ Failed reading backend response:",
      error,
    );

    throw new OnboardingApiError(
      `Backend returned an invalid response (${response.status}).`,
      response.status,
      error,
    );
  }

  /* ------------------------------------------------------------------------ */
  /* HTTP error                                                               */
  /* ------------------------------------------------------------------------ */

  if (!response.ok) {
    console.error(
      "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━",
    );

    console.error(
      "❌ ONBOARDING API ERROR",
    );

    console.error(
      "Status:",
      response.status,
    );

    console.error(
      "Status text:",
      response.statusText,
    );

    console.error(
      "Response:",
      result ??
        rawResponse,
    );

    console.error(
      "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━",
    );

    const message =
      result?.message ??
      rawResponse ??
      `Unable to complete onboarding (${response.status}).`;

    throw new OnboardingApiError(
      message,
      response.status,
      result ??
        rawResponse,
    );
  }

  /* ------------------------------------------------------------------------ */
  /* Backend success:false                                                    */
  /* ------------------------------------------------------------------------ */

  if (
    result?.success === false
  ) {
    console.error(
      "❌ Backend returned success:false:",
      result,
    );

    throw new OnboardingApiError(
      result.message ??
        "Unable to complete onboarding.",
      response.status,
      result,
    );
  }

  /* ------------------------------------------------------------------------ */
  /* Safety check                                                             */
  /* ------------------------------------------------------------------------ */

  if (!result) {
    throw new OnboardingApiError(
      "Backend returned an empty response.",
      response.status,
    );
  }

  /* ------------------------------------------------------------------------ */
  /* Success                                                                  */
  /* ------------------------------------------------------------------------ */

  console.log(
    "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━",
  );

  console.log(
    "✅ ONBOARDING COMPLETED",
  );

  console.log(
    "🏪 Restaurant:",
    result.restaurant,
  );

  console.log(
    "🏢 Branch:",
    result.branch,
  );

  console.log(
    "📊 Created:",
    result.created,
  );

  console.log(
    "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━",
  );

  return result;
}

