
"use client";

import type { ReactNode } from "react";
import {
  AlertTriangle,
  Bell,
  Check,
  ChevronRight,
  Clock3,
  KeyRound,
  Laptop,
  Lock,
  Mail,
  Monitor,
  Save,
  Settings,
  ShieldCheck,
  Smartphone,
  UserRound,
} from "lucide-react";
import { useState } from "react";

type Session = {
  device: string;
  location: string;
  lastActive: string;
  icon: "desktop" | "mobile";
  current?: boolean;
};

const sessions: Session[] = [
  {
    device: "Chrome on Mac",
    location: "Pune, Maharashtra",
    lastActive: "Active now",
    icon: "desktop",
    current: true,
  },
  {
    device: "Chrome on Windows",
    location: "Mumbai, Maharashtra",
    lastActive: "2 hours ago",
    icon: "desktop",
  },
  {
    device: "BOMBAY DESK Mobile",
    location: "Pune, Maharashtra",
    lastActive: "Yesterday",
    icon: "mobile",
  },
];

export default function AccountPage() {
  const [emailNotifications, setEmailNotifications] = useState(true);
  const [securityAlerts, setSecurityAlerts] = useState(true);
  const [loginAlerts, setLoginAlerts] = useState(true);

  const [saved, setSaved] = useState(false);
  const [passwordOpen, setPasswordOpen] = useState(false);
  const [twoFactorOpen, setTwoFactorOpen] = useState(false);
  const [sessionsOpen, setSessionsOpen] = useState(false);
  const [deleteOpen, setDeleteOpen] = useState(false);

  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");

  function handleSave() {
    setSaved(true);

    window.setTimeout(() => {
      setSaved(false);
    }, 2500);
  }

  function handlePasswordChange() {
    if (!currentPassword || !newPassword || !confirmPassword) return;
    if (newPassword !== confirmPassword) return;

    setCurrentPassword("");
    setNewPassword("");
    setConfirmPassword("");
    setPasswordOpen(false);
  }

  return (
    <main className="min-h-screen bg-background text-foreground">
      <div className="p-5 sm:p-8">
        {/* PAGE HEADER */}
        <div className="mb-7">
          <div className="mb-2 flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.16em] text-muted-foreground">
            <UserRound size={14} />
            Account
            <ChevronRight size={13} />
            Settings
          </div>

          <div className="flex flex-col justify-between gap-5 sm:flex-row sm:items-end">
            <div>
              <h1 className="text-3xl font-semibold tracking-[-0.04em] sm:text-4xl">
                Account Settings
              </h1>

              <p className="mt-2 max-w-xl text-sm leading-6 text-muted-foreground">
                Manage your account, security, notifications and active
                sessions.
              </p>
            </div>

            <button
              type="button"
              onClick={handleSave}
              className="app-button app-button-primary inline-flex h-11 items-center justify-center gap-2 rounded-xl px-5 text-sm font-semibold"
            >
              {saved ? <Check size={16} /> : <Save size={16} />}
              {saved ? "Saved" : "Save Changes"}
            </button>
          </div>
        </div>

        {/* SUCCESS MESSAGE */}
        {saved && (
          <div className="mb-5 flex items-center gap-3 rounded-2xl border border-primary/20 bg-primary/10 px-4 py-3 text-sm font-medium text-primary">
            <div className="flex h-7 w-7 items-center justify-center rounded-full bg-primary text-primary-foreground">
              <Check size={15} />
            </div>
            Account settings saved successfully.
          </div>
        )}

        <div className="grid gap-6 xl:grid-cols-[minmax(0,1fr)_340px]">
          {/* LEFT */}
          <div className="space-y-6">
            {/* ACCOUNT INFORMATION */}
            <section className="app-card overflow-hidden rounded-3xl">
              <SectionHeader
                icon={<UserRound size={18} />}
                title="Account information"
                description="Basic information associated with your account."
              />

              <div className="p-5 sm:p-7">
                <div className="flex items-center gap-4">
                  <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-primary text-lg font-bold text-primary-foreground">
                    JD
                  </div>

                  <div>
                    <p className="text-sm font-semibold">John Doe</p>
                    <p className="mt-1 text-xs text-muted-foreground">
                      Restaurant Owner
                    </p>

                    <a
                      href="/profile"
                      className="mt-2 inline-block text-xs font-semibold text-primary hover:underline"
                    >
                      Manage profile
                    </a>
                  </div>
                </div>

                <div className="mt-7 grid gap-5 md:grid-cols-2">
                  <ReadOnlyField
                    label="Email Address"
                    value="john@thegreentable.in"
                    icon={<Mail size={15} />}
                  />
                  <ReadOnlyField
                    label="Account Role"
                    value="Restaurant Owner"
                  />
                  <ReadOnlyField
                    label="Workspace"
                    value="The Green Table"
                  />
                  <ReadOnlyField
                    label="Member Since"
                    value="September 2026"
                  />
                </div>
              </div>
            </section>

            {/* SECURITY */}
            <section className="app-card overflow-hidden rounded-3xl">
              <SectionHeader
                icon={<ShieldCheck size={18} />}
                title="Security"
                description="Protect your account and control how you sign in."
              />

              <div className="space-y-3 p-5 sm:p-7">
                <ActionRow
                  icon={<KeyRound size={17} />}
                  title="Password"
                  description="Change your account password."
                  action="Change"
                  onClick={() => setPasswordOpen(true)}
                />

                <ActionRow
                  icon={<ShieldCheck size={17} />}
                  title="Two-factor authentication"
                  description="Add an extra layer of protection to your account."
                  action="Set up"
                  onClick={() => setTwoFactorOpen(true)}
                />

                <ActionRow
                  icon={<Lock size={17} />}
                  title="Login alerts"
                  description="Get notified when your account is accessed."
                  action={
                    <Toggle
                      checked={loginAlerts}
                      onChange={setLoginAlerts}
                    />
                  }
                />
              </div>
            </section>

            {/* NOTIFICATIONS */}
            <section className="app-card overflow-hidden rounded-3xl">
              <SectionHeader
                icon={<Bell size={18} />}
                title="Notifications"
                description="Choose which account notifications you receive."
              />

              <div className="space-y-3 p-5 sm:p-7">
                <ToggleRow
                  title="Email notifications"
                  description="Receive important account and product updates."
                  checked={emailNotifications}
                  onChange={setEmailNotifications}
                />

                <ToggleRow
                  title="Security alerts"
                  description="Receive important alerts about account security."
                  checked={securityAlerts}
                  onChange={setSecurityAlerts}
                />
              </div>
            </section>

            {/* ACTIVE SESSIONS */}
            <section className="app-card overflow-hidden rounded-3xl">
              <SectionHeader
                icon={<Laptop size={18} />}
                title="Active sessions"
                description="Review the devices currently signed into your account."
              />

              <div className="divide-y divide-border">
                {sessions.map((session) => (
                  <SessionRow
                    key={session.device}
                    session={session}
                  />
                ))}
              </div>

              <div className="border-t border-border p-5 sm:px-7">
                <button
                  type="button"
                  onClick={() => setSessionsOpen(true)}
                  className="text-xs font-semibold text-primary hover:underline"
                >
                  Manage all sessions
                </button>
              </div>
            </section>

            {/* DANGER ZONE */}
            <section className="overflow-hidden rounded-3xl border border-destructive/30 bg-card">
              <div className="border-b border-destructive/20 px-5 py-5 sm:px-7">
                <div className="flex items-center gap-3">
                  <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-destructive/10 text-destructive">
                    <AlertTriangle size={18} />
                  </div>

                  <div>
                    <h2 className="font-semibold">Danger zone</h2>
                    <p className="mt-0.5 text-xs text-muted-foreground">
                      Irreversible account actions.
                    </p>
                  </div>
                </div>
              </div>

              <div className="flex flex-col justify-between gap-4 p-5 sm:flex-row sm:items-center sm:p-7">
                <div>
                  <p className="text-sm font-semibold">Delete account</p>
                  <p className="mt-1 max-w-xl text-xs leading-5 text-muted-foreground">
                    Permanently remove your user account and access.
                  </p>
                </div>

                <button
                  type="button"
                  onClick={() => setDeleteOpen(true)}
                  className="app-button app-button-danger inline-flex h-10 shrink-0 items-center justify-center rounded-xl px-4 text-xs font-semibold"
                >
                  Delete Account
                </button>
              </div>
            </section>
          </div>

          {/* RIGHT */}
          <div className="space-y-6">
            {/* ACCOUNT CARD */}
            <section className="app-card overflow-hidden rounded-3xl">
              <div className="bg-primary p-6 text-primary-foreground">
                <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-primary-foreground text-lg font-bold text-primary">
                  JD
                </div>

                <p className="mt-5 text-[10px] font-bold uppercase tracking-[0.15em] text-primary-foreground/60">
                  Account
                </p>

                <h2 className="mt-2 text-xl font-semibold">John Doe</h2>
                <p className="mt-1 text-sm text-primary-foreground/70">
                  john@thegreentable.in
                </p>
              </div>

              <div className="space-y-4 p-5">
                <SummaryRow label="Role" value="Restaurant Owner" />
                <SummaryRow label="Workspace" value="The Green Table" />
                <SummaryRow label="Branch" value="Main Branch" />
                <SummaryRow label="Status" value="Active" status />
              </div>
            </section>

            {/* SECURITY STATUS */}
            <section className="app-card rounded-3xl p-5">
              <div className="flex items-start gap-3">
                <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-primary/10 text-primary">
                  <ShieldCheck size={17} />
                </div>

                <div>
                  <h3 className="text-sm font-semibold">Security status</h3>
                  <p className="mt-1 text-xs leading-5 text-muted-foreground">
                    Your account security is currently being monitored.
                  </p>
                </div>
              </div>

              <div className="mt-5 rounded-2xl bg-muted p-4">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-semibold">Password</span>
                  <span className="app-status app-status-online rounded-full px-2 py-1 text-[9px] font-bold">
                    Protected
                  </span>
                </div>

                <div className="mt-3 h-1.5 overflow-hidden rounded-full bg-border">
                  <div className="h-full w-[82%] rounded-full bg-primary" />
                </div>

                <p className="mt-2 text-[10px] text-muted-foreground">
                  Last changed 30 days ago
                </p>
              </div>

              <div className="mt-3 rounded-2xl border border-border p-4">
                <div className="flex items-center justify-between gap-3">
                  <span className="text-xs font-semibold">
                    Two-factor authentication
                  </span>
                  <span className="app-status rounded-full px-2 py-1 text-[9px] font-bold">
                    Not enabled
                  </span>
                </div>

                <button
                  type="button"
                  onClick={() => setTwoFactorOpen(true)}
                  className="mt-3 text-xs font-semibold text-primary hover:underline"
                >
                  Enable 2FA
                </button>
              </div>
            </section>

            {/* QUICK LINKS */}
            <section className="app-card rounded-3xl p-5">
              <p className="text-[10px] font-bold uppercase tracking-[0.14em] text-muted-foreground">
                Quick links
              </p>

              <div className="mt-4 space-y-2">
                <a
                  href="/profile"
                  className="flex items-center justify-between rounded-xl border border-border px-3 py-3 text-xs font-semibold transition hover:bg-muted"
                >
                  <span className="flex items-center gap-2">
                    <UserRound size={15} className="text-primary" />
                    My Profile
                  </span>
                  <ChevronRight size={14} className="text-muted-foreground" />
                </a>

                <a
                  href="/settings"
                  className="flex items-center justify-between rounded-xl border border-border px-3 py-3 text-xs font-semibold transition hover:bg-muted"
                >
                  <span className="flex items-center gap-2">
                    <Settings size={15} className="text-primary" />
                    Restaurant Settings
                  </span>
                  <ChevronRight size={14} className="text-muted-foreground" />
                </a>
              </div>
            </section>
          </div>
        </div>
      </div>

      {/* PASSWORD MODAL */}
      {passwordOpen && (
        <Modal
          title="Change Password"
          description="Update the password you use to sign in to BOMBAY DESK."
          onClose={() => setPasswordOpen(false)}
        >
          <div className="space-y-4">
            <InputField
              label="Current Password"
              type="password"
              value={currentPassword}
              onChange={setCurrentPassword}
            />
            <InputField
              label="New Password"
              type="password"
              value={newPassword}
              onChange={setNewPassword}
            />
            <InputField
              label="Confirm New Password"
              type="password"
              value={confirmPassword}
              onChange={setConfirmPassword}
            />

            {confirmPassword && newPassword !== confirmPassword && (
              <p className="text-xs font-medium text-destructive">
                Passwords do not match.
              </p>
            )}

            <div className="flex justify-end gap-3 pt-2">
              <button
                type="button"
                onClick={() => setPasswordOpen(false)}
                className="app-button app-button-secondary rounded-xl px-4 py-2.5 text-xs font-semibold"
              >
                Cancel
              </button>

              <button
                type="button"
                onClick={handlePasswordChange}
                disabled={
                  !currentPassword ||
                  !newPassword ||
                  !confirmPassword ||
                  newPassword !== confirmPassword
                }
                className="app-button app-button-primary rounded-xl px-4 py-2.5 text-xs font-semibold disabled:cursor-not-allowed disabled:opacity-40"
              >
                Update Password
              </button>
            </div>
          </div>
        </Modal>
      )}

      {/* 2FA MODAL */}
      {twoFactorOpen && (
        <Modal
          title="Two-factor Authentication"
          description="Add an extra layer of protection to your account."
          onClose={() => setTwoFactorOpen(false)}
        >
          <div className="rounded-2xl border border-border bg-muted p-5">
            <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-primary text-primary-foreground">
              <ShieldCheck size={21} />
            </div>

            <h3 className="mt-4 text-sm font-semibold">
              Protect your account
            </h3>

            <p className="mt-2 text-xs leading-5 text-muted-foreground">
              Two-factor authentication adds another verification step
              when signing in.
            </p>
          </div>

          <div className="mt-5 flex justify-end gap-3">
            <button
              type="button"
              onClick={() => setTwoFactorOpen(false)}
              className="app-button app-button-secondary rounded-xl px-4 py-2.5 text-xs font-semibold"
            >
              Cancel
            </button>

            <button
              type="button"
              onClick={() => setTwoFactorOpen(false)}
              className="app-button app-button-primary rounded-xl px-4 py-2.5 text-xs font-semibold"
            >
              Continue Setup
            </button>
          </div>
        </Modal>
      )}

      {/* SESSIONS MODAL */}
      {sessionsOpen && (
        <Modal
          title="Active Sessions"
          description="Devices currently signed into your account."
          onClose={() => setSessionsOpen(false)}
        >
          <div className="space-y-3">
            {sessions.map((session) => (
              <SessionRow
                key={session.device}
                session={session}
                compact
              />
            ))}
          </div>

          <button
            type="button"
            onClick={() => setSessionsOpen(false)}
            className="app-button app-button-secondary mt-5 w-full rounded-xl py-2.5 text-xs font-semibold"
          >
            Done
          </button>
        </Modal>
      )}

      {/* DELETE MODAL */}
      {deleteOpen && (
        <Modal
          title="Delete Account"
          description="This action cannot be undone."
          onClose={() => setDeleteOpen(false)}
        >
          <div className="rounded-2xl border border-destructive/30 bg-destructive/5 p-4">
            <div className="flex gap-3">
              <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-destructive/10 text-destructive">
                <AlertTriangle size={17} />
              </div>

              <div>
                <p className="text-sm font-semibold text-destructive">
                  Delete your account?
                </p>
                <p className="mt-1 text-xs leading-5 text-muted-foreground">
                  This is currently a frontend-only action. No real account
                  will be deleted yet.
                </p>
              </div>
            </div>
          </div>

          <div className="mt-5 flex justify-end gap-3">
            <button
              type="button"
              onClick={() => setDeleteOpen(false)}
              className="app-button app-button-secondary rounded-xl px-4 py-2.5 text-xs font-semibold"
            >
              Cancel
            </button>

            <button
              type="button"
              onClick={() => setDeleteOpen(false)}
              className="app-button app-button-danger rounded-xl px-4 py-2.5 text-xs font-semibold"
            >
              Delete Account
            </button>
          </div>
        </Modal>
      )}
    </main>
  );
}

