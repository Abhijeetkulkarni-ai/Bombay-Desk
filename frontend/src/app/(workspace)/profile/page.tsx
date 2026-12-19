
"use client";

import {
  AlertCircle,
  BriefcaseBusiness,
  CalendarDays,
  Check,
  Clock3,
  Copy,
  Eye,
  EyeOff,
  KeyRound,
  LoaderCircle,
  LockKeyhole,
  LogOut,
  Mail,
  MailCheck,
  Phone,
  ShieldCheck,
  Store,
  UserRound,
  X,
  type LucideIcon,
} from "lucide-react";
import { useCallback, useEffect, useRef, useState } from "react";
import type { ReactNode } from "react";

import { getProfile, type UserProfile } from "@/lib/api/profile";
import { createClient } from "@/lib/supabase/client";

/* -------------------------------------------------------------------------- */
/* Helpers                                                                     */
/* -------------------------------------------------------------------------- */

type ToastType = "success" | "error";
type Toast = { type: ToastType; message: string };

const MEMBERSHIP: Record<string, { label: string; className: string }> = {
  founding_member: {
    label: "Founding Member",
    className:
      "border-[var(--ok)] bg-[var(--surface-raised)] text-[var(--ok)]",
  },
  restaurant_employee: {
    label: "Restaurant Employee",
    className:
      "border-[var(--accent)] bg-[var(--accent-soft)] text-[var(--accent)]",
  },
  standard_member: {
    label: "Standard Member",
    className:
      "border-[var(--border-strong)] bg-[var(--surface-raised)] text-[var(--ink-secondary)]",
  },
};

const titleCase = (value: string) =>
  value.replace(/_/g, " ").replace(/\b\w/g, (c) => c.toUpperCase());

function formatDate(value?: string | null) {
  if (!value) return "Not available";

  const d = new Date(value);

  if (Number.isNaN(d.getTime())) return "Not available";

  return d.toLocaleDateString("en-IN", {
    day: "numeric",
    month: "long",
    year: "numeric",
  });
}

function formatDateTime(value?: string | null) {
  if (!value) return "Not available";

  const d = new Date(value);

  if (Number.isNaN(d.getTime())) return "Not available";

  return d.toLocaleString("en-IN", {
    day: "numeric",
    month: "short",
    year: "numeric",
    hour: "numeric",
    minute: "2-digit",
  });
}

function timeAgo(value?: string | null) {
  if (!value) return "";

  const t = new Date(value).getTime();

  if (Number.isNaN(t)) return "";

  const mins = Math.max(0, Math.floor((Date.now() - t) / 60000));

  if (mins < 1) return "just now";
  if (mins < 60) return `${mins} min ago`;

  const hours = Math.floor(mins / 60);

  if (hours < 24) return `${hours} hr ago`;

  const days = Math.floor(hours / 24);

  return `${days} ${days === 1 ? "day" : "days"} ago`;
}

function getDuration(value?: string | null) {
  if (!value) return "Not available";

  const start = new Date(value);
  const now = new Date();

  if (Number.isNaN(start.getTime()) || start > now) {
    return "Not available";
  }

  let years = now.getFullYear() - start.getFullYear();
  let months = now.getMonth() - start.getMonth();
  let days = now.getDate() - start.getDate();

  if (days < 0) {
    months -= 1;
    days += new Date(now.getFullYear(), now.getMonth(), 0).getDate();
  }

  if (months < 0) {
    years -= 1;
    months += 12;
  }

  const parts: string[] = [];

  if (years > 0) {
    parts.push(`${years} ${years === 1 ? "year" : "years"}`);
  }

  if (months > 0) {
    parts.push(`${months} ${months === 1 ? "month" : "months"}`);
  }

  if (days > 0 && years === 0) {
    parts.push(`${days} ${days === 1 ? "day" : "days"}`);
  }

  return parts.length ? parts.join(", ") : "Less than a day";
}

function passwordStrength(pw: string) {
  let score = 0;

  if (pw.length >= 8) score++;
  if (pw.length >= 12) score++;
  if (/[a-z]/.test(pw) && /[A-Z]/.test(pw)) score++;
  if (/\d/.test(pw) && /[^A-Za-z0-9]/.test(pw)) score++;

  const labels = ["Too weak", "Weak", "Fair", "Good", "Strong"];

  return { score, label: pw ? labels[score] : "" };
}

type AuthInfo = {
  lastSignIn: string | null;
  emailVerified: boolean;
  provider: string | null;
};

