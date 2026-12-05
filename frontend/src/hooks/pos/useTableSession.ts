"use client";
import { useCallback, useState } from "react";
import { getTableSession } from "@/lib/pos/api";
import type { ActiveOrder, TableSession } from "@/lib/pos/types";

export function useTableSession(branchId: string | null, onError: (m: string) => void) {
  const [session, setSession] = useState<TableSession | null>(null);
  const [orders, setOrders] = useState<ActiveOrder[]>([]);
  const [loading, setLoading] = useState(false);

  const clear = useCallback(() => {
    setSession(null);
    setOrders([]);
  }, []);

  const load = useCallback(
    async (tableId: string, forBranch = branchId) => {
      if (!forBranch) return;
      try {
        setLoading(true);
        const r = await getTableSession(tableId, forBranch);
        if (r.session && r.session.branch_id !== forBranch) {
          throw new Error("That table session belongs to another branch.");
        }
        setSession(r.session);
        setOrders(r.orders ?? []);
      } catch (err) {
        clear();
        onError(err instanceof Error ? err.message : "Unable to load table session.");
      } finally {
        setLoading(false);
      }
    },
    [branchId, clear, onError],
  );

  const total = orders.reduce((s, o) => s + Number(o.total ?? 0), 0);

  return { session, orders, loading, total, load, clear, setSession, setOrders };
}
