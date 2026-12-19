
"use client";

import type { FormEvent } from "react";
import ModalShell from "./ModalShell";

type Props = {
  value: string;
  saving: boolean;
  onChange: (value: string) => void;
  onClose: () => void;
  onSubmit: () => void;
};

export default function MenuCategoryModal({
  value,
  saving,
  onChange,
  onClose,
  onSubmit,
}: Props) {
  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    if (!saving && value.trim()) {
      onSubmit();
    }
  };

  return (
    <ModalShell
      title="Add Category"
      onClose={onClose}
      closeDisabled={saving}
    >
      <form onSubmit={handleSubmit} className="space-y-3">
        <label className="app-field block min-w-0">
          <span className="app-label mb-1 block text-[10px] font-semibold uppercase tracking-[0.07em]">
            Category name
          </span>

          <input
            autoFocus
            required
            maxLength={80}
            value={value}
            onChange={(event) => onChange(event.target.value)}
            placeholder="e.g. Combos"
            disabled={saving}
            className="app-control h-9 w-full text-[13px] disabled:cursor-not-allowed disabled:opacity-60"
          />
        </label>

        <div className="flex justify-end gap-2 border-t border-[var(--border)] pt-3">
          <button
            type="button"
            onClick={onClose}
            disabled={saving}
            className="app-button app-button-secondary h-9 px-3.5 text-xs disabled:cursor-not-allowed disabled:opacity-50"
          >
            Cancel
          </button>

          <button
            type="submit"
            disabled={saving || !value.trim()}
            className="app-button app-button-primary h-9 px-4 text-xs disabled:cursor-not-allowed disabled:opacity-50"
          >
            {saving ? "Creating..." : "Create Category"}
          </button>
        </div>
      </form>
    </ModalShell>
  );
}
