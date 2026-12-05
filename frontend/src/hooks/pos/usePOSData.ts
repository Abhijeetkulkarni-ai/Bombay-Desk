"use client";
import { useCallback, useEffect, useState } from "react";
import { fetchPOS } from "@/lib/pos/api";
import type { POSData } from "@/lib/pos/types";

export function usePOSData(branchId: string | null, onError: (m: string) => void) {
  const [data, setData] = useState<POSData | null>(null);
  const [loading, setLoading] = useState(true);

  const reload = useCallback(
    async (silent = false) => {
      if (!branchId) {
        setData(null);
        setLoading(false);
        return;
      }
      try {
        if (!silent) setLoading(true);
        const r = await fetchPOS(branchId);
        if (!r?.branch?.id) throw new Error("POS loaded, but no active branch was returned.");
        if (r.branch.id !== branchId) throw new Error("POS returned a different branch. Refresh and try again.");
        setData({
          ...r,
          tables: Array.isArray(r.tables) ? r.tables : [],
          menu: {
            categories: Array.isArray(r.menu?.categories) ? r.menu.categories : [],
            items: Array.isArray(r.menu?.items) ? r.menu.items : [],
          },
        });
      } catch (err) {
        onError(err instanceof Error ? err.message : "Unable to load POS.");
      } finally {
        setLoading(false);
      }
    },
    [branchId, onError],
  );

  return { data, loading, reload };
}
