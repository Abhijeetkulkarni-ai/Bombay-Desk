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
      <form onSubmit={handleSubmit} className="space-y-5">
        <label className="block">
          <span className="mb-1.5 block text-[11px] font-semibold uppercase tracking-[0.07em] text-[#849089]">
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
            className="h-11 w-full rounded-lg border border-[#e0e7e2] bg-white px-3 text-sm text-[#30372e] outline-none transition placeholder:text-[#a0aaa4] focus:border-[#244d3b] focus:ring-2 focus:ring-[#244d3b]/10 disabled:cursor-not-allowed disabled:bg-[#f5f7f5] disabled:opacity-70"
          />
        </label>

        <div className="flex justify-end gap-2 border-t border-[#e0e7e2] pt-4">
          <button
            type="button"
            onClick={onClose}
            disabled={saving}
            className="h-10 rounded-lg border border-[#e0e7e2] bg-white px-4 text-sm font-semibold text-[#58665e] transition-colors hover:bg-[#f5f7f5] disabled:cursor-not-allowed disabled:opacity-50"
          >
            Cancel
          </button>

          <button
            type="submit"
            disabled={saving || !value.trim()}
            className="h-10 rounded-lg bg-[#244d3b] px-4 text-sm font-semibold text-white transition-colors hover:bg-[#193d2e] disabled:cursor-not-allowed disabled:opacity-50"
          >
            {saving ? "Creating..." : "Create Category"}
          </button>
        </div>
      </form>
    </ModalShell>
  );
}