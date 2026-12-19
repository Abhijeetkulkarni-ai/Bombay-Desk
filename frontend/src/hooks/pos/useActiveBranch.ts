
"use client";

import { useEffect, useState } from "react";

/**
 * Sets the active branch across the application.
 * Persists the branch ID and notifies all listening components.
 */
export function setActiveBranch(branchId: string) {
  if (typeof window === "undefined" || !branchId) return;

  window.localStorage.setItem("active_branch_id", branchId);

  window.dispatchEvent(
    new CustomEvent("branch-changed", {
      detail: { branchId },
    }),
  );
}

/** Reads the persisted branch and follows branch changes. */
export function useActiveBranch() {
  const [branchId, setBranchId] = useState<string | null>(null);
  const [initialized, setInitialized] = useState(false);

  useEffect(() => {
    const read = (event?: Event) => {
      const detail = (
        event as CustomEvent<{ branchId?: string }> | undefined
      )?.detail;

      setBranchId(
        detail?.branchId ||
          window.localStorage.getItem("active_branch_id") ||
          null,
      );

      setInitialized(true);
    };

    read();

    window.addEventListener("branch-changed", read);
    window.addEventListener("storage", read);

    return () => {
      window.removeEventListener("branch-changed", read);
      window.removeEventListener("storage", read);
    };
  }, []);

  return { branchId, initialized };
}
