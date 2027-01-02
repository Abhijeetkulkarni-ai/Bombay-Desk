
"use client";

import {
  ShieldCheck,
  LockKeyhole,
  Monitor,
  Clock,
  Smartphone,
} from "lucide-react";

import {
  SettingsCard,
  SettingsToggle,
  SectionHeading,
} from "./settings-ui";

export interface SecuritySettingsData {
  requireStrongPassword: boolean;
  enableTwoFactor: boolean;
  autoLogout: boolean;
  notifyNewLogin: boolean;
  requireStaffDevicePairing: boolean;
}

interface SecuritySettingsProps {
  data: SecuritySettingsData;
  onChange: (
    field: keyof SecuritySettingsData,
    value: boolean
  ) => void;
  disabled?: boolean;
}

export function SecuritySettings({
  data,
  onChange,
  disabled = false,
}: SecuritySettingsProps) {
  return (
    <div className="w-full min-w-0">
      <SectionHeading
        title="Security"
        description="Review account security preferences and sign-in protections."
      />

      {/* ACCOUNT PROTECTION */}
      <SettingsCard
        title="Account protection"
        description="Configure additional security options for your restaurant account."
      >
        <div className="mb-4 flex min-w-0 items-start gap-3 rounded-lg border border-[var(--border)] bg-[var(--surface-raised)] p-4">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border border-[var(--border)] bg-[var(--surface)] text-[var(--accent)]">
            <ShieldCheck className="h-5 w-5" />
          </div>

          <div className="min-w-0">
            <p className="text-sm font-semibold text-[var(--ink)]">
              Protect your restaurant account
            </p>
            <p className="mt-1 text-xs leading-relaxed text-[var(--muted)]">
              Security options depend on the authentication provider and
              supported account features.
            </p>
          </div>
        </div>

        <div className="divide-y divide-[var(--border)]">
          <SettingsToggle
            label="Strong password requirement"
            description="Require stronger passwords where supported."
            checked={data.requireStrongPassword}
            onChange={(value) =>
              onChange("requireStrongPassword", value)
            }
            disabled={disabled}
          />

          <SettingsToggle
            label="Two-factor authentication"
            description="Require an additional verification step where supported."
            checked={data.enableTwoFactor}
            onChange={(value) =>
              onChange("enableTwoFactor", value)
            }
            disabled={disabled}
          />
        </div>
      </SettingsCard>

      {/* SESSION SECURITY */}
      <SettingsCard
        title="Session security"
        description="Manage sign-in sessions and account activity alerts."
      >
        <div className="divide-y divide-[var(--border)]">
          <SettingsToggle
            label="Automatic logout"
            description="Enable automatic session expiry where supported."
            checked={data.autoLogout}
            onChange={(value) =>
              onChange("autoLogout", value)
            }
            disabled={disabled}
          />

          <SettingsToggle
            label="New login notifications"
            description="Receive an alert when a new account login is detected."
            checked={data.notifyNewLogin}
            onChange={(value) =>
              onChange("notifyNewLogin", value)
            }
            disabled={disabled}
          />
        </div>
      </SettingsCard>

      {/* STAFF DEVICE SECURITY */}
      <SettingsCard
        title="Staff device pairing"
        description="Control which devices are allowed to access your restaurant workspace."
      >
        <div className="mb-3 flex min-w-0 items-start gap-3 rounded-lg border border-[var(--border)] bg-[var(--surface-raised)] p-4">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border border-[var(--border)] bg-[var(--surface)] text-[var(--accent)]">
            <Smartphone className="h-5 w-5" />
          </div>

          <div className="min-w-0">
            <p className="text-sm font-semibold text-[var(--ink)]">
              Device access control
            </p>
            <p className="mt-1 text-xs leading-relaxed text-[var(--muted)]">
              Restrict staff access to devices that have been successfully
              paired with your restaurant.
            </p>
          </div>
        </div>

        <SettingsToggle
          label="Require paired devices for staff"
          description="When enabled, Managers and all other staff members must use a registered device. Restaurant Owners are always exempt."
          checked={data.requireStaffDevicePairing}
          onChange={(value) =>
            onChange("requireStaffDevicePairing", value)
          }
          disabled={disabled}
        />

        <div className="mt-2 flex items-start gap-2 rounded-md border border-[var(--border)] bg-[var(--surface)] px-3 py-2.5">
          <LockKeyhole className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[var(--muted)]" />
          <p className="text-xs leading-relaxed text-[var(--muted)]">
            Only restaurant Owners can manage this security setting.
            Owners are not subject to staff device pairing.
          </p>
        </div>
      </SettingsCard>

      {/* SECURITY CATEGORIES */}
      <div className="flex flex-wrap items-center gap-x-5 gap-y-2 pb-2 text-xs text-[var(--muted)]">
        <span className="inline-flex items-center gap-1.5">
          <LockKeyhole className="h-3.5 w-3.5" />
          Authentication
        </span>

        <span className="inline-flex items-center gap-1.5">
          <Monitor className="h-3.5 w-3.5" />
          Sessions
        </span>

        <span className="inline-flex items-center gap-1.5">
          <Clock className="h-3.5 w-3.5" />
          Activity
        </span>
      </div>
    </div>
  );
}