function completeness(p: UserProfile, emailVerified: boolean) {
  const checks = [
    {
      key: "name",
      label: "Add your full name",
      done: Boolean(p.first_name && p.last_name),
    },
    {
      key: "phone",
      label: "Add a phone number",
      done: Boolean(p.phone),
    },
    {
      key: "job",
      label: "Add your job title",
      done: Boolean(p.job_title),
    },
    {
      key: "photo",
      label: "Add a profile photo",
      done: Boolean(p.avatar_url),
    },
    {
      key: "email",
      label: "Verify your email",
      done: emailVerified,
    },
  ];

  const done = checks.filter((c) => c.done).length;

  return {
    percent: Math.round((done / checks.length) * 100),
    missing: checks.filter((c) => !c.done),
  };
}

/* -------------------------------------------------------------------------- */
/* Page                                                                        */
/* -------------------------------------------------------------------------- */

export default function ProfilePage() {
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [loading, setLoading] = useState(true);
  const [authInfo, setAuthInfo] = useState<AuthInfo | null>(null);

  const [passwordOpen, setPasswordOpen] = useState(false);
  const [signOutAllOpen, setSignOutAllOpen] = useState(false);
  const [signingOut, setSigningOut] = useState(false);

  const [toast, setToast] = useState<Toast | null>(null);

  const toastTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const showToast = useCallback((type: ToastType, message: string) => {
    if (toastTimer.current) clearTimeout(toastTimer.current);

    setToast({ type, message });

    toastTimer.current = setTimeout(() => {
      setToast(null);
      toastTimer.current = null;
    }, 3500);
  }, []);

  const dismissToast = useCallback(() => {
    if (toastTimer.current) clearTimeout(toastTimer.current);

    toastTimer.current = null;
    setToast(null);
  }, []);

  useEffect(
    () => () => {
      if (toastTimer.current) clearTimeout(toastTimer.current);
    },
    [],
  );

  const loadProfile = useCallback(async () => {
    try {
      setLoading(true);
      setProfile(await getProfile());
    } catch (err) {
      showToast(
        "error",
        err instanceof Error ? err.message : "Unable to load your profile.",
      );
    } finally {
      setLoading(false);
    }
  }, [showToast]);

  useEffect(() => {
    void loadProfile();
  }, [loadProfile]);

  useEffect(() => {
    let cancelled = false;

    createClient()
      .auth.getUser()
      .then(({ data }) => {
        const u = data?.user;

        if (cancelled || !u) return;

        setAuthInfo({
          lastSignIn: u.last_sign_in_at ?? null,
          emailVerified: Boolean(u.email_confirmed_at),
          provider:
            (u.app_metadata?.provider as string | undefined) ?? null,
        });
      })
      .catch(() => {});

    return () => {
      cancelled = true;
    };
  }, []);

  const copy = useCallback(
    async (label: string, value: string) => {
      try {
        await navigator.clipboard.writeText(value);
        showToast("success", `${label} copied.`);
      } catch {
        showToast("error", `Couldn't copy ${label.toLowerCase()}.`);
      }
    },
    [showToast],
  );

  async function signOut(scope: "local" | "global") {
    if (signingOut) return;

    try {
      setSigningOut(true);

      const { error } = await createClient().auth.signOut({ scope });

      if (error) throw error;

      window.location.href = "/login";
    } catch (err) {
      setSigningOut(false);

      showToast(
        "error",
        err instanceof Error ? err.message : "Unable to sign out.",
      );
    }
  }

  const initials =
    `${profile?.first_name?.charAt(0) ?? ""}${profile?.last_name?.charAt(0) ?? ""}`.toUpperCase() ||
    "U";

  const fullName =
    [profile?.first_name, profile?.last_name].filter(Boolean).join(" ") ||
    "Your profile";

  const memberships = profile?.restaurant_memberships ?? [];

  const isFounder = profile?.membership_type === "founding_member";
  const isEmployee = profile?.membership_type === "restaurant_employee";

  const badge =
    MEMBERSHIP[profile?.membership_type ?? ""] ??
    MEMBERSHIP.standard_member;

  const progress = profile
    ? completeness(profile, authInfo?.emailVerified ?? false)
    : null;

  return (
    <main
      className="app-workspace min-h-screen min-w-0 bg-[var(--bg)] text-[var(--ink)]"
      style={{ width: "100%", maxWidth: "none" }}
    >
      <ToastView toast={toast} onDismiss={dismissToast} />

      <div className="app-content" style={{ width: "100%", maxWidth: "none" }}>
        <header className="app-page-header">
          <div className="min-w-0">
            <div className="mb-2 flex items-center gap-2 text-xs font-semibold uppercase tracking-wider app-muted">
              <UserRound size={14} />
              <span>Account</span>
              <span aria-hidden>›</span>
              <span>Profile</span>
            </div>

            <h1 className="app-page-title">My Profile</h1>

            <p className="app-page-description">
              Your account details, restaurant access and security settings.
            </p>
          </div>

          
        </header>

        {loading ? (
          <ProfileSkeleton />
        ) : !profile ? (
          <div className="app-card mx-auto w-full max-w-xl text-center">
            <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full border border-[var(--border)] text-[var(--err)]">
              <AlertCircle size={22} />
            </div>

            <p className="mt-4 text-base font-semibold">
              We couldn&apos;t load your profile
            </p>

            <p className="mt-1 text-sm app-muted">
              Check your connection and try again.
            </p>

            <button
              type="button"
              onClick={() => void loadProfile()}
              className="app-button app-button-secondary mt-5"
            >
              Try again
            </button>
          </div>
        ) : (
          <div className="grid w-full min-w-0 grid-cols-1 gap-5 xl:grid-cols-[340px_minmax(0,1fr)] 2xl:grid-cols-[380px_minmax(0,1fr)]">
            {/* Identity column */}
            <aside className="min-w-0 space-y-5 xl:sticky xl:top-6 xl:self-start">
              <section className="overflow-hidden rounded-2xl border border-[var(--border)] bg-[var(--surface)]">
                <div
                  className="h-24"
                  style={{
                    background:
                      "linear-gradient(135deg, var(--accent-soft), var(--surface-raised))",
                  }}
                />

                <div className="px-5 pb-6">
                  <div className="-mt-12 flex h-24 w-24 items-center justify-center overflow-hidden rounded-2xl border-4 border-[var(--surface)] bg-[var(--surface-raised)] text-3xl font-bold">
                    {profile.avatar_url ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img
                        src={profile.avatar_url}
                        alt={fullName}
                        className="block h-full w-full object-cover object-center"
                      />
                    ) : (
                      initials
                    )}
                  </div>

                  <h2 className="mt-4 break-words text-xl font-bold tracking-tight">
                    {fullName}
                  </h2>

                  <p className="mt-1.5 flex items-center gap-2 text-sm text-[var(--ink-secondary)]">
                    <BriefcaseBusiness size={15} className="shrink-0" />
                    <span className="min-w-0 break-words">
                      {profile.job_title || "No job title added"}
                    </span>
                  </p>

                  <div className="mt-4 flex flex-wrap items-center gap-2">
                    <span
                      className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-[10px] font-bold uppercase tracking-wider ${badge.className}`}
                    >
                      <ShieldCheck size={12} />
                      {badge.label}
                    </span>

                    <span className="inline-flex items-center gap-1.5 rounded-full border border-[var(--ok)] px-3 py-1 text-[10px] font-bold uppercase tracking-wider text-[var(--ok)]">
                      <span className="h-1.5 w-1.5 rounded-full bg-[var(--ok)]" />
                      Active
                    </span>
                  </div>

                  <dl className="mt-6 grid grid-cols-2 gap-3">
                    <Stat
                      label="Restaurants"
                      value={String(memberships.length)}
                    />
                    <Stat
                      label="Member for"
                      value={getDuration(profile.created_at)}
                    />
                  </dl>
                </div>
              </section>

              {progress && (
                <section
                  className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-5"
                  aria-label="Profile completeness"
                >
                  <div className="flex items-center justify-between gap-3">
                    <h3 className="text-sm font-semibold">
                      Profile completeness
                    </h3>

                    <span className="font-mono text-sm font-bold tabular-nums">
                      {progress.percent}%
                    </span>
                  </div>

                  <div
                    className="mt-3 h-2 overflow-hidden rounded-full bg-[var(--surface-raised)]"
                    role="progressbar"
                    aria-valuemin={0}
                    aria-valuemax={100}
                    aria-valuenow={progress.percent}
                  >
                    <div
                      className="h-full rounded-full transition-all duration-500"
                      style={{
                        width: `${progress.percent}%`,
                        background:
                          progress.percent === 100
                            ? "var(--ok)"
                            : "var(--accent)",
                      }}
                    />
                  </div>

                  {progress.missing.length === 0 ? (
                    <p className="mt-3 flex items-center gap-2 text-xs font-medium text-[var(--ok)]">
                      <Check size={14} />
                      Your profile is complete.
                    </p>
                  ) : (
                    <ul className="mt-3 space-y-1.5">
                      {progress.missing.map((m) => (
                        <li
                          key={m.key}
                          className="flex items-center gap-2 text-xs app-muted"
                        >
                          <span className="h-1.5 w-1.5 shrink-0 rounded-full bg-[var(--border-strong)]" />
                          {m.label}
                        </li>
                      ))}
                    </ul>
                  )}
                </section>
              )}
            </aside>

            {/* Details column */}
            <div className="min-w-0 space-y-5">
              <Card
                title="Personal information"
                description="How you appear across Bombay Desk."
              >
                <div className="grid grid-cols-1 gap-x-8 gap-y-6 sm:grid-cols-2">
                  <Detail
                    icon={UserRound}
                    label="Full name"
                    value={fullName}
                  />

                  <Detail
                    icon={CalendarDays}
                    label="Member since"
                    value={formatDate(profile.created_at)}
                  />

                  <Detail
                    icon={Mail}
                    label="Email address"
                    value={profile.email || "Not provided"}
                    onCopy={
                      profile.email
                        ? () => void copy("Email", profile.email as string)
                        : undefined
                    }
                  />

                  <Detail
                    icon={Phone}
                    label="Phone number"
                    value={profile.phone || "Not provided"}
                    onCopy={
                      profile.phone
                        ? () =>
                            void copy("Phone number", profile.phone as string)
                        : undefined
                    }
                  />
                </div>
              </Card>

              <Card
                title="Restaurants and roles"
                description={
                  isFounder
                    ? "Restaurants you run on Bombay Desk."
                    : isEmployee
                      ? "Restaurants you work at."
                      : "Restaurants you can access."
                }
              >
                {memberships.length === 0 ? (
                  <p className="rounded-xl border border-dashed border-[var(--border-strong)] p-6 text-center text-sm app-muted">
                    You aren&apos;t linked to a restaurant yet.
                  </p>
                ) : (
                  <ul className="grid grid-cols-1 gap-4 md:grid-cols-2 2xl:grid-cols-3">
                    {memberships.map((m) => {
                      const start = isFounder
                        ? m.software_started_at
                        : m.joined_at;

                      const showJourney = isFounder || isEmployee;

                      return (
                        <li
                          key={m.restaurant_id}
                          className="flex min-w-0 flex-col rounded-xl border border-[var(--border)] bg-[var(--surface-raised)] p-4"
                        >
                          <div className="flex items-start gap-3">
                            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border border-[var(--border)] bg-[var(--surface)] text-[var(--accent)]">
                              <Store size={18} />
                            </div>

                            <div className="min-w-0">
                              <p className="break-words text-sm font-semibold">
                                {m.restaurant_name}
                              </p>

                              <span className="mt-1 inline-block rounded-md border border-[var(--border)] px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-[var(--ink-secondary)]">
                                {titleCase(m.role)}
                              </span>
                            </div>
                          </div>

                          {showJourney && (
                            <div className="mt-4 grid grid-cols-2 gap-3 border-t border-[var(--border)] pt-3">
                              <div>
                                <p className="text-[10px] font-semibold uppercase tracking-wider app-muted">
                                  {isFounder ? "Started" : "Joined"}
                                </p>

                                <p className="mt-1 text-xs font-medium text-[var(--ink-secondary)]">
                                  {formatDate(start)}
                                </p>
                              </div>

                              <div>
                                <p className="text-[10px] font-semibold uppercase tracking-wider app-muted">
                                  {isFounder ? "Running for" : "Tenure"}
                                </p>

                                <p className="mt-1 text-xs font-semibold">
                                  {getDuration(start)}
                                </p>
                              </div>
                            </div>
                          )}
                        </li>
                      );
                    })}
                  </ul>
                )}
              </Card>

              <Card
                title="Security"
                description="Keep your account protected."
              >
                <div className="divide-y divide-[var(--border)] rounded-xl border border-[var(--border)]">
                  <SecurityRow
                    icon={LockKeyhole}
                    title="Password"
                    text="Use a strong password you don't use elsewhere."
                    action={
                      <button
                        type="button"
                        onClick={() => setPasswordOpen(true)}
                        className="app-button app-button-secondary"
                      >
                        Change
                      </button>
                    }
                  />

                  <SecurityRow
                    icon={MailCheck}
                    tone={
                      authInfo
                        ? authInfo.emailVerified
                          ? "ok"
                          : "warn"
                        : undefined
                    }
                    title="Email verification"
                    text={
                      authInfo
                        ? authInfo.emailVerified
                          ? "Your email address is verified."
                          : "Your email address isn't verified yet."
                        : "Checking…"
                    }
                    action={
                      authInfo && (
                        <span
                          className={`text-xs font-semibold ${
                            authInfo.emailVerified
                              ? "text-[var(--ok)]"
                              : "text-[var(--warn,#d59c19)]"
                          }`}
                        >
                          {authInfo.emailVerified
                            ? "Verified"
                            : "Not verified"}
                        </span>
                      )
                    }
                  />

                  <SecurityRow
                    icon={Clock3}
                    title="Last sign-in"
                    text={
                      authInfo?.lastSignIn
                        ? `${formatDateTime(authInfo.lastSignIn)}${
                            authInfo.provider
                              ? ` · ${titleCase(authInfo.provider)}`
                              : ""
                          }`
                        : authInfo
                          ? "Not available"
                          : "Checking…"
                    }
                    action={
                      authInfo?.lastSignIn && (
                        <span className="text-xs app-muted">
                          {timeAgo(authInfo.lastSignIn)}
                        </span>
                      )
                    }
                  />

                  <SecurityRow
                    icon={LogOut}
                    title="Sign out"
                    text="End this session, or every session on every device."
                    action={
                      <div className="flex flex-wrap gap-2">
                        <button
                          type="button"
                          onClick={() => void signOut("local")}
                          disabled={signingOut}
                          className="app-button app-button-secondary disabled:opacity-60"
                        >
                          This device
                        </button>

                        <button
                          type="button"
                          onClick={() => setSignOutAllOpen(true)}
                          disabled={signingOut}
                          className="app-button app-button-secondary !text-[var(--err)] disabled:opacity-60"
                        >
                          All devices
                        </button>
                      </div>
                    }
                  />
                </div>
              </Card>
            </div>
          </div>
        )}
      </div>

      <PasswordDialog
        open={passwordOpen}
        onClose={() => setPasswordOpen(false)}
        onSuccess={() =>
          showToast(
            "success",
            "Your password has been changed successfully.",
          )
        }
        onError={(message) => showToast("error", message)}
      />

      <Modal
        open={signOutAllOpen}
        onClose={() => !signingOut && setSignOutAllOpen(false)}
        title="Sign out of all devices?"
        subtitle="You'll need to sign in again everywhere, including this device."
        icon={LogOut}
        busy={signingOut}
        footer={
          <>
            <button
              type="button"
              onClick={() => setSignOutAllOpen(false)}
              disabled={signingOut}
              className="app-button app-button-secondary disabled:opacity-50"
            >
              Cancel
            </button>

            <button
              type="button"
              onClick={() => void signOut("global")}
              disabled={signingOut}
              className="app-button app-button-primary disabled:opacity-60"
            >
              {signingOut ? (
                <LoaderCircle size={16} className="animate-spin" />
              ) : (
                <LogOut size={16} />
              )}

              {signingOut ? "Signing out…" : "Sign out everywhere"}
            </button>
          </>
        }
      >
        <p className="text-sm text-[var(--ink-secondary)]">
          Use this if you lost a device or think someone else has access to
          your account.
        </p>
      </Modal>
    </main>
  );
}

/* -------------------------------------------------------------------------- */
/* Pieces                                                                      */
/* -------------------------------------------------------------------------- */

function Card({
  title,
  description,
  action,
  children,
}: {
  title: string;
  description?: string;
  action?: ReactNode;
  children: ReactNode;
}) {
  return (
    <section className="min-w-0 rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-5 sm:p-6">
      <div className="mb-5 flex items-start justify-between gap-3">
        <div>
          <h2 className="text-base font-semibold tracking-tight">{title}</h2>

          {description && (
            <p className="mt-1 text-xs app-muted">{description}</p>
          )}
        </div>

        {action}
      </div>

      {children}
    </section>
  );
}

function Stat({
  label,
  value,
}: {
  label: string;
  value: string;
}) {
  return (
    <div className="min-w-0 rounded-xl border border-[var(--border)] bg-[var(--surface-raised)] p-3">
      <dt className="text-[10px] font-semibold uppercase tracking-wider app-muted">
        {label}
      </dt>

      <dd className="mt-1 break-words text-sm font-bold">{value}</dd>
    </div>
  );
}

function Detail({
  icon: Icon,
  label,
  value,
  onCopy,
}: {
  icon: LucideIcon;
  label: string;
  value: string;
  onCopy?: () => void;
}) {
  return (
    <div className="flex min-w-0 items-start gap-3">
      <div className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-[var(--surface-raised)] text-[var(--ink-secondary)]">
        <Icon size={16} />
      </div>

      <div className="min-w-0 flex-1">
        <p className="text-[10px] font-semibold uppercase tracking-[0.12em] app-muted">
          {label}
        </p>

        <p className="mt-1 break-words text-sm font-medium">{value}</p>
      </div>

      {onCopy && (
        <button
          type="button"
          onClick={onCopy}
          aria-label={`Copy ${label.toLowerCase()}`}
          title={`Copy ${label.toLowerCase()}`}
          className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg app-muted transition-colors hover:bg-[var(--surface-hover)] hover:text-[var(--ink)]"
        >
          <Copy size={15} />
        </button>
      )}
    </div>
  );
}

function SecurityRow({
  icon: Icon,
  title,
  text,
  action,
  tone,
}: {
  icon: LucideIcon;
  title: string;
  text: string;
  action?: ReactNode;
  tone?: "ok" | "warn";
}) {
  const color =
    tone === "ok"
      ? "text-[var(--ok)]"
      : tone === "warn"
        ? "text-[var(--warn,#d59c19)]"
        : "text-[var(--ink-secondary)]";

  return (
    <div className="flex flex-wrap items-center justify-between gap-3 p-4">
      <div className="flex min-w-0 items-center gap-3">
        <div
          className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-[var(--surface-raised)] ${color}`}
        >
          <Icon size={18} />
        </div>

        <div className="min-w-0">
          <p className="text-sm font-semibold">{title}</p>
          <p className="text-xs app-muted">{text}</p>
        </div>
      </div>

      {action}
    </div>
  );
}

