"use client";

import { UserRound, Mail, Phone } from "lucide-react";
import {
  SettingsCard,
  SettingsField,
  SectionHeading,
} from "./settings-ui";

export type AccountSettingsData = {
  fullName: string;
  email: string;
  phone: string;
};

type Props = {
  data: AccountSettingsData;
  onChange: (key: keyof AccountSettingsData, value: string) => void;
  disabled?: boolean;
};

export default function AccountSettings({
  data,
  onChange,
  disabled = false,
}: Props) {
  return (
    <div>
      <SectionHeading
        title="Account information"
        description="Manage your personal account details."
      />

      <SettingsCard
        title="Personal details"
        description="Your account information."
      >
        <div className="grid gap-5 md:grid-cols-2">
          <SettingsField
            label="Full name"
            value={data.fullName}
            placeholder="Enter your full name"
            disabled={disabled}
            onChange={(event) =>
              onChange("fullName", event.target.value)
            }
          />

          <SettingsField
            label="Email address"
            value={data.email}
            type="email"
            placeholder="Enter your email"
            disabled={disabled}
            onChange={(event) =>
              onChange("email", event.target.value)
            }
          />

          <SettingsField
            label="Phone number"
            value={data.phone}
            type="tel"
            placeholder="Enter your phone number"
            disabled={disabled}
            onChange={(event) =>
              onChange("phone", event.target.value)
            }
          />
        </div>
      </SettingsCard>
    </div>
  );
}