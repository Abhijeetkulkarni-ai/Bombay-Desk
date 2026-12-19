
import { createClient } from "@/lib/supabase/client";

const API_BASE_URL =
  process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:4000/api/v1";

export type NotificationPreferences = {
  email_notifications: boolean;
  order_alerts: boolean;
};

export type MembershipType =
  | "founding_member"
  | "restaurant_employee"
  | "standard_member";

export type RestaurantMembership = {
  restaurant_id: string;
  restaurant_name: string;
  role: string;
  is_active: boolean;
  created_at: string;
  joined_at?: string;
  software_started_at?: string | null;
};

export type UserProfile = {
  id: string;
  first_name: string;
  last_name: string;
  full_name: string;
  email: string;
  phone: string;
  avatar_url: string | null;
  job_title: string;
  is_founder: boolean;
  membership_type: MembershipType;
  restaurant_memberships: RestaurantMembership[];
  notification_preferences: NotificationPreferences;
  created_at: string;
  updated_at: string;
};

export type UpdateProfilePayload = {
  first_name?: string;
  last_name?: string;
  phone?: string | null;
  job_title?: string | null;
  avatar_url?: string | null;
  notification_preferences?: Partial<NotificationPreferences>;
};

export type SecurityEventType =
  | "password_changed"
  | "email_changed"
  | "sign_in";

export type SecurityEvent = {
  id: string;
  event_type: SecurityEventType;
  details: Record<string, unknown>;
  created_at: string;
};

type ApiResponse<T> = {
  success: boolean;
  message?: string;
  data: T;
};

async function getAccessToken(): Promise<string> {
  const supabase = createClient();

  const {
    data: { session },
    error,
  } = await supabase.auth.getSession();

  if (error || !session?.access_token) {
    throw new Error("Your session has expired. Please sign in again.");
  }

  return session.access_token;
}

async function profileRequest<T>(
  method: "GET" | "PATCH",
  body?: UpdateProfilePayload,
): Promise<T> {
  const token = await getAccessToken();

  const response = await fetch(`${API_BASE_URL}/profile`, {
    method,
    headers: {
      Authorization: `Bearer ${token}`,
      ...(body ? { "Content-Type": "application/json" } : {}),
    },
    ...(body ? { body: JSON.stringify(body) } : {}),
    cache: "no-store",
  });

  let result: ApiResponse<T>;

  try {
    result = await response.json();
  } catch {
    throw new Error("The server returned an invalid response.");
  }

  if (!response.ok || !result.success) {
    throw new Error(result.message ?? "Something went wrong. Please try again.");
  }

  return result.data;
}

export async function getProfile(): Promise<UserProfile> {
  return profileRequest<UserProfile>("GET");
}

export async function updateProfile(
  payload: UpdateProfilePayload,
): Promise<UserProfile> {
  return profileRequest<UserProfile>("PATCH", payload);
}

export async function getSecurityEvents(): Promise<SecurityEvent[]> {
  const token = await getAccessToken();

  const response = await fetch(
    `${API_BASE_URL}/profile/security-events`,
    {
      method: "GET",
      headers: {
        Authorization: `Bearer ${token}`,
      },
      cache: "no-store",
    },
  );

  let result: ApiResponse<SecurityEvent[]>;

  try {
    result = await response.json();
  } catch {
    throw new Error("The server returned an invalid response.");
  }

  if (!response.ok || !result.success) {
    throw new Error(
      result.message ?? "Unable to load security activity.",
    );
  }

  return result.data;
}