/* =====================================================
   COMPONENTS
===================================================== */

function SectionHeader({
  icon,
  title,
  description,
}: {
  icon: ReactNode;
  title: string;
  description: string;
}) {
  return (
    <div className="border-b border-border px-5 py-5 sm:px-7">
      <div className="flex items-center gap-3">
        <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-primary/10 text-primary">
          {icon}
        </div>

        <div>
          <h2 className="font-semibold">{title}</h2>
          <p className="mt-0.5 text-xs text-muted-foreground">
            {description}
          </p>
        </div>
      </div>
    </div>
  );
}

function ActionRow({
  icon,
  title,
  description,
  action,
  onClick,
}: {
  icon: ReactNode;
  title: string;
  description: string;
  action: ReactNode;
  onClick?: () => void;
}) {
  return (
    <div className="flex items-center justify-between gap-4 rounded-2xl border border-border bg-muted/50 p-4">
      <div className="flex min-w-0 items-center gap-3">
        <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-border bg-card text-primary shadow-sm">
          {icon}
        </div>

        <div className="min-w-0">
          <p className="text-sm font-semibold">{title}</p>
          <p className="mt-1 text-xs leading-5 text-muted-foreground">
            {description}
          </p>
        </div>
      </div>

      {typeof action === "string" ? (
        <button
          type="button"
          onClick={onClick}
          className="app-button app-button-secondary shrink-0 rounded-xl px-3.5 py-2 text-xs font-semibold"
        >
          {action}
        </button>
      ) : (
        action
      )}
    </div>
  );
}

