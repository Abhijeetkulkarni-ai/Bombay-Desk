
"use client";

import { useEffect, useState } from "react";
import {
  SettingsCard,
  SettingsSelect,
  SettingsToggle,
  SectionHeading,
} from "./settings-ui";

export interface POSSettingsData {
  autoPrint: boolean;
  soundAlerts: boolean;
  openDrawer: boolean;
  allowDiscounts: boolean;
  showOrderNumber: boolean;
  defaultOrderType: string;
  defaultPayment: string;
}

interface POSSettingsProps {
  data: POSSettingsData;
  onChange: (field: keyof POSSettingsData, value: boolean | string) => void;
  disabled?: boolean;
}

export function POSSettings({
  data,
  onChange,
  disabled = false,
}: POSSettingsProps) {
  const [isEditing, setIsEditing] = useState(false);
  const [draft, setDraft] = useState({
    defaultOrderType: data.defaultOrderType,
    defaultPayment: data.defaultPayment,
  });

  const [notice, setNotice] = useState("");

  useEffect(() => {
    if (!isEditing) {
      setDraft({
        defaultOrderType: data.defaultOrderType,
        defaultPayment: data.defaultPayment,
      });
    }
  }, [data.defaultOrderType, data.defaultPayment, isEditing]);

  const isDirty =
    draft.defaultOrderType !== data.defaultOrderType ||
    draft.defaultPayment !== data.defaultPayment;

  function updateField(
    field: "defaultOrderType" | "defaultPayment",
    value: string,
  ) {
    setDraft((current) => ({
      ...current,
      [field]: value,
    }));
  }

  function cancelEditing() {
    setDraft({
      defaultOrderType: data.defaultOrderType,
      defaultPayment: data.defaultPayment,
    });
    setIsEditing(false);
  }

  function saveChanges() {
    if (!isDirty) {
      setNotice("No changes to save");
      return;
    }

    if (draft.defaultOrderType !== data.defaultOrderType) {
      onChange("defaultOrderType", draft.defaultOrderType);
    }

    if (draft.defaultPayment !== data.defaultPayment) {
      onChange("defaultPayment", draft.defaultPayment);
    }

    setIsEditing(false);
    setNotice("POS settings saved");
  }

  useEffect(() => {
    if (!notice) return;

    const timer = window.setTimeout(() => setNotice(""), 2500);
    return () => window.clearTimeout(timer);
  }, [notice]);

  return (
    <div className="relative min-w-0">
      <SectionHeading
        title="Point of Sale"
        description="Configure billing behavior and default POS preferences."
      />

      {notice && (
        <div
          role="status"
          className="fixed right-5 top-5 z-[100] rounded-xl border border-[var(--border)] bg-[var(--surface)] px-4 py-3 text-sm font-medium text-[var(--ink)] shadow-lg"
        >
          {notice}
        </div>
      )}

      <SettingsCard
        title="Billing preferences"
        description="Control how your POS behaves during billing and payments."
      >
        <div className="divide-y divide-[#edf0eb]">
          <SettingsToggle
            label="Auto print receipt"
            description="Automatically print after successful payment."
            checked={data.autoPrint}
            onChange={(value) => onChange("autoPrint", value)}
            disabled={disabled}
          />

          <SettingsToggle
            label="POS sound alerts"
            description="Play a sound when orders or payments are completed."
            checked={data.soundAlerts}
            onChange={(value) => onChange("soundAlerts", value)}
            disabled={disabled}
          />

          <SettingsToggle
            label="Open cash drawer"
            description="Automatically open the cash drawer after cash transactions."
            checked={data.openDrawer}
            onChange={(value) => onChange("openDrawer", value)}
            disabled={disabled}
          />

          <SettingsToggle
            label="Allow discounts"
            description="Allow authorized staff to apply discounts during billing."
            checked={data.allowDiscounts}
            onChange={(value) => onChange("allowDiscounts", value)}
            disabled={disabled}
          />

          <SettingsToggle
            label="Show order number"
            description="Display the order number prominently on the billing screen."
            checked={data.showOrderNumber}
            onChange={(value) => onChange("showOrderNumber", value)}
            disabled={disabled}
          />
        </div>
      </SettingsCard>

      <div className="mt-6">
        <SectionHeading
          title="Default POS values"
          description="Set the default values used when creating a new POS order."
          isEditing={isEditing}
          onEdit={() => {
            setDraft({
              defaultOrderType: data.defaultOrderType,
              defaultPayment: data.defaultPayment,
            });
            setIsEditing(true);
            setNotice("");
          }}
          onCancel={cancelEditing}
          onSave={saveChanges}
          saving={false}
          isDirty={isDirty}
        />

        <SettingsCard
          title="Default POS values"
          description="Set the default values used when creating a new POS order."
        >
          <div className="grid min-w-0 grid-cols-1 gap-5 sm:grid-cols-2">
            <SettingsSelect
              label="Default Order Type"
              value={draft.defaultOrderType}
              onChange={(event) =>
                updateField("defaultOrderType", event.target.value)
              }
              disabled={disabled || !isEditing}
            >
              <option value="dine_in">Dine In</option>
              <option value="takeaway">Takeaway</option>
              <option value="delivery">Delivery</option>
            </SettingsSelect>

            <SettingsSelect
              label="Default Payment"
              value={draft.defaultPayment}
              onChange={(event) =>
                updateField("defaultPayment", event.target.value)
              }
              disabled={disabled || !isEditing}
            >
              <option value="cash">Cash</option>
              <option value="upi">UPI</option>
              <option value="card">Card</option>
            </SettingsSelect>
          </div>
        </SettingsCard>
      </div>
    </div>
  );
}
