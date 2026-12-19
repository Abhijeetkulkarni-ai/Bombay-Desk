"use client";

import {
  Users,
  UserPlus,
  ShieldCheck,
} from "lucide-react";

import {
  SettingsCard,
  SettingsToggle,
  SectionHeading,
} from "./settings-ui";

export interface StaffSettingsData {
  enableStaffManagement: boolean;
  requireStaffLogin: boolean;
  allowStaffPINLogin: boolean;
  trackStaffActivity: boolean;
  allowMultipleSessions: boolean;
}

interface StaffSettingsProps {
  data: StaffSettingsData;
  onChange: (field: keyof StaffSettingsData, value: boolean) => void;
  disabled?: boolean;
}

export function StaffSettings({
  data,
  onChange,
  disabled = false,
}: StaffSettingsProps) {
  return (
    <div>
      <SectionHeading
        title="Staff settings"
        description="Configure staff access and account behavior for your restaurant."
      />

      <SettingsCard
        title="Staff management"
        description="Control how staff members access the POS."
      >
        <div className="mb-4 flex items-center gap-3 rounded-lg bg-[#f1f5ef] p-4">
          <div className="flex h-10 w-10 items-center justify-center rounded-lg ">
            <Users className="h-5 w-5" />
          </div>
          <div>
            <p className="text-sm font-medium text-[#34483a]">
              Staff access controls
            </p>
            <p className="mt-1 text-xs text-[#879188]">
              Manage staff login and activity preferences.
            </p>
          </div>
        </div>

        <div className="divide-y divide-[#edf0eb]">
          <SettingsToggle
            label="Enable staff management"
            description="Allow staff accounts to be managed for this restaurant."
            checked={data.enableStaffManagement}
            onChange={(value) => onChange("enableStaffManagement", value)}
            disabled={disabled}
          />

          <SettingsToggle
            label="Require staff login"
            description="Require staff members to authenticate before using the POS."
            checked={data.requireStaffLogin}
            onChange={(value) => onChange("requireStaffLogin", value)}
            disabled={disabled}
          />

          <SettingsToggle
            label="Allow PIN login"
            description="Allow staff to sign in using an assigned PIN."
            checked={data.allowStaffPINLogin}
            onChange={(value) => onChange("allowStaffPINLogin", value)}
            disabled={disabled}
          />
        </div>
      </SettingsCard>

      <SettingsCard
        title="Staff activity"
        description="Configure staff session and activity preferences."
      >
        <div className="mb-3 flex items-center gap-3">
          <ShieldCheck className="h-5 w-5 text-[#527642]" />
          <p className="text-sm font-medium text-[#34483a]">
            Account security
          </p>
        </div>

        <div className="divide-y divide-[#edf0eb]">
          <SettingsToggle
            label="Track staff activity"
            description="Keep track of staff actions where activity logging is supported."
            checked={data.trackStaffActivity}
            onChange={(value) => onChange("trackStaffActivity", value)}
            disabled={disabled}
          />

          <SettingsToggle
            label="Allow multiple sessions"
            description="Allow a staff account to remain signed in on multiple devices."
            checked={data.allowMultipleSessions}
            onChange={(value) => onChange("allowMultipleSessions", value)}
            disabled={disabled}
          />
        </div>
      </SettingsCard>
    </div>
  );
}