function ToggleRow({
  title,
  description,
  checked,
  onChange,
}: {
  title: string;
  description: string;
  checked: boolean;
  onChange: (value: boolean) => void;
}) {
  return (
    <div className="flex items-center justify-between gap-5 rounded-2xl border border-border bg-muted/50 p-4">
      <div>
        <p className="text-sm font-semibold">{title}</p>
        <p className="mt-1 text-xs leading-5 text-muted-foreground">
          {description}
        </p>
      </div>

      <Toggle checked={checked} onChange={onChange} />
    </div>
  );
}

function Toggle({
  checked,
  onChange,
}: {
  checked: boolean;
  onChange: (value: boolean) => void;
}) {
  return (
    <button
      type="button"
      onClick={() => onChange(!checked)}
      className={`relative h-6 w-11 shrink-0 rounded-full transition ${
        checked ? "bg-primary" : "bg-muted-foreground/30"
      }`}
      aria-pressed={checked}
    >
      <span
        className={`absolute top-1 h-4 w-4 rounded-full bg-white shadow-sm transition ${
          checked ? "left-6" : "left-1"
        }`}
      />
    </button>
  );
}

function SessionRow({
  session,
  compact = false,
}: {
  session: Session;
  compact?: boolean;
}) {
  return (
    <div
      className={`flex items-center justify-between gap-4 ${
        compact
          ? "rounded-2xl border border-border p-4"
          : "px-5 py-4 sm:px-7"
      }`}
    >
      <div className="flex min-w-0 items-center gap-3">
        <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary">
          {session.icon === "mobile" ? (
            <Smartphone size={17} />
          ) : (
            <Monitor size={17} />
          )}
        </div>

        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <p className="truncate text-xs font-semibold">
              {session.device}
            </p>

            {session.current && (
              <span className="app-status app-status-online rounded-full px-2 py-0.5 text-[8px] font-bold">
                Current
              </span>
            )}
          </div>

          <p className="mt-1 text-[10px] text-muted-foreground">
            {session.location}
          </p>
        </div>
      </div>

      <div className="hidden shrink-0 items-center gap-1.5 text-[10px] text-muted-foreground sm:flex">
        <Clock3 size={12} />
        {session.lastActive}
      </div>
    </div>
  );
}

