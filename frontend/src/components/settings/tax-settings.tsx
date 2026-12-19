
"use client";

import { useEffect, useState } from "react";

import {
  SettingsCard,
  SettingsField,
  SettingsToggle,
  SectionHeading,
} from "./settings-ui";

export interface TaxSettingsData {
  enableGST: boolean;
  gstNumber: string;
  defaultGSTRate: string;
  pricesIncludeTax: boolean;
  enableServiceCharge: boolean;
  serviceChargeRate: string;
  enablePackagingCharge: boolean;
  packagingCharge: string;
}

interface TaxSettingsProps {
  data: TaxSettingsData;
  onChange: (field: keyof TaxSettingsData, value: boolean | string) => void;
  disabled?: boolean;
}

type TaxFormData = Pick<
  TaxSettingsData,
  "gstNumber" | "defaultGSTRate" | "serviceChargeRate" | "packagingCharge"
>;

export function TaxSettings({
  data,
  onChange,
  disabled = false,
}: TaxSettingsProps) {
  const [isEditing, setIsEditing] = useState(false);

  const [draft, setDraft] = useState<TaxFormData>({
    gstNumber: data.gstNumber,
    defaultGSTRate: data.defaultGSTRate,
    serviceChargeRate: data.serviceChargeRate,
    packagingCharge: data.packagingCharge,
  });

  useEffect(() => {
    if (!isEditing) {
      setDraft({
        gstNumber: data.gstNumber,
        defaultGSTRate: data.defaultGSTRate,
        serviceChargeRate: data.serviceChargeRate,
        packagingCharge: data.packagingCharge,
      });
    }
  }, [
    data.gstNumber,
    data.defaultGSTRate,
    data.serviceChargeRate,
    data.packagingCharge,
    isEditing,
  ]);

  const isDirty = (
    Object.keys(draft) as (keyof TaxFormData)[]
  ).some((field) => draft[field] !== data[field]);

  function updateField(field: keyof TaxFormData, value: string) {
    setDraft((current) => ({
      ...current,
      [field]: value,
    }));
  }

  function cancelEditing() {
    setDraft({
      gstNumber: data.gstNumber,
      defaultGSTRate: data.defaultGSTRate,
      serviceChargeRate: data.serviceChargeRate,
      packagingCharge: data.packagingCharge,
    });
    setIsEditing(false);
  }

  function saveChanges() {
    (
      Object.keys(draft) as (keyof TaxFormData)[]
    ).forEach((field) => {
      if (draft[field] !== data[field]) {
        onChange(field, draft[field]);
      }
    });

    setIsEditing(false);
  }

  return (
    <div className="min-w-0">
      <SectionHeading
        title="Tax settings"
        description="Configure GST, service charges and other billing charges."
      />

      <SettingsCard
        title="GST configuration"
        description="Manage the GST details used for restaurant billing."
      >
        <div className="space-y-4">
          <SettingsToggle
            label="Enable GST"
            description="Apply GST to applicable restaurant orders."
            checked={data.enableGST}
            onChange={(value) => onChange("enableGST", value)}
            disabled={disabled}
          />

          <div className="grid min-w-0 grid-cols-1 gap-5 border-t border-[var(--border)] pt-4 sm:grid-cols-2">
            <SettingsField
              label="GSTIN"
              placeholder="Enter GSTIN"
              value={draft.gstNumber}
              onChange={(event) =>
                updateField("gstNumber", event.target.value)
              }
              editable={isEditing}
              disabled={disabled || !data.enableGST}
              maxLength={15}
            />

            <SettingsField
              label="Default GST rate (%)"
              type="number"
              min={0}
              max={100}
              step="0.01"
              placeholder="e.g. 5"
              value={draft.defaultGSTRate}
              onChange={(event) =>
                updateField("defaultGSTRate", event.target.value)
              }
              editable={isEditing}
              disabled={disabled || !data.enableGST}
            />
          </div>

          <div className="border-t border-[var(--border)] pt-3">
            <SettingsToggle
              label="Prices include tax"
              description="Treat menu prices as tax-inclusive when calculating bills."
              checked={data.pricesIncludeTax}
              onChange={(value) => onChange("pricesIncludeTax", value)}
              disabled={disabled}
            />
          </div>
        </div>
      </SettingsCard>

      <SettingsCard
        title="Additional charges"
        description="Configure optional charges applied to customer bills."
      >
        <div className="space-y-4">
          <SettingsToggle
            label="Enable service charge"
            description="Apply a service charge to eligible orders."
            checked={data.enableServiceCharge}
            onChange={(value) => onChange("enableServiceCharge", value)}
            disabled={disabled}
          />

          <div className="max-w-sm">
            <SettingsField
              label="Service charge (%)"
              type="number"
              min={0}
              max={100}
              step="0.01"
              placeholder="e.g. 5"
              value={draft.serviceChargeRate}
              onChange={(event) =>
                updateField("serviceChargeRate", event.target.value)
              }
              editable={isEditing}
              disabled={disabled || !data.enableServiceCharge}
            />
          </div>

          <div className="border-t border-[var(--border)] pt-4">
            <SettingsToggle
              label="Enable packaging charge"
              description="Apply an additional packaging charge where applicable."
              checked={data.enablePackagingCharge}
              onChange={(value) => onChange("enablePackagingCharge", value)}
              disabled={disabled}
            />

            <div className="mt-4 max-w-sm">
              <SettingsField
                label="Packaging charge (₹)"
                type="number"
                min={0}
                step="0.01"
                placeholder="e.g. 10"
                value={draft.packagingCharge}
                onChange={(event) =>
                  updateField("packagingCharge", event.target.value)
                }
                editable={isEditing}
                disabled={disabled || !data.enablePackagingCharge}
              />
            </div>
          </div>
        </div>
      </SettingsCard>

      <div className="mt-6">
        <SectionHeading
          title="Tax details"
          description="Edit your GST registration and additional charge amounts."
          isEditing={isEditing}
          onEdit={() => {
            setDraft({
              gstNumber: data.gstNumber,
              defaultGSTRate: data.defaultGSTRate,
              serviceChargeRate: data.serviceChargeRate,
              packagingCharge: data.packagingCharge,
            });
            setIsEditing(true);
          }}
          onCancel={cancelEditing}
          onSave={saveChanges}
          isDirty={isDirty}
        />
      </div>
    </div>
  );
}
