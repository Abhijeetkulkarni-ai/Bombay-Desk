"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";

import { createClient } from "@/lib/supabase/client";

const STORAGE_KEY = "active_branch_id";
const RESTAURANT_STORAGE_KEY = "active_restaurant_id";

export type Branch = {
  id: string;
  restaurant_id?: string;
  name: string;
  code?: string | null;
  phone?: string | null;
  address?: string | null;
  city?: string | null;
  state?: string | null;
  pincode?: string | null;
  is_active?: boolean;
};

type BranchContextValue = {
  branches: Branch[];
  activeBranch: Branch | null;
  activeBranchId: string | null;
  initialized: boolean;
  setActiveBranch: (branchId: string) => void;
  refreshBranches: () => Promise<void>;
};

const BranchContext = createContext<BranchContextValue | null>(null);

export function BranchProvider({
  children,
}: {
  children: ReactNode;
}) {
  const [branches, setBranches] = useState<Branch[]>([]);
  const [activeBranchId, setActiveBranchIdState] =
    useState<string | null>(null);
  const [initialized, setInitialized] = useState(false);

  const loadBranches = useCallback(async () => {
    const supabase = createClient();

    const {
      data: { session },
      error: sessionError,
    } = await supabase.auth.getSession();

    if (sessionError) {
      throw new Error(sessionError.message);
    }

    if (!session?.access_token) {
      setBranches([]);
      setActiveBranchIdState(null);
      return;
    }

    const apiUrl = (
      process.env.NEXT_PUBLIC_API_URL ??
      "http://localhost:4000/api/v1"
    ).replace(/\/$/, "");

    const response = await fetch(
      `${apiUrl}/auth/me`,
      {
        method: "GET",
        headers: {
          Accept: "application/json",
          Authorization: `Bearer ${session.access_token}`,
        },
        cache: "no-store",
      },
    );

    const result = await response.json().catch(() => null);

    if (response.status === 401) {
      setBranches([]);
      setActiveBranchIdState(null);
      return;
    }

    if (!response.ok || !result?.success) {
      throw new Error(
        result?.message ??
          "Unable to load restaurant branches.",
      );
    }

    /*
     * IMPORTANT:
     *
     * Your /auth/me response is:
     *
     * {
     *   success: true,
     *   data: {
     *     branches: [...]
     *     activeBranch: {...}
     *   }
     * }
     *
     * The previous context was reading result.branches directly,
     * which produced an empty branch list and left Dashboard stuck
     * on "Selecting branch...".
     */
    const workspace = result.data ?? result;

    const nextBranches: Branch[] = Array.isArray(
      workspace?.branches,
    )
      ? workspace.branches
      : [];

    setBranches(nextBranches);

    const storedId =
      typeof window !== "undefined"
        ? window.localStorage.getItem(STORAGE_KEY)
        : null;

    const storedBranch = nextBranches.find(
      (branch) =>
        branch.id === storedId &&
        branch.is_active !== false,
    );

    const apiActiveId =
      workspace?.activeBranch?.id &&
      nextBranches.some(
        (branch) =>
          branch.id === workspace.activeBranch.id &&
          branch.is_active !== false,
      )
        ? workspace.activeBranch.id
        : null;

    const nextActiveId =
      storedBranch?.id ??
      apiActiveId ??
      nextBranches.find(
        (branch) => branch.is_active !== false,
      )?.id ??
      null;

    setActiveBranchIdState(nextActiveId);

    if (
      typeof window !== "undefined" &&
      nextActiveId
    ) {
      window.localStorage.setItem(
        STORAGE_KEY,
        nextActiveId,
      );

      const selected = nextBranches.find(
        (branch) => branch.id === nextActiveId,
      );

      if (selected?.restaurant_id) {
        window.localStorage.setItem(
          RESTAURANT_STORAGE_KEY,
          selected.restaurant_id,
        );
      }
    }
  }, []);

  useEffect(() => {
    let cancelled = false;

    setInitialized(false);

    loadBranches()
      .catch((error) => {
        if (!cancelled) {
          console.error(
            "Branch context error:",
            error,
          );
        }
      })
      .finally(() => {
        if (!cancelled) {
          setInitialized(true);
        }
      });

    return () => {
      cancelled = true;
    };
  }, [loadBranches]);

  /*
   * Compatibility listener.
   *
   * Older pages can still dispatch branch-changed, but the Sidebar
   * now calls setActiveBranch() directly.
   */
  useEffect(() => {
    const onBranchChanged = (event: Event) => {
      const customEvent =
        event as CustomEvent<{
          branchId?: string;
          restaurantId?: string;
        }>;

      const branchId =
        customEvent.detail?.branchId;

      if (!branchId) {
        return;
      }

      const exists = branches.some(
        (branch) =>
          branch.id === branchId &&
          branch.is_active !== false,
      );

      if (!exists) {
        return;
      }

      setActiveBranchIdState(branchId);

      if (typeof window !== "undefined") {
        window.localStorage.setItem(
          STORAGE_KEY,
          branchId,
        );

        const branch = branches.find(
          (item) => item.id === branchId,
        );

        if (branch?.restaurant_id) {
          window.localStorage.setItem(
            RESTAURANT_STORAGE_KEY,
            branch.restaurant_id,
          );
        }
      }
    };

    window.addEventListener(
      "branch-changed",
      onBranchChanged,
    );

    return () => {
      window.removeEventListener(
        "branch-changed",
        onBranchChanged,
      );
    };
  }, [branches]);

  const setActiveBranch = useCallback(
    (branchId: string) => {
      const branch = branches.find(
        (item) =>
          item.id === branchId &&
          item.is_active !== false,
      );

      if (!branch) {
        console.warn(
          "Cannot activate unknown/inactive branch:",
          branchId,
        );
        return;
      }

      /*
       * Update React state FIRST.
       *
       * Every consumer using useBranch() will re-render immediately.
       */
      setActiveBranchIdState(branch.id);

      if (typeof window !== "undefined") {
        window.localStorage.setItem(
          STORAGE_KEY,
          branch.id,
        );

        if (branch.restaurant_id) {
          window.localStorage.setItem(
            RESTAURANT_STORAGE_KEY,
            branch.restaurant_id,
          );
        }

        /*
         * Keep the event for existing pages that still use it.
         */
        window.dispatchEvent(
          new CustomEvent(
            "branch-changed",
            {
              detail: {
                branchId: branch.id,
                restaurantId:
                  branch.restaurant_id ?? null,
                branch,
              },
            },
          ),
        );
      }
    },
    [branches],
  );

  const activeBranch = useMemo(
    () =>
      branches.find(
        (branch) =>
          branch.id === activeBranchId,
      ) ?? null,
    [branches, activeBranchId],
  );

  const value = useMemo(
    () => ({
      branches,
      activeBranch,
      activeBranchId,
      initialized,
      setActiveBranch,
      refreshBranches: loadBranches,
    }),
    [
      branches,
      activeBranch,
      activeBranchId,
      initialized,
      setActiveBranch,
      loadBranches,
    ],
  );

  return (
    <BranchContext.Provider value={value}>
      {children}
    </BranchContext.Provider>
  );
}

export function useBranch() {
  const context = useContext(BranchContext);

  if (!context) {
    throw new Error(
      "useBranch must be used inside <BranchProvider>.",
    );
  }

  return context;
}
