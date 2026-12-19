
"use client";

import { useState } from "react";
import {
  Building2,
  Plus,
  Pencil,
  Trash2,
  MapPin,
  Check,
  X,
} from "lucide-react";

import {
  SettingsCard,
  SettingsField,
  SectionHeading,
} from "./settings-ui";

export interface BranchSettingsData {
  id: string;
  name: string;
  code?: string;
  phone?: string;
  address?: string;
  city?: string;
  state?: string;
  pincode?: string;
}

interface BranchSettingsProps {
  branches: BranchSettingsData[];
  activeBranchId: string | null;
  onSelectBranch: (branchId: string) => void;
  onCreateBranch: (branch: Omit<BranchSettingsData, "id">) => void;
  onUpdateBranch: (
    branchId: string,
    branch: Omit<BranchSettingsData, "id">
  ) => void;
  onDeleteBranch: (branchId: string) => void;
  disabled?: boolean;
}

type BranchFormData = Omit<BranchSettingsData, "id">;

const emptyBranch: BranchFormData = {
  name: "",
  code: "",
  phone: "",
  address: "",
  city: "",
  state: "",
  pincode: "",
};

export function BranchSettings({
  branches,
  activeBranchId,
  onSelectBranch,
  onCreateBranch,
  onUpdateBranch,
  onDeleteBranch,
  disabled = false,
}: BranchSettingsProps) {
  const [formOpen, setFormOpen] = useState(false);
  const [editingBranchId, setEditingBranchId] = useState<string | null>(null);
  const [formData, setFormData] = useState<BranchFormData>(emptyBranch);

  const updateField = (field: keyof BranchFormData, value: string) => {
    setFormData((current) => ({ ...current, [field]: value }));
  };

  const openCreateForm = () => {
    setEditingBranchId(null);
    setFormData(emptyBranch);
    setFormOpen(true);
  };

  const openEditForm = (branch: BranchSettingsData) => {
    setEditingBranchId(branch.id);
    setFormData({
      name: branch.name,
      code: branch.code ?? "",
      phone: branch.phone ?? "",
      address: branch.address ?? "",
      city: branch.city ?? "",
      state: branch.state ?? "",
      pincode: branch.pincode ?? "",
    });
    setFormOpen(true);
  };

  const closeForm = () => {
    setFormOpen(false);
    setEditingBranchId(null);
    setFormData(emptyBranch);
  };

  const handleSubmit = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    const payload = {
      name: formData.name.trim(),
      code: formData.code?.trim(),
      phone: formData.phone?.trim(),
      address: formData.address?.trim(),
      city: formData.city?.trim(),
      state: formData.state?.trim(),
      pincode: formData.pincode?.trim(),
    };

    if (!payload.name) return;

    if (editingBranchId) {
      onUpdateBranch(editingBranchId, payload);
    } else {
      onCreateBranch(payload);
    }

    closeForm();
  };

  const handleDelete = (branch: BranchSettingsData) => {
    if (disabled) return;

    const confirmed = window.confirm(
      `Delete the "${branch.name}" branch? This action cannot be undone.`
    );

    if (confirmed) {
      onDeleteBranch(branch.id);
    }
  };

  return (
    <div className="min-w-0 space-y-6">
      <SectionHeading
        title="Branch settings"
        description="Manage restaurant branches and choose the active branch."
        action={
          <button
            type="button"
            onClick={openCreateForm}
            disabled={disabled}
            className="inline-flex h-9 items-center gap-2 rounded-lg bg-[var(--accent)] px-3.5 text-xs font-semibold text-white transition-opacity hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-50"
          >
            <Plus className="h-4 w-4" />
            Add branch
          </button>
        }
      />

      {formOpen && (
        <SettingsCard
          title={editingBranchId ? "Edit branch" : "Create branch"}
          description="Enter the branch details below."
        >
          <form onSubmit={handleSubmit} className="space-y-4">
            <SettingsField
              label="Branch name"
              value={formData.name}
              onChange={(event) => updateField("name", event.target.value)}
              placeholder="e.g. Mumbai"
              disabled={disabled}
              required
            />

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <SettingsField
                label="Branch code"
                value={formData.code ?? ""}
                onChange={(event) => updateField("code", event.target.value)}
                placeholder="e.g. MUM01"
                disabled={disabled}
              />

              <SettingsField
                label="Phone number"
                type="tel"
                value={formData.phone ?? ""}
                onChange={(event) => updateField("phone", event.target.value)}
                placeholder="Branch contact number"
                disabled={disabled}
              />
            </div>

            <SettingsField
              label="Address"
              value={formData.address ?? ""}
              onChange={(event) => updateField("address", event.target.value)}
              placeholder="Street address"
              disabled={disabled}
            />

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
              <SettingsField
                label="City"
                value={formData.city ?? ""}
                onChange={(event) => updateField("city", event.target.value)}
                placeholder="City"
                disabled={disabled}
              />

              <SettingsField
                label="State"
                value={formData.state ?? ""}
                onChange={(event) => updateField("state", event.target.value)}
                placeholder="State"
                disabled={disabled}
              />

              <SettingsField
                label="PIN code"
                value={formData.pincode ?? ""}
                onChange={(event) => updateField("pincode", event.target.value)}
                placeholder="PIN code"
                disabled={disabled}
              />
            </div>

            <div className="flex flex-wrap justify-end gap-2 border-t border-[var(--border)] pt-4">
              <button
                type="button"
                onClick={closeForm}
                disabled={disabled}
                className="inline-flex items-center gap-2 rounded-lg border border-[var(--border)] bg-[var(--surface)] px-4 py-2.5 text-sm font-medium text-[var(--muted)] transition-colors hover:bg-[var(--surface-raised)] disabled:opacity-50"
              >
                <X className="h-4 w-4" />
                Cancel
              </button>

              <button
                type="submit"
                disabled={disabled || !formData.name.trim()}
                className="inline-flex items-center gap-2 rounded-lg bg-[var(--accent)] px-4 py-2.5 text-sm font-medium text-white transition-opacity hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-50"
              >
                <Check className="h-4 w-4" />
                {editingBranchId ? "Save changes" : "Create branch"}
              </button>
            </div>
          </form>
        </SettingsCard>
      )}

      <SettingsCard
        title="Your branches"
        description={`${branches.length} branch${branches.length === 1 ? "" : "es"} configured.`}
      >
        {branches.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-10 text-center">
            <Building2 className="h-9 w-9 text-[var(--muted)]" />

            <p className="mt-3 text-sm font-medium text-[var(--ink)]">
              No branches added yet
            </p>

            <p className="mt-1 text-xs text-[var(--muted)]">
              Create your first branch to get started.
            </p>
          </div>
        ) : (
          <div className="space-y-3">
            {branches.map((branch) => {
              const isActive = branch.id === activeBranchId;

              return (
                <div
                  key={branch.id}
                  className={[
                    "rounded-xl border p-4 transition-colors",
                    isActive
                      ? "border-[var(--accent)]/40 bg-[var(--accent)]/5"
                      : "border-[var(--border)] bg-[var(--surface)]",
                  ].join(" ")}
                >
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <button
                      type="button"
                      onClick={() => onSelectBranch(branch.id)}
                      disabled={disabled}
                      className="flex min-w-0 flex-1 items-start gap-3 text-left disabled:cursor-not-allowed"
                    >
                      <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-[var(--surface-raised)] text-[var(--accent)]">
                        <Building2 className="h-5 w-5" />
                      </div>

                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-2">
                          <p className="text-sm font-semibold text-[var(--ink)]">
                            {branch.name}
                          </p>

                          {isActive && (
                            <span className="rounded-full bg-[var(--accent)]/10 px-2 py-0.5 text-[10px] font-semibold text-[var(--accent)]">
                              Active
                            </span>
                          )}
                        </div>

                        {branch.code && (
                          <p className="mt-1 text-xs text-[var(--muted)]">
                            Code: {branch.code}
                          </p>
                        )}

                        {(branch.city || branch.state) && (
                          <p className="mt-1 flex items-center gap-1 text-xs text-[var(--muted)]">
                            <MapPin className="h-3 w-3 shrink-0" />
                            {[branch.city, branch.state]
                              .filter(Boolean)
                              .join(", ")}
                          </p>
                        )}
                      </div>
                    </button>

                    <div className="flex shrink-0 items-center gap-1">
                      <button
                        type="button"
                        onClick={() => openEditForm(branch)}
                        disabled={disabled}
                        aria-label={`Edit ${branch.name}`}
                        className="rounded-lg p-2 text-[var(--muted)] transition-colors hover:bg-[var(--surface-raised)] hover:text-[var(--accent)] disabled:opacity-50"
                      >
                        <Pencil className="h-4 w-4" />
                      </button>

                      <button
                        type="button"
                        onClick={() => handleDelete(branch)}
                        disabled={disabled || isActive}
                        aria-label={`Delete ${branch.name}`}
                        title={
                          isActive
                            ? "Select another active branch before deleting this one"
                            : "Delete branch"
                        }
                        className="rounded-lg p-2 text-red-500 transition-colors hover:bg-red-500/10 disabled:cursor-not-allowed disabled:opacity-30"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </SettingsCard>
    </div>
  );
}
