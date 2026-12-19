
"use client";

import { useEffect, useState } from "react";

import {
  SettingsCard,
  SettingsField,
  SettingsToggle,
  SectionHeading,
} from "./settings-ui";

export interface ReceiptSettingsData {
  showRestaurantName: boolean;
  showRestaurantAddress: boolean;
  showRestaurantPhone: boolean;
  showGSTDetails: boolean;
  showCustomerDetails: boolean;
  showOrderNumber: boolean;
  footerMessage: string;
  receiptCopies: number;
}

interface ReceiptSettingsProps {
  data: ReceiptSettingsData;
  onChange: (
    field: keyof ReceiptSettingsData,
    value: string | number | boolean
  ) => void;
  disabled?: boolean;
}

interface ReceiptDraft {
  footerMessage: string;
  receiptCopies: number;
}

export function ReceiptSettings({
  data,
  onChange,
  disabled = false,
}: ReceiptSettingsProps) {
  const [isEditing, setIsEditing] = useState(false);

  const [draft, setDraft] = useState<ReceiptDraft>({
    footerMessage: data.footerMessage,
    receiptCopies: data.receiptCopies,
  });

  useEffect(() => {
    if (!isEditing) {
      setDraft({
        footerMessage: data.footerMessage,
        receiptCopies: data.receiptCopies,
      });
    }
  }, [data.footerMessage, data.receiptCopies, isEditing]);

  const isDirty =
    draft.footerMessage !== data.footerMessage ||
    draft.receiptCopies !== data.receiptCopies;

  function updateDraft<K extends keyof ReceiptDraft>(
    field: K,
    value: ReceiptDraft[K]
  ) {
    setDraft((current) => ({
      ...current,
      [field]: value,
    }));
  }

  function handleEdit() {
    setDraft({
      footerMessage: data.footerMessage,
      receiptCopies: data.receiptCopies,
    });
    setIsEditing(true);
  }

  function handleCancel() {
    setDraft({
      footerMessage: data.footerMessage,
      receiptCopies: data.receiptCopies,
    });
    setIsEditing(false);
  }

  function handleSave() {
    if (draft.receiptCopies !== data.receiptCopies) {
      onChange("receiptCopies", draft.receiptCopies);
    }

    if (draft.footerMessage !== data.footerMessage) {
      onChange("footerMessage", draft.footerMessage);
    }

    setIsEditing(false);
  }

  return (
    <div className="space-y-5">
      <SectionHeading
        title="Receipt settings"
        description="Customize the information displayed on printed receipts."
        isEditing={isEditing}
        onEdit={handleEdit}
        onSave={handleSave}
        onCancel={handleCancel}
        isDirty={isDirty}
      />

      <SettingsCard
        title="Receipt information"
        description="Choose which details appear on your customer receipts."
      >
        <div className="divide-y divide-[var(--border)]">
          <SettingsToggle
            label="Restaurant name"
            description="Display your restaurant name."
            checked={data.showRestaurantName}
            onChange={(value) => onChange("showRestaurantName", value)}
            disabled={disabled}
          />

          <SettingsToggle
            label="Restaurant address"
            description="Display your restaurant address."
            checked={data.showRestaurantAddress}
            onChange={(value) => onChange("showRestaurantAddress", value)}
            disabled={disabled}
          />

          <SettingsToggle
            label="Contact number"
            description="Display your restaurant phone number."
            checked={data.showRestaurantPhone}
            onChange={(value) => onChange("showRestaurantPhone", value)}
            disabled={disabled}
          />

          <SettingsToggle
            label="GST details"
            description="Display applicable GST information."
            checked={data.showGSTDetails}
            onChange={(value) => onChange("showGSTDetails", value)}
            disabled={disabled}
          />

          <SettingsToggle
            label="Customer details"
            description="Display customer information when available."
            checked={data.showCustomerDetails}
            onChange={(value) => onChange("showCustomerDetails", value)}
            disabled={disabled}
          />

          <SettingsToggle
            label="Order number"
            description="Display the order reference number."
            checked={data.showOrderNumber}
            onChange={(value) => onChange("showOrderNumber", value)}
            disabled={disabled}
          />
        </div>
      </SettingsCard>

      <SettingsCard
        title="Printing preferences"
        description="Set the default number of receipt copies."
      >
        <SettingsField
          label="Receipt copies"
          type="number"
          min={1}
          max={5}
          value={String(draft.receiptCopies)}
          onChange={(value) => {
            const copies = Math.min(
              5,
              Math.max(1, Number(value) || 1)
            );
            updateDraft("receiptCopies", copies);
          }}
          editable={isEditing}
          disabled={disabled}
        />
      </SettingsCard>

      <SettingsCard
        title="Receipt footer"
        description="Add a short message at the bottom of receipts."
      >
        <div className="space-y-2">
          <label className="settings-label text-sm font-medium">
            Footer message
          </label>

          <textarea
            value={draft.footerMessage}
            onChange={(event) =>
              updateDraft("footerMessage", event.target.value)
            }
            disabled={disabled || !isEditing}
            rows={3}
            maxLength={200}
            placeholder="Thank you for visiting us!"
            className="settings-control w-full resize-y rounded-lg px-3 py-2.5 text-sm outline-none transition disabled:cursor-not-allowed disabled:opacity-60"
          />

          <p className="text-xs text-[var(--muted)]">
            {draft.footerMessage.length}/200 characters.
          </p>
        </div>
      </SettingsCard>
    </div>
  );
}
