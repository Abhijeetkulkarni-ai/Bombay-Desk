
"use client";

import type {
  ReactNode,
  InputHTMLAttributes,
  SelectHTMLAttributes,
} from "react";
import { useEffect, useState } from "react";
import {
  Loader2,
  Check,
  AlertTriangle,
  ChevronDown,
  Pencil,
  X,
  Save,
} from "lucide-react";


/* ============================================================
   SETTINGS CARD
   ============================================================ */

interface SettingsCardProps {
  title?: string;
  description?: string;
  children: ReactNode;
  className?: string;
}

export function SettingsCard({
  title,
  description,
  children,
  className = "",
}: SettingsCardProps) {
  const hasHeading = Boolean(title || description);

  return (
    <section
      className={[
        "settings-card mb-5 grid min-w-0 grid-cols-1 gap-5",
        hasHeading
          ? "xl:grid-cols-[13rem_minmax(0,1fr)] xl:gap-10"
          : "grid-cols-1",
        className,
      ].join(" ")}
    >
      {hasHeading && (
        <div className="min-w-0">
          {title && (
            <h3 className="settings-card-title">
              {title}
            </h3>
          )}

          {description && (
            <p className="settings-card-description">
              {description}
            </p>
          )}
        </div>
      )}

      <div className="min-w-0 w-full">
        {children}
      </div>
    </section>
  );
}

/* ============================================================
   SECTION HEADING
   ============================================================ */


/* ============================================================
   SECTION HEADING
   ============================================================ */

interface SectionHeadingProps {
  title: string;
  description?: string;
  action?: ReactNode;
  isEditing?: boolean;
  onEdit?: () => void;
  onSave?: () => void | Promise<void>;
  onCancel?: () => void;
  saving?: boolean;
  isDirty?: boolean;
}

export function SectionHeading({
  title,
  description,
  action,
  isEditing = false,
  onEdit,
  onSave,
  onCancel,
  saving = false,
  isDirty = false,
}: SectionHeadingProps) {
  const [notice, setNotice] = useState("");

  useEffect(() => {
    if (!notice) return;

    const timeout = window.setTimeout(() => {
      setNotice("");
    }, 2500);

    return () => window.clearTimeout(timeout);
  }, [notice]);

  async function handleSave() {
    if (saving) return;

    if (!isDirty) {
      setNotice("No changes to save");
      return;
    }

    if (!onSave) return;

    try {
      await onSave();
      setNotice("Changes saved");
    } catch {
      setNotice("Unable to save changes");
    }
  }

  return (
    <div className="settings-section-heading flex min-w-0 flex-wrap items-center justify-between gap-3">
      <div className="min-w-0">
        <h2 className="settings-section-title">{title}</h2>

        {description && (
          <p className="settings-section-description">
            {description}
          </p>
        )}
      </div>

      <div className="flex shrink-0 items-center gap-2">
        {action}

        {!isEditing && onEdit && (
          <button
            type="button"
            onClick={() => {
              setNotice("");
              onEdit();
            }}
            disabled={saving}
            className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-[var(--border)] bg-[var(--surface)] px-2.5 text-[11px] font-semibold text-[var(--muted)] transition-all hover:border-[var(--accent)] hover:bg-[var(--accent)]/5 hover:text-[var(--accent)] disabled:opacity-50"
          >
            <Pencil size={12} />
            Edit
          </button>
        )}

        {isEditing && (
          <>
            {onCancel && (
              <button
                type="button"
                onClick={() => {
                  setNotice("");
                  onCancel();
                }}
                disabled={saving}
                className="inline-flex h-8 items-center gap-1 rounded-lg border border-[var(--border)] bg-[var(--surface)] px-2.5 text-[11px] font-semibold text-[var(--muted)] transition-colors hover:bg-[var(--surface-raised)] disabled:opacity-50"
              >
                <X size={12} />
                Cancel
              </button>
            )}

            <button
              type="button"
              onClick={handleSave}
              disabled={saving}
              className="inline-flex h-8 items-center gap-1.5 rounded-lg bg-[var(--accent)] px-3 text-[11px] font-semibold text-white transition-opacity hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-50"
            >
              {saving ? (
                <Loader2 size={13} className="animate-spin" />
              ) : (
                <Save size={13} />
              )}
              {saving ? "Saving..." : "Save"}
            </button>
          </>
        )}
      </div>

      {notice && (
        <div
          role="status"
          className="fixed right-5 top-5 z-[100] rounded-xl border border-[var(--border)] bg-[var(--surface)] px-4 py-3 text-xs font-semibold text-[var(--ink)] shadow-xl"
        >
          {notice}
        </div>
      )}
    </div>
  );
}



