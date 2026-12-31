"use client";

import {
  ShieldCheck,
  LockKeyhole,
  Monitor,
  Clock,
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
  isOwner?: boolean;
}

export function SecuritySettings({
  data,
  onChange,
  disabled = false,
  isOwner = false,
}: SecuritySettingsProps) {
  return (
    <div>
      <SectionHeading
        title="Security"
        description="Review account security preferences and sign-in protections."
      />

      <SettingsCard
        title="Account protection"
        description="Configure additional account security options."
      >
        <div className="mb-4 flex items-center gap-3 rounded-lg bg-[#f1f5ef] p-4">
          <ShieldCheck className="h-6 w-6 text-[#527642]" />
          <div>
            <p className="text-sm font-medium text-[#34483a]">
              Protect your restaurant account
            </p>
            <p className="mt-1 text-xs text-[#879188]">
              Security options depend on your authentication provider.
            </p>
          </div>
        </div>

        <div className="divide-y divide-[#edf0eb]">
          <SettingsToggle
            label="Strong password requirement"
            description="Require stronger passwords where supported."
            checked={data.requireStrongPassword}
            onChange={(value) => onChange("requireStrongPassword", value)}
            disabled={disabled}
          />

          <SettingsToggle
            label="Two-factor authentication"
            description="Require an additional verification step where supported."
            checked={data.enableTwoFactor}
            onChange={(value) => onChange("enableTwoFactor", value)}
            disabled={disabled}
          />
        </div>
      </SettingsCard>

      <SettingsCard
        title="Session security"
        description="Manage sign-in sessions and account activity alerts."
      >
        <div className="divide-y divide-[#edf0eb]">
          <SettingsToggle
            label="Automatic logout"
            description="Enable automatic session expiry where supported."
            checked={data.autoLogout}
            onChange={(value) => onChange("autoLogout", value)}
            disabled={disabled}
          />

          <SettingsToggle
            label="New login notifications"
            description="Receive an alert when a new account login is detected."
            checked={data.notifyNewLogin}
            onChange={(value) => onChange("notifyNewLogin", value)}
            disabled={disabled}
          />
        </div>
      </SettingsCard>

      <div className="flex flex-wrap gap-3 text-xs text-[#879188]">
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

            {isOwner && (
        <SettingsCard
          title="Staff device pairing"
          description="Control which devices can access your restaurant workspace."
        >
          <SettingsToggle
            label="Require paired devices for staff"
            description="When enabled, Managers and all other staff members must use a registered device. Restaurant Owners are always exempt."
            checked={data.requireStaffDevicePairing}
            onChange={(value) =>
              onChange("requireStaffDevicePairing", value)
            }
            disabled={disabled}
          />
        </SettingsCard>
      )}
    </div>
  );
}
