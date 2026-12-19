"use client";

import {
  ShieldCheck,
  Settings,
  ClipboardList,
  BarChart3,
  Users,
} from "lucide-react";

import {
  SettingsCard,
  SettingsToggle,
  SectionHeading,
} from "./settings-ui";

export interface PermissionSettingsData {
  allowMenuManagement: boolean;
  allowOrderManagement: boolean;
  allowReportsAccess: boolean;
  allowStaffManagement: boolean;
  allowSettingsAccess: boolean;
}

interface PermissionSettingsProps {
  data: PermissionSettingsData;
  onChange: (
    field: keyof PermissionSettingsData,
    value: boolean
  ) => void;
  disabled?: boolean;
}

const permissions = [
  {
    key: "allowMenuManagement" as const,
    label: "Menu management",
    description: "Allow access to menu items, categories and pricing.",
    icon: ClipboardList,
  },
  {
    key: "allowOrderManagement" as const,
    label: "Order management",
    description: "Allow staff to manage restaurant orders.",
    icon: ClipboardList,
  },
  {
    key: "allowReportsAccess" as const,
    label: "Reports and analytics",
    description: "Allow access to sales reports and business analytics.",
    icon: BarChart3,
  },
  {
    key: "allowStaffManagement" as const,
    label: "Staff management",
    description: "Allow staff accounts and staff details to be managed.",
    icon: Users,
  },
  {
    key: "allowSettingsAccess" as const,
    label: "Settings access",
    description: "Allow access to restaurant configuration.",
    icon: Settings,
  },
];

export function PermissionSettings({
  data,
  onChange,
  disabled = false,
}: PermissionSettingsProps) {
  return (
    <div>
      <SectionHeading
        title="Permissions"
        description="Configure the permissions available to staff roles."
      />

      <SettingsCard
        title="Role permissions"
        description="Choose which areas staff roles can access."
      >
        <div className="mb-4 flex items-center gap-3 rounded-lg bg-[#f1f5ef] p-4">
          <ShieldCheck className="h-6 w-6 text-[#527642]" />
          <div>
            <p className="text-sm font-medium text-[#34483a]">
              Access control
            </p>
            <p className="mt-1 text-xs text-[#879188]">
              These controls require matching backend authorization.
            </p>
          </div>
        </div>

        <div className="divide-y divide-[#edf0eb]">
          {permissions.map((permission) => {
            const Icon = permission.icon;

            return (
              <div
                key={permission.key}
                className="flex items-center gap-3 py-3"
              >
                <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-[#f1f5ef] text-[#527642]">
                  <Icon className="h-4 w-4" />
                </div>

                <div className="min-w-0 flex-1">
                  <p className="text-sm font-medium text-[#34483a]">
                    {permission.label}
                  </p>
                  <p className="mt-1 text-xs text-[#879188]">
                    {permission.description}
                  </p>
                </div>

                <input
                  type="checkbox"
                  checked={data[permission.key]}
                  onChange={(event) =>
                    onChange(permission.key, event.target.checked)
                  }
                  disabled={disabled}
                  aria-label={permission.label}
                  className="h-4 w-4 shrink-0 accent-[#527642] disabled:cursor-not-allowed"
                />
              </div>
            );
          })}
        </div>
      </SettingsCard>
    </div>
  );
}
