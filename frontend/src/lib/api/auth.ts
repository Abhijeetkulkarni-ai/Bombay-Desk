import { createClient } from "@/lib/supabase/client";

/* -------------------------------------------------------------------------- */
/* Configuration                                                              */
/* -------------------------------------------------------------------------- */

const API_URL = (
  process.env.NEXT_PUBLIC_API_URL ??
  "http://localhost:4000/api/v1"
).replace(/\/$/, "");

/* -------------------------------------------------------------------------- */
/* Types                                                                      */
/* -------------------------------------------------------------------------- */

export interface AuthUser {
  id: string;
  email: string | null;
  phone: string | null;
  metadata: Record<string, unknown>;
  createdAt: string;
}

export interface AuthRestaurant {
  id: string;
  name: string;
  slug?: string | null;
  phone?: string | null;
  email?: string | null;
  address?: string | null;
  city?: string | null;
  state?: string | null;
  country?: string | null;
  currency?: string | null;
  timezone?: string | null;
  logo_url?: string | null;
  is_active?: boolean;
}

export interface AuthBranch {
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
}

export interface AuthMembership {
  id: string;
  restaurant_id: string;
  user_id: string;
  role: string;
  is_active: boolean;
}

export interface AuthMeData {
  user: AuthUser;
  restaurant: AuthRestaurant | null;
  membership: AuthMembership | null;
  branches: AuthBranch[];
  activeBranch: AuthBranch | null;
}

export interface AuthMeResponse {
  success: boolean;
  message?: string;
  data: AuthMeData;
}

/* -------------------------------------------------------------------------- */
/* Supabase session                                                           */
/* -------------------------------------------------------------------------- */

export async function getSession() {
  const supabase = createClient();

  const {
    data: { session },
    error,
  } = await supabase.auth.getSession();

  if (error) {
    throw new Error(
      error.message || "Unable to read authentication session.",
    );
  }

  return session;
}

/* -------------------------------------------------------------------------- */
/* Current Supabase user                                                      */
/* -------------------------------------------------------------------------- */

export async function getCurrentUser() {
  const supabase = createClient();

  const {
    data: { user },
    error,
  } = await supabase.auth.getUser();

  if (error) {
    throw new Error(
      error.message || "Unable to get authenticated user.",
    );
  }

  return user;
}

/* -------------------------------------------------------------------------- */
/* Backend request                                                            */
/* -------------------------------------------------------------------------- */

async function backendRequest<T>(
  endpoint: string,
  options: RequestInit = {},
): Promise<T> {
  const supabase = createClient();

  const {
    data: { session },
    error: sessionError,
  } = await supabase.auth.getSession();

  if (sessionError) {
    throw new Error(
      sessionError.message ||
        "Unable to read your login session.",
    );
  }

  if (!session?.access_token) {
    throw new Error(
      "Your login session has expired. Please sign in again.",
    );
  }

  const response = await fetch(
    `${API_URL}${endpoint}`,
    {
      ...options,
      headers: {
        Accept: "application/json",
        "Content-Type": "application/json",
        Authorization: `Bearer ${session.access_token}`,
        ...(options.headers ?? {}),
      },
      cache: "no-store",
    },
  );

  const contentType =
    response.headers.get("content-type") ?? "";

  let payload: unknown;

  if (contentType.includes("application/json")) {
    payload = await response.json();
  } else {
    payload = await response.text();
  }

  if (!response.ok) {
    let message =
      `Request failed with status ${response.status}.`;

    if (
      typeof payload === "object" &&
      payload !== null &&
      "message" in payload
    ) {
      const apiMessage = (
        payload as {
          message?: unknown;
        }
      ).message;

      if (typeof apiMessage === "string") {
        message = apiMessage;
      }
    }

    throw new Error(message);
  }

  return payload as T;
}

/* -------------------------------------------------------------------------- */
/* Backend auth context                                                       */
/* -------------------------------------------------------------------------- */

export async function getAuthMe(): Promise<AuthMeData> {
  const response =
    await backendRequest<AuthMeResponse>(
      "/auth/me",
    );

  if (!response.success) {
    throw new Error(
      response.message ||
        "Unable to load your account.",
    );
  }

  return response.data;
}

/* -------------------------------------------------------------------------- */
/* Logout                                                                     */
/* -------------------------------------------------------------------------- */

export async function signOut(): Promise<void> {
  const supabase = createClient();

  const { error } =
    await supabase.auth.signOut();

  if (error) {
    throw new Error(
      error.message ||
        "Unable to sign out.",
    );
  }

  /*
   * Clear the locally selected branch.
   *
   * The branch itself is NOT deleted.
   */
  if (typeof window !== "undefined") {
    window.localStorage.removeItem(
      "active_branch_id",
    );

    window.localStorage.removeItem(
      "active_restaurant_id",
    );
  }
}