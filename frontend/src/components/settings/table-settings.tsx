"use client";

import {
  SettingsCard,
  SettingsField,
  SettingsToggle,
  SectionHeading,
} from "./settings-ui";

export interface TableSettingsData {
  enableTableManagement: boolean;
  enableTableQR: boolean;
  allowCustomerOrdering: boolean;
  requireTableAssignment: boolean;
  allowMergeTables: boolean;
  defaultCapacity: string;
  tablePrefix: string;
}

interface TableSettingsProps {
  data: TableSettingsData;
  onChange: (field: keyof TableSettingsData, value: boolean | string) => void;
  disabled?: boolean;
}

export function TableSettings({
  data,
  onChange,
  disabled = false,
}: TableSettingsProps) {
  return (
    <div>
      <SectionHeading
        title="Table settings"
        description="Configure restaurant tables, QR ordering and table assignment."
      />

      <SettingsCard
        title="Table management"
        description="Control how tables are managed during restaurant operations."
      >
        <div className="divide-y divide-[#edf0eb]">
          <SettingsToggle
            label="Enable table management"
            description="Allow staff to manage restaurant tables through the POS."
            checked={data.enableTableManagement}
            onChange={(value) => onChange("enableTableManagement", value)}
            disabled={disabled}
          />

          <SettingsToggle
            label="Require table assignment"
            description="Require an order to be associated with a table when applicable."
            checked={data.requireTableAssignment}
            onChange={(value) => onChange("requireTableAssignment", value)}
            disabled={disabled}
          />

          <SettingsToggle
            label="Allow table merging"
            description="Allow staff to combine multiple tables into one session."
            checked={data.allowMergeTables}
            onChange={(value) => onChange("allowMergeTables", value)}
            disabled={disabled}
          />
        </div>
      </SettingsCard>

      <SettingsCard
        title="QR ordering"
        description="Configure customer ordering through restaurant table QR codes."
      >
        <div className="divide-y divide-[#edf0eb]">
          <SettingsToggle
            label="Enable table QR codes"
            description="Allow customers to open the digital menu using a table QR code."
            checked={data.enableTableQR}
            onChange={(value) => onChange("enableTableQR", value)}
            disabled={disabled}
          />

          <SettingsToggle
            label="Allow customer ordering"
            description="Allow customers to submit orders from their devices."
            checked={data.allowCustomerOrdering}
            onChange={(value) => onChange("allowCustomerOrdering", value)}
            disabled={disabled}
          />
        </div>
      </SettingsCard>

      <SettingsCard
        title="Table defaults"
        description="Set default table identification values."
      >
        <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
          <SettingsField
            label="Default table capacity"
            type="number"
            min={1}
            placeholder="e.g. 4"
            value={data.defaultCapacity}
            onChange={(event) =>
              onChange("defaultCapacity", event.target.value)
            }
            disabled={disabled}
          />

          <SettingsField
            label="Table number prefix"
            placeholder="e.g. T"
            value={data.tablePrefix}
            onChange={(event) => onChange("tablePrefix", event.target.value)}
            disabled={disabled}
          />
        </div>
      </SettingsCard>
    </div>
  );
}