/* ============================================================
   TEXT INPUT
   ============================================================ */

interface FieldProps
  extends InputHTMLAttributes<HTMLInputElement> {
  label: string;
  hint?: string;
  error?: string;
  editable?: boolean;
}

export function SettingsField({
  label,
  hint,
  error,
  editable = true,
  className = "",
  id,
  disabled,
  ...props
}: FieldProps) {
  const fieldId =
    id || label.toLowerCase().replace(/[^a-z0-9]+/g, "-");

  const descriptionId = `${fieldId}-description`;

  return (
    <div className="settings-field min-w-0">
      <label
        htmlFor={fieldId}
        className="settings-label"
      >
        {label}
      </label>

      <input
        {...props}
        id={fieldId}
        disabled={!editable || disabled}
        className={`settings-control w-full min-w-0 transition-colors ${className}`}
        aria-invalid={error ? true : undefined}
        aria-describedby={
          error || hint ? descriptionId : undefined
        }
      />

      {(hint || error) && (
        <p
          id={descriptionId}
          className={
            error
              ? "settings-inline-error"
              : "settings-help"
          }
          role={error ? "alert" : undefined}
        >
          {error || hint}
        </p>
      )}
    </div>
  );
}

/* ============================================================
   SELECT INPUT
   ============================================================ */

interface SelectFieldProps
  extends SelectHTMLAttributes<HTMLSelectElement> {
  label: string;
  hint?: string;
  children: ReactNode;
}

export function SettingsSelect({
  label,
  hint,
  error,
  className = "",
  ...props
}: SelectHTMLAttributes<HTMLSelectElement> & {
  label: string;
  hint?: string;
  error?: string;
}) {
  return (
    <div className="w-full min-w-0 space-y-2">
      <label className="block text-sm font-medium text-[var(--ink)]">
        {label}
      </label>

      <div className="relative w-full min-w-0">
        <select
          {...props}
          className={[
            "block w-full min-w-0 max-w-full appearance-none",
            "rounded-xl border border-[var(--border)]",
            "bg-[var(--surface)] px-3 py-2.5 pr-10",
            "text-sm text-[var(--ink)] outline-none",
            "focus:border-[var(--accent)] focus:ring-2",
            "focus:ring-[var(--accent)]/15",
            "disabled:cursor-not-allowed disabled:opacity-50",
            className,
          ].join(" ")}
        />
        <span className="pointer-events-none absolute inset-y-0 right-3 flex items-center text-[var(--muted)]">
          <ChevronDown size={16} />
        </span>
      </div>

      {(error || hint) && (
        <p className={`text-xs ${error ? "text-red-500" : "text-[var(--muted)]"}`}>
          {error || hint}
        </p>
      )}
    </div>
  );
}

/* ============================================================
   TOGGLE
   ============================================================ */

interface ToggleProps {
  label: string;
  description?: string;
  checked: boolean;
  onChange: (checked: boolean) => void;
  disabled?: boolean;
}

