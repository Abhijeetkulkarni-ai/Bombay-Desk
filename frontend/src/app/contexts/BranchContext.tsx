
"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from "react";

import { useAuth } from "./AuthContext";

const STORAGE_KEY = "active_branch_id";
const RESTAURANT_STORAGE_KEY = "active_restaurant_id";
const CACHE_PREFIX = "branch_context_v1_";
const CACHE_TTL = 10 * 60 * 1000;

type Branch = {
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

type BranchCache = {
  userId: string;
  branches: Branch[];
  activeBranchId: string | null;
  expiresAt: number;
};

type WorkspaceResponse = {
  branches: Branch[];
  activeBranchId: string | null;
};

type BranchContextValue = {
  branches: Branch[];
  activeBranch: Branch | null;
  activeBranchId: string | null;
  initialized: boolean;
  setActiveBranch: (branchId: string) => void;
  refreshBranches: () => Promise<void>;
};

const BranchContext =
  createContext<BranchContextValue | null>(null);

// Deduplicate simultaneous workspace requests.
// The token is included to prevent sharing requests across sessions.
const workspaceRequests = new Map<
  string,
  Promise<WorkspaceResponse>
>();

function getCacheKey(userId: string) {
  return `${CACHE_PREFIX}${userId}`;
}

function readCache(userId: string): BranchCache | null {
  try {
    const key = getCacheKey(userId);
    const raw = sessionStorage.getItem(key);

    if (!raw) return null;

    const cache = JSON.parse(raw) as BranchCache;

    if (
      cache.userId !== userId ||
      !Array.isArray(cache.branches) ||
      typeof cache.expiresAt !== "number" ||
      cache.expiresAt <= Date.now()
    ) {
      sessionStorage.removeItem(key);
      return null;
    }

    return cache;
  } catch {
    return null;
  }
}

function writeCache(
  userId: string,
  branches: Branch[],
  activeBranchId: string | null,
) {
  try {
    const cache: BranchCache = {
      userId,
      branches,
      activeBranchId,
      expiresAt: Date.now() + CACHE_TTL,
    };

    sessionStorage.setItem(
      getCacheKey(userId),
      JSON.stringify(cache),
    );
  } catch {
    // Continue without caching.
  }
}

function clearBranchStorage() {
  try {
    localStorage.removeItem(STORAGE_KEY);
    localStorage.removeItem(RESTAURANT_STORAGE_KEY);
  } catch {
    // Ignore storage errors.
  }
}

function getValidBranchId(
  branches: Branch[],
  preferredId: string | null,
) {
  const preferred = branches.find(
    (branch) =>
      branch.id === preferredId &&
      branch.is_active !== false,
  );

  return (
    preferred?.id ??
    branches.find(
      (branch) => branch.is_active !== false,
    )?.id ??
    null
  );
}

async function fetchWorkspace(
  userId: string,
  accessToken: string,
): Promise<WorkspaceResponse> {
  const requestKey = `${userId}:${accessToken}`;

  const existingRequest = workspaceRequests.get(requestKey);

  if (existingRequest) {
    return existingRequest;
  }

  const request = (async () => {
    const apiUrl = (
      process.env.NEXT_PUBLIC_API_URL ??
      "http://localhost:4000/api/v1"
    ).replace(/\/$/, "");

    const response = await fetch(`${apiUrl}/auth/me`, {
      method: "GET",
      headers: {
        Accept: "application/json",
        Authorization: `Bearer ${accessToken}`,
      },
      cache: "no-store",
    });

    const result = await response.json().catch(() => null);

    if (response.status === 401) {
      try {
        sessionStorage.removeItem(getCacheKey(userId));
      } catch {
        // Ignore storage errors.
      }

      throw new Error("SESSION_EXPIRED");
    }

    if (!response.ok || !result?.success) {
      throw new Error(
        result?.message ?? "Unable to load restaurant branches.",
      );
    }

    const workspace = result.data ?? result;

    return {
      branches: Array.isArray(workspace?.branches)
        ? (workspace.branches as Branch[])
        : [],
      activeBranchId: workspace?.activeBranch?.id ?? null,
    };
  })();

  workspaceRequests.set(requestKey, request);

  try {
    return await request;
  } finally {
    if (workspaceRequests.get(requestKey) === request) {
      workspaceRequests.delete(requestKey);
    }
  }
}

export function BranchProvider({
  children,
}: {
  children: ReactNode;
}) {
  const { user, accessToken, loading: authLoading } = useAuth();

  const [branches, setBranches] = useState<Branch[]>([]);
  const [activeBranchId, setActiveBranchIdState] =
    useState<string | null>(null);
  const [initialized, setInitialized] = useState(false);
  const [currentUserId, setCurrentUserId] =
    useState<string | null>(null);

  const requestVersion = useRef(0);

  const applyBranches = useCallback(
    (
      userId: string,
      nextBranches: Branch[],
      preferredId: string | null,
      persistCache = true,
    ) => {
      const nextActiveId = getValidBranchId(
        nextBranches,
        preferredId,
      );

      setCurrentUserId(userId);
      setBranches(nextBranches);
      setActiveBranchIdState(nextActiveId);

      try {
        if (nextActiveId) {
          localStorage.setItem(STORAGE_KEY, nextActiveId);

          const selected = nextBranches.find(
            (branch) => branch.id === nextActiveId,
          );

          if (selected?.restaurant_id) {
            localStorage.setItem(
              RESTAURANT_STORAGE_KEY,
              selected.restaurant_id,
            );
          }
        } else {
          clearBranchStorage();
        }
      } catch {
        // Continue without localStorage.
      }

      if (persistCache) {
        writeCache(userId, nextBranches, nextActiveId);
      }
    },
    [],
  );

  const loadBranches = useCallback(
    async (forceRefresh = false) => {
      const version = ++requestVersion.current;

      if (authLoading) return;

      const userId = user?.id;
      const token = accessToken;

      if (!userId || !token) {
        setCurrentUserId(null);
        setBranches([]);
        setActiveBranchIdState(null);
        clearBranchStorage();
        setInitialized(true);
        return;
      }

      setInitialized(false);

      try {
        if (!forceRefresh) {
          const cached = readCache(userId);

          if (cached) {
            let storedId: string | null = null;

            try {
              storedId = localStorage.getItem(STORAGE_KEY);
            } catch {
              // Ignore storage errors.
            }

            if (version !== requestVersion.current) return;

            applyBranches(
              userId,
              cached.branches,
              storedId ?? cached.activeBranchId,
              false,
            );

            setInitialized(true);
            return;
          }
        }

        const workspace = await fetchWorkspace(userId, token);

        if (version !== requestVersion.current) return;

        let storedId: string | null = null;

        try {
          storedId = localStorage.getItem(STORAGE_KEY);
        } catch {
          // Ignore storage errors.
        }

        applyBranches(
          userId,
          workspace.branches,
          storedId ?? workspace.activeBranchId,
        );
      } catch (error) {
        if (version !== requestVersion.current) return;

        if (
          error instanceof Error &&
          error.message === "SESSION_EXPIRED"
        ) {
          setBranches([]);
          setActiveBranchIdState(null);
          setCurrentUserId(null);
          clearBranchStorage();
        } else {
          console.error("Branch context error:", error);
        }
      } finally {
        if (version === requestVersion.current) {
          setInitialized(true);
        }
      }
    },
    [authLoading, user, accessToken, applyBranches],
  );

  // Initialize or refresh workspace when authentication changes.
  useEffect(() => {
    if (authLoading) {
      setInitialized(false);
      return;
    }

    void loadBranches();
  }, [authLoading, user?.id, accessToken, loadBranches]);

  const refreshBranches = useCallback(async () => {
    await loadBranches(true);
  }, [loadBranches]);

  // Listen for branch changes from other components.
  useEffect(() => {
    const onBranchChanged = (event: Event) => {
      const customEvent =
        event as CustomEvent<{ branchId?: string }>;

      const branchId = customEvent.detail?.branchId;

      if (!branchId) return;

      const branch = branches.find(
        (item) =>
          item.id === branchId &&
          item.is_active !== false,
      );

      if (!branch) return;

      setActiveBranchIdState(branch.id);

      try {
        localStorage.setItem(STORAGE_KEY, branch.id);

        if (branch.restaurant_id) {
          localStorage.setItem(
            RESTAURANT_STORAGE_KEY,
            branch.restaurant_id,
          );
        }

        if (currentUserId) {
          writeCache(currentUserId, branches, branch.id);
        }
      } catch {
        // Ignore storage errors.
      }
    };

    window.addEventListener("branch-changed", onBranchChanged);

    return () => {
      window.removeEventListener(
        "branch-changed",
        onBranchChanged,
      );
    };
  }, [branches, currentUserId]);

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

      setActiveBranchIdState(branch.id);

      try {
        localStorage.setItem(STORAGE_KEY, branch.id);

        if (branch.restaurant_id) {
          localStorage.setItem(
            RESTAURANT_STORAGE_KEY,
            branch.restaurant_id,
          );
        }
      } catch {
        // Ignore storage errors.
      }

      if (currentUserId) {
        writeCache(currentUserId, branches, branch.id);
      }

      window.dispatchEvent(
        new CustomEvent("branch-changed", {
          detail: {
            branchId: branch.id,
            restaurantId: branch.restaurant_id ?? null,
            branch,
          },
        }),
      );
    },
    [branches, currentUserId],
  );

  const activeBranch = useMemo(
    () =>
      branches.find(
        (branch) => branch.id === activeBranchId,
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
      refreshBranches,
    }),
    [
      branches,
      activeBranch,
      activeBranchId,
      initialized,
      setActiveBranch,
      refreshBranches,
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
