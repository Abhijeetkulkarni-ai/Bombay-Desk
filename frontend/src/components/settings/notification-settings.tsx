"use client";

import {
  Bell,
  Mail,
  Smartphone,
  ClipboardList,
} from "lucide-react";

import {
  SettingsCard,
  SettingsToggle,
  SectionHeading,
} from "./settings-ui";

export interface NotificationSettingsData {
  enableNotifications: boolean;
  newOrderAlerts: boolean;
  orderReadyAlerts: boolean;
  orderCancelledAlerts: boolean;
  paymentAlerts: boolean;
  emailNotifications: boolean;
  pushNotifications: boolean;
}

interface NotificationSettingsProps {
  data: NotificationSettingsData;
  onChange: (
    field: keyof NotificationSettingsData,
    value: boolean
  ) => void;
  disabled?: boolean;
}

export function NotificationSettings({
  data,
  onChange,
  disabled = false,
}: NotificationSettingsProps) {
  return (
    <div>
      <SectionHeading
        title="Notifications"
        description="Manage alerts and updates for your restaurant operations."
      />

      <SettingsCard
        title="Notification preferences"
        description="Choose which operational events should trigger notifications."
      >
        <div className="divide-y divide-[#edf0eb]">
          <SettingsToggle
            label="Enable notifications"
            description="Turn restaurant notifications on or off."
            checked={data.enableNotifications}
            onChange={(value) => onChange("enableNotifications", value)}
            disabled={disabled}
          />

          <SettingsToggle
            label="New order alerts"
            description="Get notified when a new order arrives."
            checked={data.newOrderAlerts}
            onChange={(value) => onChange("newOrderAlerts", value)}
            disabled={disabled || !data.enableNotifications}
          />

          <SettingsToggle
            label="Order ready alerts"
            description="Get notified when an order is marked ready."
            checked={data.orderReadyAlerts}
            onChange={(value) => onChange("orderReadyAlerts", value)}
            disabled={disabled || !data.enableNotifications}
          />

          <SettingsToggle
            label="Order cancellation alerts"
            description="Get notified when an order is cancelled."
            checked={data.orderCancelledAlerts}
            onChange={(value) => onChange("orderCancelledAlerts", value)}
            disabled={disabled || !data.enableNotifications}
          />

          <SettingsToggle
            label="Payment alerts"
            description="Get notified about payment updates."
            checked={data.paymentAlerts}
            onChange={(value) => onChange("paymentAlerts", value)}
            disabled={disabled || !data.enableNotifications}
          />
        </div>
      </SettingsCard>

      <SettingsCard
        title="Delivery channels"
        description="Choose where supported notifications should be delivered."
      >
        <div className="mb-3 flex items-center gap-3">
          <Bell className="h-5 w-5 text-[#527642]" />
          <p className="text-sm font-medium text-[#34483a]">
            Notification channels
          </p>
        </div>

        <div className="divide-y divide-[#edf0eb]">
          <SettingsToggle
            label="Email notifications"
            description="Receive supported alerts by email."
            checked={data.emailNotifications}
            onChange={(value) => onChange("emailNotifications", value)}
            disabled={disabled || !data.enableNotifications}
          />

          <SettingsToggle
            label="Push notifications"
            description="Receive supported alerts on enabled devices."
            checked={data.pushNotifications}
            onChange={(value) => onChange("pushNotifications", value)}
            disabled={disabled || !data.enableNotifications}
          />
        </div>
      </SettingsCard>
    </div>
  );
}
