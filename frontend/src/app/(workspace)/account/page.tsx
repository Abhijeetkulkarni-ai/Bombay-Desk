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
    <main className="min-h-screen bg-[#f6f8f5] text-[#17231d]">
      <div className="p-5 sm:p-8">
        {/* PAGE HEADER */}
        <div className="mb-7">
          <div className="mb-2 flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.16em] text-[#6d786f]">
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

              <p className="mt-2 max-w-xl text-sm leading-6 text-[#758178]">
                Manage your account, security, notifications and active
                sessions.
              </p>
            </div>

            <button
              type="button"
              onClick={handleSave}
              className="inline-flex h-11 items-center justify-center gap-2 rounded-xl bg-[#17231d] px-5 text-sm font-semibold text-white transition hover:bg-[#246b45]"
            >
              {saved ? <Check size={16} /> : <Save size={16} />}
              {saved ? "Saved" : "Save Changes"}
            </button>
          </div>
        </div>

        {/* SUCCESS MESSAGE */}
        {saved && (
          <div className="mb-5 flex items-center gap-3 rounded-2xl border border-[#cfe1d4] bg-[#edf7ef] px-4 py-3 text-sm font-medium text-[#246b45]">
            <div className="flex h-7 w-7 items-center justify-center rounded-full bg-[#246b45] text-white">
              <Check size={15} />
            </div>

            Account settings saved successfully.
          </div>
        )}

        <div className="grid gap-6 xl:grid-cols-[minmax(0,1fr)_340px]">
          {/* LEFT */}
          <div className="space-y-6">
            {/* ACCOUNT INFORMATION */}
            <section className="rounded-3xl border border-[#e0e6df] bg-white shadow-[0_8px_30px_rgba(20,40,28,0.04)]">
              <SectionHeader
                icon={<UserRound size={18} />}
                title="Account information"
                description="Basic information associated with your account."
              />

              <div className="p-5 sm:p-7">
                <div className="flex items-center gap-4">
                  <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-[#063b2c] text-lg font-bold text-[#dff18e]">
                    JD
                  </div>

                  <div>
                    <p className="text-sm font-semibold">John Doe</p>

                    <p className="mt-1 text-xs text-[#89938b]">
                      Restaurant Owner
                    </p>

                    <a
                      href="/profile"
                      className="mt-2 inline-block text-xs font-semibold text-[#246b45] hover:underline"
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
            <section className="rounded-3xl border border-[#e0e6df] bg-white shadow-[0_8px_30px_rgba(20,40,28,0.04)]">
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
            <section className="rounded-3xl border border-[#e0e6df] bg-white shadow-[0_8px_30px_rgba(20,40,28,0.04)]">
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
            <section className="rounded-3xl border border-[#e0e6df] bg-white shadow-[0_8px_30px_rgba(20,40,28,0.04)]">
              <SectionHeader
                icon={<Laptop size={18} />}
                title="Active sessions"
                description="Review the devices currently signed into your account."
              />

              <div className="divide-y divide-[#edf0ed]">
                {sessions.map((session) => (
                  <SessionRow
                    key={session.device}
                    session={session}
                  />
                ))}
              </div>

              <div className="border-t border-[#e8ece8] p-5 sm:px-7">
                <button
                  type="button"
                  onClick={() => setSessionsOpen(true)}
                  className="text-xs font-semibold text-[#246b45] hover:underline"
                >
                  Manage all sessions
                </button>
              </div>
            </section>

            {/* DANGER ZONE */}
            <section className="rounded-3xl border border-[#ead9d9] bg-white">
              <div className="border-b border-[#f0dfdf] px-5 py-5 sm:px-7">
                <div className="flex items-center gap-3">
                  <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#fff0f0] text-[#b44747]">
                    <AlertTriangle size={18} />
                  </div>

                  <div>
                    <h2 className="font-semibold">Danger zone</h2>

                    <p className="mt-0.5 text-xs text-[#8b7979]">
                      Irreversible account actions.
                    </p>
                  </div>
                </div>
              </div>

              <div className="flex flex-col justify-between gap-4 p-5 sm:flex-row sm:items-center sm:p-7">
                <div>
                  <p className="text-sm font-semibold">
                    Delete account
                  </p>

                  <p className="mt-1 max-w-xl text-xs leading-5 text-[#89938b]">
                    Permanently remove your user account and access.
                  </p>
                </div>

                <button
                  type="button"
                  onClick={() => setDeleteOpen(true)}
                  className="inline-flex h-10 shrink-0 items-center justify-center rounded-xl border border-[#e4caca] px-4 text-xs font-semibold text-[#b44747] transition hover:bg-[#fff5f5]"
                >
                  Delete Account
                </button>
              </div>
            </section>
          </div>

          {/* RIGHT */}
          <div className="space-y-6">
            {/* ACCOUNT CARD */}
            <section className="overflow-hidden rounded-3xl border border-[#e0e6df] bg-white">
              <div className="bg-[#063b2c] p-6 text-white">
                <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-[#dff18e] text-lg font-bold text-[#063b2c]">
                  JD
                </div>

                <p className="mt-5 text-[10px] font-bold uppercase tracking-[0.15em] text-white/40">
                  Account
                </p>

                <h2 className="mt-2 text-xl font-semibold">
                  John Doe
                </h2>

                <p className="mt-1 text-sm text-white/50">
                  john@thegreentable.in
                </p>
              </div>

              <div className="space-y-4 p-5">
                <SummaryRow
                  label="Role"
                  value="Restaurant Owner"
                />

                <SummaryRow
                  label="Workspace"
                  value="The Green Table"
                />

                <SummaryRow
                  label="Branch"
                  value="Main Branch"
                />

                <SummaryRow
                  label="Status"
                  value="Active"
                  status
                />
              </div>
            </section>

            {/* SECURITY STATUS */}
            <section className="rounded-3xl border border-[#e0e6df] bg-white p-5">
              <div className="flex items-start gap-3">
                <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#edf5ef] text-[#246b45]">
                  <ShieldCheck size={17} />
                </div>

                <div>
                  <h3 className="text-sm font-semibold">
                    Security status
                  </h3>

                  <p className="mt-1 text-xs leading-5 text-[#89938b]">
                    Your account security is currently being monitored.
                  </p>
                </div>
              </div>

              <div className="mt-5 rounded-2xl bg-[#f5f8f5] p-4">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-semibold">
                    Password
                  </span>

                  <span className="rounded-full bg-[#e7f3e9] px-2 py-1 text-[9px] font-bold text-[#246b45]">
                    Protected
                  </span>
                </div>

                <div className="mt-3 h-1.5 overflow-hidden rounded-full bg-[#dfe6df]">
                  <div className="h-full w-[82%] rounded-full bg-[#246b45]" />
                </div>

                <p className="mt-2 text-[10px] text-[#89938b]">
                  Last changed 30 days ago
                </p>
              </div>

              <div className="mt-3 rounded-2xl border border-[#e1e7e1] p-4">
                <div className="flex items-center justify-between gap-3">
                  <span className="text-xs font-semibold">
                    Two-factor authentication
                  </span>

                  <span className="rounded-full bg-[#fff4df] px-2 py-1 text-[9px] font-bold text-[#9b6a1d]">
                    Not enabled
                  </span>
                </div>

                <button
                  type="button"
                  onClick={() => setTwoFactorOpen(true)}
                  className="mt-3 text-xs font-semibold text-[#246b45] hover:underline"
                >
                  Enable 2FA
                </button>
              </div>
            </section>

            {/* QUICK LINKS */}
            <section className="rounded-3xl border border-[#e0e6df] bg-white p-5">
              <p className="text-[10px] font-bold uppercase tracking-[0.14em] text-[#8b968e]">
                Quick links
              </p>

              <div className="mt-4 space-y-2">
                <a
                  href="/profile"
                  className="flex items-center justify-between rounded-xl border border-[#e1e7e1] px-3 py-3 text-xs font-semibold transition hover:bg-[#f7f9f7]"
                >
                  <span className="flex items-center gap-2">
                    <UserRound
                      size={15}
                      className="text-[#246b45]"
                    />
                    My Profile
                  </span>

                  <ChevronRight
                    size={14}
                    className="text-[#89938b]"
                  />
                </a>

                <a
                  href="/settings"
                  className="flex items-center justify-between rounded-xl border border-[#e1e7e1] px-3 py-3 text-xs font-semibold transition hover:bg-[#f7f9f7]"
                >
                  <span className="flex items-center gap-2">
                    <Settings
                      size={15}
                      className="text-[#246b45]"
                    />
                    Restaurant Settings
                  </span>

                  <ChevronRight
                    size={14}
                    className="text-[#89938b]"
                  />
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

            {confirmPassword &&
              newPassword !== confirmPassword && (
                <p className="text-xs font-medium text-[#b44747]">
                  Passwords do not match.
                </p>
              )}

            <div className="flex justify-end gap-3 pt-2">
              <button
                type="button"
                onClick={() => setPasswordOpen(false)}
                className="rounded-xl border border-[#dfe6df] px-4 py-2.5 text-xs font-semibold"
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
                className="rounded-xl bg-[#246b45] px-4 py-2.5 text-xs font-semibold text-white disabled:cursor-not-allowed disabled:opacity-40"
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
          <div className="rounded-2xl border border-[#dfe7df] bg-[#f7faf7] p-5">
            <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-[#063b2c] text-[#dff18e]">
              <ShieldCheck size={21} />
            </div>

            <h3 className="mt-4 text-sm font-semibold">
              Protect your account
            </h3>

            <p className="mt-2 text-xs leading-5 text-[#7d897f]">
              Two-factor authentication adds another verification step
              when signing in.
            </p>
          </div>

          <div className="mt-5 flex justify-end gap-3">
            <button
              type="button"
              onClick={() => setTwoFactorOpen(false)}
              className="rounded-xl border border-[#dfe6df] px-4 py-2.5 text-xs font-semibold"
            >
              Cancel
            </button>

            <button
              type="button"
              onClick={() => setTwoFactorOpen(false)}
              className="rounded-xl bg-[#246b45] px-4 py-2.5 text-xs font-semibold text-white"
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
            className="mt-5 w-full rounded-xl border border-[#dfe6df] py-2.5 text-xs font-semibold"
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
          <div className="rounded-2xl border border-[#efd6d6] bg-[#fff7f7] p-4">
            <div className="flex gap-3">
              <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#ffe8e8] text-[#b44747]">
                <AlertTriangle size={17} />
              </div>

              <div>
                <p className="text-sm font-semibold text-[#8f3737]">
                  Delete your account?
                </p>

                <p className="mt-1 text-xs leading-5 text-[#9a6d6d]">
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
              className="rounded-xl border border-[#dfe6df] px-4 py-2.5 text-xs font-semibold"
            >
              Cancel
            </button>

            <button
              type="button"
              onClick={() => setDeleteOpen(false)}
              className="rounded-xl bg-[#b44747] px-4 py-2.5 text-xs font-semibold text-white"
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
    <div className="border-b border-[#e8ece8] px-5 py-5 sm:px-7">
      <div className="flex items-center gap-3">
        <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#edf5ef] text-[#246b45]">
          {icon}
        </div>

        <div>
          <h2 className="font-semibold">{title}</h2>

          <p className="mt-0.5 text-xs text-[#7d897f]">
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
    <div className="flex items-center justify-between gap-4 rounded-2xl border border-[#e1e7e1] bg-[#fafcfb] p-4">
      <div className="flex min-w-0 items-center gap-3">
        <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-white text-[#246b45] shadow-sm">
          {icon}
        </div>

        <div className="min-w-0">
          <p className="text-sm font-semibold">{title}</p>

          <p className="mt-1 text-xs leading-5 text-[#7d897f]">
            {description}
          </p>
        </div>
      </div>

      {typeof action === "string" ? (
        <button
          type="button"
          onClick={onClick}
          className="shrink-0 rounded-xl border border-[#dfe6df] bg-white px-3.5 py-2 text-xs font-semibold text-[#246b45] transition hover:bg-[#f1f6f2]"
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
    <div className="flex items-center justify-between gap-5 rounded-2xl border border-[#e1e7e1] bg-[#fafcfb] p-4">
      <div>
        <p className="text-sm font-semibold">{title}</p>

        <p className="mt-1 text-xs leading-5 text-[#7d897f]">
          {description}
        </p>
      </div>

      <Toggle
        checked={checked}
        onChange={onChange}
      />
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
        checked ? "bg-[#246b45]" : "bg-[#d8dfd9]"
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
          ? "rounded-2xl border border-[#e1e7e1] p-4"
          : "px-5 py-4 sm:px-7"
      }`}
    >
      <div className="flex min-w-0 items-center gap-3">
        <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#edf5ef] text-[#246b45]">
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
              <span className="rounded-full bg-[#e7f3e9] px-2 py-0.5 text-[8px] font-bold text-[#246b45]">
                Current
              </span>
            )}
          </div>

          <p className="mt-1 text-[10px] text-[#89938b]">
            {session.location}
          </p>
        </div>
      </div>

      <div className="hidden shrink-0 items-center gap-1.5 text-[10px] text-[#89938b] sm:flex">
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
      <span className="mb-2 block text-sm font-semibold">
        {label}
      </span>

      <div className="flex h-11 items-center gap-2 rounded-xl border border-[#e1e7e1] bg-[#f8faf8] px-3.5 text-sm text-[#68756c]">
        {icon && (
          <span className="text-[#89958d]">
            {icon}
          </span>
        )}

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
      <span className="text-xs text-[#89938b]">
        {label}
      </span>

      {status ? (
        <span className="flex items-center gap-1.5 text-xs font-semibold text-[#246b45]">
          <span className="h-1.5 w-1.5 rounded-full bg-[#63a36e]" />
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
      <span className="mb-2 block text-sm font-semibold">
        {label}
      </span>

      <input
        type={type}
        value={value}
        onChange={(event) => onChange(event.target.value)}
        className="h-11 w-full rounded-xl border border-[#dfe6df] bg-white px-3.5 text-sm outline-none transition focus:border-[#246b45] focus:ring-4 focus:ring-[#246b45]/10"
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
    <div className="fixed inset-0 z-[100] flex items-center justify-center bg-[#063b2c]/30 p-4 backdrop-blur-sm">
      <div className="w-full max-w-lg overflow-hidden rounded-3xl border border-[#dfe6df] bg-white shadow-2xl">
        <div className="border-b border-[#e8ece8] px-5 py-5 sm:px-7">
          <div className="flex items-start justify-between gap-4">
            <div>
              <h2 className="text-lg font-semibold">
                {title}
              </h2>

              <p className="mt-1 text-xs leading-5 text-[#7d897f]">
                {description}
              </p>
            </div>

            <button
              type="button"
              onClick={onClose}
              className="rounded-lg px-2 py-1 text-xs text-[#89938b] hover:bg-[#f4f6f4]"
              aria-label="Close"
            >
              ✕
            </button>
          </div>
        </div>

        <div className="p-5 sm:p-7">
          {children}
        </div>
      </div>
    </div>
  );
}