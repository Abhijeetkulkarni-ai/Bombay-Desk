
"use client";

import { RotateCcw } from "lucide-react";

import {
  SettingsButton,
  SettingsSaveStatus,
} from "./settings-ui";

interface SettingsHeaderProps {
  title?: string;
  description?: string;
  saved?: boolean;
  saving?: boolean;
  error?: string;
  onReset?: () => void;
  onSave?: () => void;
  canSave?: boolean;
}

export function SettingsHeader({
  title = "Settings",
  description = "Manage your restaurant and configure your operations.",
  saved = false,
  saving = false,
  error,
  onReset,
  onSave,
  canSave = true,
}: SettingsHeaderProps) {
  return (
    <header className="settings-page-header shrink-0">
      <div className="min-w-0">
        <h1 className="settings-page-title">
          {title}
        </h1>

        <p className="settings-page-description max-w-2xl">
          {description}
        </p>

        <div className="mt-2">
          <SettingsSaveStatus
            saved={saved}
            saving={saving}
            error={error}
          />
        </div>
      </div>

      <div className="flex shrink-0 flex-wrap items-center gap-2">
        {onReset && (
          <SettingsButton
            variant="secondary"
            onClick={onReset}
            disabled={saving}
          >
            <RotateCcw className="h-4 w-4" />
            Reset
          </SettingsButton>
        )}

        {onSave && (
          <SettingsButton
            variant="primary"
            onClick={onSave}
            disabled={!canSave}
            loading={saving}
          >
            Save changes
          </SettingsButton>
        )}
      </div>
    </header>
  );
}