function ReadOnlyField({
  label,
  value,
  icon,
}: {
  label: string;
  value: string;
  icon?: ReactNode;
}) {
  return (
    <div>
      <span className="mb-2 block text-sm font-semibold">{label}</span>

      <div className="app-control flex h-11 items-center gap-2 rounded-xl px-3.5 text-sm">
        {icon && <span className="text-muted-foreground">{icon}</span>}
        <span className="truncate">{value}</span>
      </div>
    </div>
  );
}

function SummaryRow({
  label,
  value,
  status = false,
}: {
  label: string;
  value: string;
  status?: boolean;
}) {
  return (
    <div className="flex items-center justify-between gap-4">
      <span className="text-xs text-muted-foreground">{label}</span>

      {status ? (
        <span className="flex items-center gap-1.5 text-xs font-semibold text-primary">
          <span className="h-1.5 w-1.5 rounded-full bg-primary" />
          {value}
        </span>
      ) : (
        <span className="max-w-[180px] truncate text-right text-xs font-semibold">
          {value}
        </span>
      )}
    </div>
  );
}

function InputField({
  label,
  type,
  value,
  onChange,
}: {
  label: string;
  type: string;
  value: string;
  onChange: (value: string) => void;
}) {
  return (
    <label className="block">
      <span className="mb-2 block text-sm font-semibold">{label}</span>

      <input
        type={type}
        value={value}
        onChange={(event) => onChange(event.target.value)}
        className="app-control h-11 w-full rounded-xl px-3.5 text-sm outline-none transition focus:border-ring focus:ring-4 focus:ring-ring/15"
      />
    </label>
  );
}

function Modal({
  title,
  description,
  children,
  onClose,
}: {
  title: string;
  description: string;
  children: ReactNode;
  onClose: () => void;
}) {
  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/50 p-4 backdrop-blur-sm">
      <div className="w-full max-w-lg overflow-hidden rounded-3xl border border-border bg-card text-card-foreground shadow-2xl">
        <div className="border-b border-border px-5 py-5 sm:px-7">
          <div className="flex items-start justify-between gap-4">
            <div>
              <h2 className="text-lg font-semibold">{title}</h2>
              <p className="mt-1 text-xs leading-5 text-muted-foreground">
                {description}
              </p>
            </div>

            <button
              type="button"
              onClick={onClose}
              className="rounded-lg px-2 py-1 text-xs text-muted-foreground transition hover:bg-muted"
              aria-label="Close"
            >
              ✕
            </button>
          </div>
        </div>

        <div className="p-5 sm:p-7">{children}</div>
      </div>
    </div>
  );
}