function ToastView({
  toast,
  onDismiss,
}: {
  toast: Toast | null;
  onDismiss: () => void;
}) {
  if (!toast) return null;

  const ok = toast.type === "success";

  return (
    <div
      role="status"
      aria-live="polite"
      className="fixed right-4 top-4 z-[150] w-[calc(100%-2rem)] max-w-sm animate-in slide-in-from-top-2 fade-in duration-200"
    >
      <div
        className={`flex items-start gap-3 rounded-xl border bg-[var(--surface)] p-4 shadow-xl ${
          ok ? "border-[var(--ok)]" : "border-[var(--err)]"
        }`}
      >
        <div
          className={`mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[var(--surface-raised)] ${
            ok ? "text-[var(--ok)]" : "text-[var(--err)]"
          }`}
        >
          {ok ? <Check size={17} /> : <AlertCircle size={17} />}
        </div>

        <div className="min-w-0 flex-1 pt-1">
          <p className="text-sm font-semibold">
            {ok ? "Success" : "Something went wrong"}
          </p>

          <p className="mt-1 text-sm text-[var(--ink-secondary)]">
            {toast.message}
          </p>
        </div>

        <button
          type="button"
          onClick={onDismiss}
          aria-label="Dismiss notification"
          className="shrink-0 rounded-lg p-1 app-muted transition-colors hover:bg-[var(--surface-hover)]"
        >
          <X size={16} />
        </button>
      </div>
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/* Modal shell                                                                 */
/* -------------------------------------------------------------------------- */

function Modal({
  open,
  onClose,
  title,
  subtitle,
  icon: Icon,
  busy,
  footer,
  children,
}: {
  open: boolean;
  onClose: () => void;
  title: string;
  subtitle?: string;
  icon: LucideIcon;
  busy?: boolean;
  footer?: ReactNode;
  children: ReactNode;
}) {
  useEffect(() => {
    if (!open) return;

    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape" && !busy) onClose();
    };

    window.addEventListener("keydown", onKey);

    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    return () => {
      window.removeEventListener("keydown", onKey);
      document.body.style.overflow = prev;
    };
  }, [open, busy, onClose]);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-[120] flex items-center justify-center overflow-y-auto bg-black/65 p-3 backdrop-blur-sm sm:p-6"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget && !busy) onClose();
      }}
    >
      <section
        role="dialog"
        aria-modal="true"
        aria-label={title}
        className="my-auto w-full max-w-md overflow-hidden rounded-2xl border border-[var(--border)] bg-[var(--surface)] shadow-2xl"
      >
        <div className="flex items-center justify-between border-b border-[var(--border)] px-5 py-4">
          <div className="flex items-center gap-3">
            <div className="app-icon-button">
              <Icon size={18} />
            </div>

            <div>
              <h2 className="text-lg font-semibold">{title}</h2>

              {subtitle && (
                <p className="mt-0.5 text-xs app-muted">{subtitle}</p>
              )}
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            disabled={busy}
            aria-label="Close dialog"
            className="app-icon-button disabled:opacity-50"
          >
            <X size={18} />
          </button>
        </div>

        <div className="p-5">{children}</div>

        {footer && (
          <div className="flex justify-end gap-2 border-t border-[var(--border)] bg-[var(--surface-raised)] px-5 py-4">
            {footer}
          </div>
        )}
      </section>
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/* Password field                                                              */
/* -------------------------------------------------------------------------- */

