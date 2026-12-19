
"use client";

import { useEffect, useState } from "react";
import {
  SettingsCard,
  SettingsField,
  SettingsToggle,
  SectionHeading,
} from "./settings-ui";

export interface KitchenSettingsData {
  auto_print_kot: boolean;
  manual_print_kot: boolean;
  kot_copies: number;
  print_preview: boolean;
}

interface KitchenSettingsProps {
  data: KitchenSettingsData;
  onChange: (
    field: keyof KitchenSettingsData,
    value: boolean | number
  ) => void;
  disabled?: boolean;
  branchName?: string;
}

export function KitchenSettings({
  data,
  onChange,
  disabled = false,
  branchName,
}: KitchenSettingsProps) {
  const [isEditing, setIsEditing] = useState(false);
  const [kotCopies, setKotCopies] = useState(data.kot_copies);

  useEffect(() => {
    if (!isEditing) {
      setKotCopies(data.kot_copies);
    }
  }, [data.kot_copies, isEditing]);

  const isDirty = kotCopies !== data.kot_copies;

  function cancelEditing() {
    setKotCopies(data.kot_copies);
    setIsEditing(false);
  }

  function saveChanges() {
    if (isDirty) {
      onChange("kot_copies", kotCopies);
    }

    setIsEditing(false);
  }

  return (
    <div className="min-w-0">
      <SectionHeading
        title="Kitchen settings"
        description="Configure KOT generation and kitchen printing preferences."
      />

      {branchName && (
        <div className="mb-5 rounded-xl border border-[var(--border)] bg-[var(--surface)] px-4 py-3">
          <p className="text-xs font-medium uppercase tracking-wide text-[var(--muted)]">
            Configuration for
          </p>
          <p className="mt-1 text-sm font-semibold text-[var(--ink)]">
            {branchName}
          </p>
        </div>
      )}

      <SettingsCard
        title="KOT printing"
        description="Control how kitchen order tickets are printed."
      >
        <div className="divide-y divide-[#edf0eb]">
          <SettingsToggle
            label="Automatic KOT printing"
            description="Automatically print a KOT when an order is sent to the kitchen."
            checked={data.auto_print_kot}
            onChange={(value) => onChange("auto_print_kot", value)}
            disabled={disabled}
          />

          <SettingsToggle
            label="Manual KOT printing"
            description="Allow staff to manually trigger kitchen order ticket printing."
            checked={data.manual_print_kot}
            onChange={(value) => onChange("manual_print_kot", value)}
            disabled={disabled}
          />

          <SettingsToggle
            label="Print preview"
            description="Show a preview before sending a KOT to the printer."
            checked={data.print_preview}
            onChange={(value) => onChange("print_preview", value)}
            disabled={disabled}
          />
        </div>
      </SettingsCard>

      <div className="mt-6">
        <SectionHeading
          title="Print configuration"
          description="Choose how many copies of each kitchen order ticket should be printed."
          isEditing={isEditing}
          onEdit={() => {
            setKotCopies(data.kot_copies);
            setIsEditing(true);
          }}
          onCancel={cancelEditing}
          onSave={saveChanges}
          isDirty={isDirty}
        />

        <SettingsCard>
          <div className="max-w-sm">
            <SettingsField
              label="KOT copies"
              type="number"
              min={1}
              max={10}
              value={String(kotCopies)}
              onChange={(event) => {
                const rawValue = event.target.value;

                if (rawValue === "") {
                  setKotCopies(0);
                  return;
                }

                const value = Number(rawValue);

                if (Number.isInteger(value)) {
                  setKotCopies(Math.min(10, Math.max(1, value)));
                }
              }}
              editable={isEditing}
              disabled={disabled}
            />

            <p className="mt-2 text-xs text-[#879188]">
              Configure the number of KOT copies required for each kitchen order.
            </p>
          </div>
        </SettingsCard>
      </div>
    </div>
  );
}
