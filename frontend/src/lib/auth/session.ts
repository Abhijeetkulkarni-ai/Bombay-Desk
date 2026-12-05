import type { Session } from "@supabase/supabase-js";

let currentSession: Session | null = null;
let initialized = false;

let resolveReady: (() => void) | null = null;

const authReady = new Promise<void>((resolve) => {
  resolveReady = resolve;
});

export function setSharedSession(session: Session | null) {
  currentSession = session;
  initialized = true;
  resolveReady?.();
  resolveReady = null;
}

export async function getSharedSession(): Promise<Session | null> {
  if (!initialized) {
    await authReady;
  }

  return currentSession;
}

export async function getSharedAccessToken(): Promise<string> {
  const session = await getSharedSession();

  if (!session?.access_token) {
    throw new Error(
      "Your login session has expired. Please sign in again.",
    );
  }

  return session.access_token;
}