function PasswordField({
  id,
  label,
  value,
  onChange,
  visible,
  toggleVisibility,
  placeholder,
  autoComplete,
  autoFocus = false,
  error,
  disabled = false,
}: {
  id: string;
  label: string;
  value: string;
  onChange: (value: string) => void;
  visible: boolean;
  toggleVisibility: () => void;
  placeholder: string;
  autoComplete: string;
  autoFocus?: boolean;
  error?: string;
  disabled?: boolean;
}) {
  return (
    <div>
      <label className="app-label" htmlFor={id}>
        {label}
      </label>

      <div className="relative mt-2">
        <input
          id={id}
          type={visible ? "text" : "password"}
          autoComplete={autoComplete}
          autoFocus={autoFocus}
          value={value}
          onChange={(e) => onChange(e.target.value)}
          placeholder={placeholder}
          disabled={disabled}
          aria-invalid={Boolean(error)}
          aria-describedby={error ? `${id}-error` : undefined}
          className={`app-control w-full min-w-0 !pr-11 ${
            error ? "!border-[var(--err)]" : ""
          }`}
        />

        <button
          type="button"
          onClick={toggleVisibility}
          disabled={disabled}
          aria-label={visible ? "Hide password" : "Show password"}
          className="absolute inset-y-0 right-3 flex items-center app-muted"
        >
          {visible ? <EyeOff size={17} /> : <Eye size={17} />}
        </button>
      </div>

      {error && (
        <p
          id={`${id}-error`}
          className="mt-2 flex items-center gap-1.5 text-xs text-[var(--err)]"
        >
          <AlertCircle size={13} />
          {error}
        </p>
      )}
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/* Change password                                                             */
/* -------------------------------------------------------------------------- */

function PasswordDialog({
  open,
  onClose,
  onSuccess,
  onError,
}: {
  open: boolean;
  onClose: () => void;
  onSuccess: () => void;
  onError: (message: string) => void;
}) {
  const [current, setCurrent] = useState("");
  const [next, setNext] = useState("");
  const [confirm, setConfirm] = useState("");

  const [showCurrent, setShowCurrent] = useState(false);
  const [showNext, setShowNext] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);

  const [saving, setSaving] = useState(false);
  const [currentError, setCurrentError] = useState("");

  useEffect(() => {
    if (!open) return;

    setCurrent("");
    setNext("");
    setConfirm("");
    setShowCurrent(false);
    setShowNext(false);
    setShowConfirm(false);
    setCurrentError("");
    setSaving(false);
  }, [open]);

  if (!open) return null;

  const strength = passwordStrength(next);
  const longEnough = next.length >= 8;

  const samePassword =
    current.length > 0 &&
    next.length > 0 &&
    current === next;

  const matches =
    confirm.length > 0 &&
    next === confirm;

  const mismatch =
    confirm.length > 0 &&
    next !== confirm;

  const canSubmit =
    Boolean(current) &&
    longEnough &&
    !samePassword &&
    matches &&
    !saving;

  const barColor = [
    "var(--err)",
    "var(--err)",
    "var(--warn,#d59c19)",
    "var(--ok)",
    "var(--ok)",
  ];

  async function submit() {
    if (saving) return;

    setCurrentError("");

    if (!current) {
      setCurrentError("Enter your current password.");
      return;
    }

    if (!longEnough) {
      onError("Your new password must contain at least 8 characters.");
      return;
    }

    if (samePassword) {
      onError(
        "Your new password must be different from your current password.",
      );
      return;
    }

    if (!matches) {
      onError("Your new passwords do not match.");
      return;
    }

    try {
      setSaving(true);

      const supabase = createClient();

      const {
        data: { user },
        error: userError,
      } = await supabase.auth.getUser();

      if (userError || !user?.email) {
        throw new Error(
          "Your session could not be verified. Please sign in again.",
        );
      }

      // Verify current password.
      const { data: verified, error: verifyError } =
        await supabase.auth.signInWithPassword({
          email: user.email,
          password: current,
        });

      if (
        verifyError ||
        !verified.user ||
        verified.user.id !== user.id
      ) {
        setCurrentError("Your current password is incorrect.");
        return;
      }

      // Update password only after successful verification.
      const { error: updateError } = await supabase.auth.updateUser({
        password: next,
      });

      if (updateError) {
        const message = updateError.message.toLowerCase();

        if (
          message.includes("same") ||
          message.includes("different") ||
          message.includes("reuse")
        ) {
          onError("Choose a password you haven't used before.");
        } else if (
          message.includes("weak") ||
          message.includes("length")
        ) {
          onError("Please choose a stronger password.");
        } else {
          onError(updateError.message);
        }

        return;
      }

      onClose();
      onSuccess();
    } catch (err) {
      onError(
        err instanceof Error
          ? err.message
          : "Unable to change your password. Please try again.",
      );
    } finally {
      setSaving(false);
    }
  }

  return (
    <Modal
      open={open}
      onClose={onClose}
      title="Change password"
      subtitle="Verify your identity before updating your password."
      icon={LockKeyhole}
      busy={saving}
      footer={
        <>
          <button
            type="button"
            onClick={onClose}
            disabled={saving}
            className="app-button app-button-secondary disabled:opacity-50"
          >
            Cancel
          </button>

          <button
            type="submit"
            form="change-password-form"
            disabled={!canSubmit}
            className="app-button app-button-primary disabled:opacity-50"
          >
            {saving ? (
              <LoaderCircle size={16} className="animate-spin" />
            ) : (
              <LockKeyhole size={16} />
            )}

            {saving ? "Updating…" : "Update password"}
          </button>
        </>
      }
    >
      <form
        id="change-password-form"
        className="space-y-5"
        onSubmit={(e) => {
          e.preventDefault();
          void submit();
        }}
      >
        <PasswordField
          id="current-password"
          label="Current password"
          value={current}
          onChange={(value) => {
            setCurrent(value);
            setCurrentError("");
          }}
          visible={showCurrent}
          toggleVisibility={() => setShowCurrent((v) => !v)}
          placeholder="Enter your current password"
          autoComplete="current-password"
          autoFocus
          error={currentError}
          disabled={saving}
        />

        <div>
          <PasswordField
            id="new-password"
            label="New password"
            value={next}
            onChange={setNext}
            visible={showNext}
            toggleVisibility={() => setShowNext((v) => !v)}
            placeholder="Enter your new password"
            autoComplete="new-password"
            disabled={saving}
          />

          {samePassword && (
            <p className="mt-2 flex items-center gap-1.5 text-xs text-[var(--err)]">
              <AlertCircle size={13} />
              New password must be different from your current password.
            </p>
          )}

          <div className="mt-3" aria-live="polite">
            <div className="grid grid-cols-4 gap-1.5">
              {[1, 2, 3, 4].map((i) => (
                <span
                  key={i}
                  className="h-1.5 rounded-full bg-[var(--surface-raised)]"
                  style={
                    next && strength.score >= i
                      ? { background: barColor[strength.score] }
                      : undefined
                  }
                />
              ))}
            </div>

            <div className="mt-2 flex items-center justify-between text-xs">
              <span
                className={
                  longEnough ? "text-[var(--ok)]" : "app-muted"
                }
              >
                {longEnough ? "✓ " : ""}
                At least 8 characters
              </span>

              {strength.label && (
                <span className="font-semibold text-[var(--ink-secondary)]">
                  {strength.label}
                </span>
              )}
            </div>
          </div>
        </div>

        <div>
          <PasswordField
            id="confirm-password"
            label="Repeat new password"
            value={confirm}
            onChange={setConfirm}
            visible={showConfirm}
            toggleVisibility={() => setShowConfirm((v) => !v)}
            placeholder="Repeat your new password"
            autoComplete="new-password"
            disabled={saving}
          />

          {mismatch && (
            <p className="mt-2 flex items-center gap-1.5 text-xs text-[var(--err)]">
              <AlertCircle size={13} />
              Passwords don't match yet.
            </p>
          )}

          {matches && !samePassword && (
            <p className="mt-2 flex items-center gap-1.5 text-xs text-[var(--ok)]">
              <Check size={13} />
              Passwords match.
            </p>
          )}
        </div>
      </form>
    </Modal>
  );
}

/* -------------------------------------------------------------------------- */
/* Skeleton                                                                    */
/* -------------------------------------------------------------------------- */

function ProfileSkeleton() {
  const bar = "animate-pulse rounded bg-[var(--surface-raised)]";

  return (
    <div
      aria-busy="true"
      aria-label="Loading profile"
      className="grid w-full min-w-0 grid-cols-1 gap-5 xl:grid-cols-[340px_minmax(0,1fr)] 2xl:grid-cols-[380px_minmax(0,1fr)]"
    >
      <div className="space-y-5">
        <div className="overflow-hidden rounded-2xl border border-[var(--border)] bg-[var(--surface)]">
          <div className={`h-24 ${bar} rounded-none`} />

          <div className="space-y-3 px-5 pb-6">
            <div
              className={`-mt-12 h-24 w-24 rounded-2xl border-4 border-[var(--surface)] ${bar}`}
            />

            <div className={`mt-4 h-6 w-44 ${bar}`} />
            <div className={`h-4 w-32 ${bar}`} />

            <div className="grid grid-cols-2 gap-3 pt-3">
              <div className={`h-14 ${bar}`} />
              <div className={`h-14 ${bar}`} />
            </div>
          </div>
        </div>

        <div className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-5">
          <div className={`h-4 w-40 ${bar}`} />
          <div className={`mt-4 h-2 w-full ${bar}`} />
        </div>
      </div>

      <div className="space-y-5">
        {[220, 200, 260].map((h) => (
          <div
            key={h}
            className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-6"
            style={{ minHeight: h }}
          >
            <div className={`h-4 w-40 ${bar}`} />
            <div className={`mt-2 h-3 w-56 ${bar}`} />

            <div className="mt-6 grid grid-cols-1 gap-5 sm:grid-cols-2">
              <div className={`h-10 ${bar}`} />
              <div className={`h-10 ${bar}`} />
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
