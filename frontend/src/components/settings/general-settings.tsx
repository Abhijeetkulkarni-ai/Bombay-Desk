
"use client";

import { useEffect, useState } from "react";

import {
  SettingsCard,
  SettingsField,
  SectionHeading,
} from "./settings-ui";

import { updateSettings } from "@/lib/api/settings";

export interface GeneralSettingsData {
  name: string;
  email: string;
  phone: string;
  website: string;
  description: string;
  address: string;
  city: string;
  state: string;
  pincode: string;
}

interface GeneralSettingsProps {
  data: GeneralSettingsData;
  onChange: (field: keyof GeneralSettingsData, value: string) => void;
  disabled?: boolean;
}

export function GeneralSettings({
  data,
  onChange,
  disabled = false,
}: GeneralSettingsProps) {
  const [isEditing, setIsEditing] = useState(false);
  const [draft, setDraft] = useState<GeneralSettingsData>(data);
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState("");

  useEffect(() => {
    if (!isEditing) {
      setDraft(data);
    }
  }, [data, isEditing]);

  const isDirty = (
    Object.keys(data) as (keyof GeneralSettingsData)[]
  ).some((field) => draft[field] !== data[field]);

  const update =
    (field: keyof GeneralSettingsData) =>
    (event: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
      setDraft((current) => ({
        ...current,
        [field]: event.target.value,
      }));

      setSaveError("");
    };

  function cancelEditing() {
    if (saving) return;

    setDraft(data);
    setSaveError("");
    setIsEditing(false);
  }

  async function saveChanges() {
    if (!isDirty || saving || disabled) return;

    setSaving(true);
    setSaveError("");

    try {
      const result = await updateSettings({
        restaurant: {
          name: draft.name.trim(),
          email: draft.email.trim() || null,
          phone: draft.phone.trim() || null,
          website: draft.website.trim() || null,
          description: draft.description.trim() || null,
          address: draft.address.trim() || null,
          city: draft.city.trim() || null,
          state: draft.state.trim() || null,

          // Database column is postal_code, not pincode.
          postal_code: draft.pincode.trim() || null,
        },
      });

      if (result.success !== true) {
        throw new Error(
          result.message || "Failed to save restaurant settings.",
        );
      }

      // Update parent state only after the backend confirms success.
      const updatedValues: GeneralSettingsData = {
        ...draft,
        name: draft.name.trim(),
        email: draft.email.trim(),
        phone: draft.phone.trim(),
        website: draft.website.trim(),
        description: draft.description.trim(),
        address: draft.address.trim(),
        city: draft.city.trim(),
        state: draft.state.trim(),
        pincode: draft.pincode.trim(),
      };

      (
        Object.keys(updatedValues) as (keyof GeneralSettingsData)[]
      ).forEach((field) => {
        onChange(field, updatedValues[field]);
      });

      setDraft(updatedValues);
      setIsEditing(false);
    } catch (error) {
      const message =
        error instanceof Error
          ? error.message
          : "Failed to save restaurant settings.";

      setSaveError(message);
      throw error;
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="min-w-0">
      <SectionHeading
        title="General settings"
        description="Manage your restaurant profile and basic contact information."
        isEditing={isEditing}
        onEdit={
          disabled
            ? undefined
            : () => {
                setDraft(data);
                setSaveError("");
                setIsEditing(true);
              }
        }
        onCancel={cancelEditing}
        onSave={saveChanges}
        saving={saving}
        isDirty={isDirty}
      />

      {saveError && (
        <p
          className="mb-4 text-sm text-red-500"
          role="alert"
        >
          {saveError}
        </p>
      )}

      <SettingsCard
        title="Restaurant information"
        description="These details represent your restaurant across Bombay Desk."
      >
        <div className="grid min-w-0 grid-cols-1 gap-5 sm:grid-cols-2">
          <SettingsField
            label="Restaurant name"
            placeholder="Enter restaurant name"
            value={draft.name}
            onChange={update("name")}
            editable={isEditing}
            disabled={disabled || saving}
            required
          />

          <SettingsField
            label="Contact email"
            type="email"
            placeholder="restaurant@example.com"
            value={draft.email}
            onChange={update("email")}
            editable={isEditing}
            disabled={disabled || saving}
          />

          <SettingsField
            label="Phone number"
            type="tel"
            placeholder="Enter phone number"
            value={draft.phone}
            onChange={update("phone")}
            editable={isEditing}
            disabled={disabled || saving}
          />

          <SettingsField
            label="Website"
            type="url"
            placeholder="https://example.com"
            value={draft.website}
            onChange={update("website")}
            editable={isEditing}
            disabled={disabled || saving}
          />

          <div className="min-w-0 space-y-2 sm:col-span-2">
            <label
              htmlFor="restaurant-description"
              className="settings-label"
            >
              Restaurant description
            </label>

            <textarea
              id="restaurant-description"
              rows={4}
              placeholder="Tell customers about your restaurant..."
              value={draft.description}
              onChange={update("description")}
              disabled={disabled || saving || !isEditing}
              className="settings-control min-h-[112px] w-full resize-y disabled:cursor-not-allowed disabled:opacity-60"
            />
          </div>
        </div>
      </SettingsCard>

      <SettingsCard
        title="Restaurant address"
        description="Enter your primary restaurant location."
      >
        <div className="grid min-w-0 grid-cols-1 gap-5 sm:grid-cols-2">
          <div className="min-w-0 sm:col-span-2">
            <SettingsField
              label="Street address"
              placeholder="Building, street and area"
              value={draft.address}
              onChange={update("address")}
              editable={isEditing}
              disabled={disabled || saving}
            />
          </div>

          <SettingsField
            label="City"
            placeholder="Enter city"
            value={draft.city}
            onChange={update("city")}
            editable={isEditing}
            disabled={disabled || saving}
          />

          <SettingsField
            label="State"
            placeholder="Enter state"
            value={draft.state}
            onChange={update("state")}
            editable={isEditing}
            disabled={disabled || saving}
          />

          <SettingsField
            label="PIN code"
            placeholder="Enter PIN code"
            value={draft.pincode}
            onChange={update("pincode")}
            editable={isEditing}
            disabled={disabled || saving}
          />
        </div>
      </SettingsCard>
    </div>
  );
}
