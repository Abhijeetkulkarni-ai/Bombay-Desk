"use client";
import { useEffect, useState } from "react";

/** Reads the branch the sidebar persisted and follows "branch-changed" events. */
export function useActiveBranch() {
  const [branchId, setBranchId] = useState<string | null>(null);
  const [initialized, setInitialized] = useState(false);

  useEffect(() => {
    const read = (event?: Event) => {
      const detail = (event as CustomEvent<{ branchId?: string }> | undefined)?.detail;
      setBranchId(detail?.branchId || window.localStorage.getItem("active_branch_id") || null);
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
