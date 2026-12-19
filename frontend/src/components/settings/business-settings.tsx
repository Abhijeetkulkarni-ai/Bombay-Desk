
"use client";

import { useEffect, useState } from "react";

import {
  SettingsCard,
  SettingsField,
  SectionHeading,
} from "./settings-ui";

import { updateSettings } from "@/lib/api/settings";

export interface BusinessSettingsData {
  legalName: string;
  businessType: string;
  gstin: string;
  pan: string;
  fssaiNumber: string;
  registrationNumber: string;
  billingAddress: string;
}

interface BusinessSettingsProps {
  data: BusinessSettingsData;
  onChange: (field: keyof BusinessSettingsData, value: string) => void;
  disabled?: boolean;
}

export function BusinessSettings({
  data,
  onChange,
  disabled = false,
}: BusinessSettingsProps) {
  const [isEditing, setIsEditing] = useState(false);
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState("");
  const [draft, setDraft] = useState<BusinessSettingsData>(data);

  useEffect(() => {
    if (!isEditing) {
      setDraft(data);
    }
  }, [data, isEditing]);

  const isDirty = (
    Object.keys(data) as (keyof BusinessSettingsData)[]
  ).some((field) => draft[field] !== data[field]);

  const update =
    (field: keyof BusinessSettingsData) =>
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
    if (saving || !isDirty) return;

    const savedDraft: BusinessSettingsData = {
      legalName: draft.legalName.trim(),
      businessType: draft.businessType.trim(),
      gstin: draft.gstin.trim().toUpperCase(),
      pan: draft.pan.trim().toUpperCase(),
      fssaiNumber: draft.fssaiNumber.trim(),
      registrationNumber: draft.registrationNumber.trim(),
      billingAddress: draft.billingAddress.trim(),
    };

    if (!savedDraft.legalName) {
      setSaveError("Legal business name is required.");
      throw new Error("Legal business name is required.");
    }

    setSaving(true);
    setSaveError("");

    try {
      const result = await updateSettings({
        settings: {
          businessInfo: savedDraft,
        },
      });

      if (result?.success !== true) {
        throw new Error("Business settings were not saved.");
      }

      (
        Object.keys(savedDraft) as (keyof BusinessSettingsData)[]
      ).forEach((field) => {
        if (savedDraft[field] !== data[field]) {
          onChange(field, savedDraft[field]);
        }
      });

      setDraft(savedDraft);
      setIsEditing(false);
    } catch (error) {
      console.error("Failed to save business settings:", error);

      setSaveError(
        error instanceof Error
          ? error.message
          : "Unable to save business settings."
      );

      throw error;
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="min-w-0">
      <SectionHeading
        title="Business settings"
        description="Manage your restaurant's legal and business registration information."
        isEditing={isEditing}
        onEdit={
          disabled || saving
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
        <div
          role="alert"
          className="mb-4 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700"
        >
          {saveError}
        </div>
      )}

      <SettingsCard
        title="Business information"
        description="Keep your legal business details accurate for billing and compliance."
      >
        <div className="grid min-w-0 grid-cols-1 gap-5 sm:grid-cols-2">
          <SettingsField
            label="Legal business name"
            placeholder="Enter registered business name"
            value={draft.legalName}
            onChange={update("legalName")}
            editable={isEditing}
            disabled={disabled || saving}
          />

          <SettingsField
            label="Business type"
            placeholder="e.g. Proprietorship, LLP, Private Limited"
            value={draft.businessType}
            onChange={update("businessType")}
            editable={isEditing}
            disabled={disabled || saving}
          />

          <SettingsField
            label="GSTIN"
            placeholder="Enter 15-character GSTIN"
            value={draft.gstin}
            onChange={update("gstin")}
            maxLength={15}
            editable={isEditing}
            disabled={disabled || saving}
          />

          <SettingsField
            label="PAN"
            placeholder="Enter PAN"
            value={draft.pan}
            onChange={update("pan")}
            maxLength={10}
            editable={isEditing}
            disabled={disabled || saving}
          />

          <SettingsField
            label="FSSAI licence number"
            placeholder="Enter FSSAI licence number"
            value={draft.fssaiNumber}
            onChange={update("fssaiNumber")}
            editable={isEditing}
            disabled={disabled || saving}
          />

          <SettingsField
            label="Business registration number"
            placeholder="Enter registration number"
            value={draft.registrationNumber}
            onChange={update("registrationNumber")}
            editable={isEditing}
            disabled={disabled || saving}
          />
        </div>
      </SettingsCard>

      <SettingsCard
        title="Registered billing address"
        description="Address used for business invoices and billing documents."
      >
        <div className="space-y-2">
          <label
            htmlFor="business-billing-address"
            className="settings-label"
          >
            Billing address
          </label>

          <textarea
            id="business-billing-address"
            rows={4}
            placeholder="Enter registered billing address"
            value={draft.billingAddress}
            onChange={update("billingAddress")}
            disabled={disabled || saving || !isEditing}
            className="settings-control min-h-[112px] w-full resize-y disabled:cursor-not-allowed disabled:opacity-60"
          />
        </div>
      </SettingsCard>
    </div>
  );
}
