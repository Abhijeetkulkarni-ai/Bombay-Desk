"use client";

import {
  SettingsCard,
  SettingsField,
  SettingsToggle,
  SectionHeading,
} from "./settings-ui";

export interface OrderSettingsData {
  autoAcceptOrders: boolean;
  allowOrderCancellation: boolean;
  notifyNewOrders: boolean;
  notifyOrderReady: boolean;
  notifyOrderCompleted: boolean;
  defaultPreparationTime: string;
  orderPrefix: string;
}

interface OrderSettingsProps {
  data: OrderSettingsData;
  onChange: (field: keyof OrderSettingsData, value: boolean | string) => void;
  disabled?: boolean;
}

export function OrderSettings({
  data,
  onChange,
  disabled = false,
}: OrderSettingsProps) {
  return (
    <div>
      <SectionHeading
        title="Order settings"
        description="Configure how incoming restaurant orders are accepted and processed."
      />

      <SettingsCard
        title="Order processing"
        description="Control the default behavior of incoming orders."
      >
        <div className="divide-y divide-[#edf0eb]">
          <SettingsToggle
            label="Automatically accept orders"
            description="Accept incoming orders automatically instead of requiring manual approval."
            checked={data.autoAcceptOrders}
            onChange={(value) => onChange("autoAcceptOrders", value)}
            disabled={disabled}
          />

          <SettingsToggle
            label="Allow order cancellation"
            description="Allow authorized staff to cancel orders."
            checked={data.allowOrderCancellation}
            onChange={(value) => onChange("allowOrderCancellation", value)}
            disabled={disabled}
          />
        </div>
      </SettingsCard>

      <SettingsCard
        title="Order notifications"
        description="Choose which order events should trigger notifications."
      >
        <div className="divide-y divide-[#edf0eb]">
          <SettingsToggle
            label="New orders"
            description="Notify staff when a new order arrives."
            checked={data.notifyNewOrders}
            onChange={(value) => onChange("notifyNewOrders", value)}
            disabled={disabled}
          />

          <SettingsToggle
            label="Order ready"
            description="Notify staff when an order is marked ready."
            checked={data.notifyOrderReady}
            onChange={(value) => onChange("notifyOrderReady", value)}
            disabled={disabled}
          />

          <SettingsToggle
            label="Order completed"
            description="Notify staff when an order is completed."
            checked={data.notifyOrderCompleted}
            onChange={(value) => onChange("notifyOrderCompleted", value)}
            disabled={disabled}
          />
        </div>
      </SettingsCard>

      <SettingsCard
        title="Order defaults"
        description="Set default order identification and preparation values."
      >
        <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
          <SettingsField
            label="Default preparation time (minutes)"
            type="number"
            min={0}
            placeholder="e.g. 20"
            value={data.defaultPreparationTime}
            onChange={(event) =>
              onChange("defaultPreparationTime", event.target.value)
            }
            disabled={disabled}
          />

          <SettingsField
            label="Order number prefix"
            placeholder="e.g. ORD"
            value={data.orderPrefix}
            onChange={(event) => onChange("orderPrefix", event.target.value)}
            disabled={disabled}
          />
        </div>
      </SettingsCard>
    </div>
  );
}