export function SettingsToggle({
  label,
  description,
  checked,
  onChange,
  disabled = false,
}: {
  label: string;
  description?: string;
  checked: boolean;
  onChange: (checked: boolean) => void;
  disabled?: boolean;
}) {
  return (
    <div className="flex min-w-0 items-center justify-between gap-4 py-3">
      <div className="min-w-0 flex-1">
        <p className="text-sm font-medium text-[var(--ink)]">
          {label}
        </p>

        {description && (
          <p className="mt-1 text-xs text-[var(--muted)]">
            {description}
          </p>
        )}
      </div>

      <button
        type="button"
        role="switch"
        aria-checked={checked}
        disabled={disabled}
        onClick={() => onChange(!checked)}
        className={[
          "relative inline-flex h-6 w-11 shrink-0 items-center",
          "rounded-full border-0 p-0 overflow-hidden",
          "transition-colors duration-200",
          "focus-visible:outline-none focus-visible:ring-2",
          "focus-visible:ring-[var(--accent)] focus-visible:ring-offset-2",
          checked
            ? "bg-[var(--accent)]"
            : "bg-[var(--border)]",
          disabled ? "cursor-not-allowed opacity-50" : "cursor-pointer",
        ].join(" ")}
      >
        <span
          className={[
            "pointer-events-none absolute left-0.5 top-0.5",
            "h-5 w-5 rounded-full bg-white shadow-sm",
            "transition-transform duration-200",
            checked ? "translate-x-5" : "translate-x-0",
          ].join(" ")}
        />
      </button>
    </div>
  );
}

/* ============================================================
   BUTTON
   ============================================================ */

interface SettingsButtonProps {
  children: ReactNode;
  onClick?: () => void;
  type?: "button" | "submit";
  variant?: "primary" | "secondary" | "danger";
  disabled?: boolean;
  loading?: boolean;
  className?: string;
}

export function SettingsButton({
  children,
  onClick,
  type = "button",
  variant = "primary",
  disabled = false,
  loading = false,
  className = "",
}: SettingsButtonProps) {
  const variants = {
    primary:
      "settings-button-primary",
    secondary:
      "settings-button-secondary",
    danger:
      "settings-button-danger",
  };

  return (
    <button
      type={type}
      onClick={onClick}
      disabled={disabled || loading}
      className={[
        "settings-button inline-flex shrink-0 items-center justify-center gap-2 transition-all duration-200",
        variants[variant],
        "disabled:cursor-not-allowed disabled:opacity-50",
        className,
      ].join(" ")}
    >
      {loading && (
        <Loader2 className="h-4 w-4 animate-spin" />
      )}

      {children}
    </button>
  );
}

/* ============================================================
   SAVE STATUS
   ============================================================ */

interface SaveStatusProps {
  saved?: boolean;
  saving?: boolean;
  error?: string;
}

export function SettingsSaveStatus({
  saved,
  saving,
  error,
}: SaveStatusProps) {
  if (saving) {
    return (
      <span className="inline-flex shrink-0 items-center gap-2 rounded-full border border-[var(--border)] bg-[var(--surface)]/70 px-3 py-2 text-xs text-[var(--muted)] shadow-sm backdrop-blur-xl">
        <Loader2 className="h-3.5 w-3.5 animate-spin" />
        Saving changes
      </span>
    );
  }

  if (error) {
    return (
      <span
        className="inline-flex max-w-[220px] shrink-0 items-center gap-2 rounded-full border border-red-500/20 bg-red-500/5 px-3 py-2 text-xs text-red-500 backdrop-blur-xl"
        role="alert"
        title={error}
      >
        <AlertTriangle className="h-3.5 w-3.5 shrink-0" />
        <span className="truncate">{error}</span>
      </span>
    );
  }

  if (saved) {
    return (
      <span className="inline-flex shrink-0 items-center gap-2 rounded-full border border-emerald-500/20 bg-emerald-500/5 px-3 py-2 text-xs text-emerald-500 backdrop-blur-xl">
        <Check className="h-3.5 w-3.5" />
        Changes saved
      </span>
    );
  }

  return null;
}

/* ============================================================
   DIVIDER
   ============================================================ */

export function SettingsDivider() {
  return (
    <div className="settings-divider my-4 w-full" />
  );
}
