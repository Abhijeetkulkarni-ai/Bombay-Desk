"use client";

import { useCallback, useEffect, useState } from "react";

import {
  createFloorObject,
  deleteFloorObject,
  getFloorObjects,
  updateFloorObject,
  type FloorObject,
  type FloorObjectInput,
} from "@/lib/api/tables";

type Props = {
  branchId: string | null;
};

export function useFloorPlanner({ branchId }: Props) {
  const [objects, setObjects] = useState<FloorObject[]>([]);
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const loadObjects = useCallback(async () => {
    if (!branchId) {
      setObjects([]);
      return;
    }

    try {
      setLoading(true);
      setError(null);

      const result = await getFloorObjects(branchId);
      setObjects(result);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Unable to load floor-plan objects.",
      );
    } finally {
      setLoading(false);
    }
  }, [branchId]);

  useEffect(() => {
    setObjects([]);
    setError(null);

    if (!branchId) {
      setLoading(false);
      return;
    }

    void loadObjects();
  }, [branchId, loadObjects]);

  const addObject = useCallback(
    async (input: FloorObjectInput) => {
      if (!branchId) {
        throw new Error("No active branch is selected.");
      }

      try {
        setSaving(true);
        setError(null);

        const created = await createFloorObject(branchId, input);

        setObjects((current) => [...current, created]);

        return created;
      } catch (err) {
        const message =
          err instanceof Error ? err.message : "Unable to create floor object.";

        setError(message);
        throw err;
      } finally {
        setSaving(false);
      }
    },
    [branchId],
  );

  const editObject = useCallback(
    async (objectId: string, input: Partial<FloorObjectInput>) => {
      try {
        setSaving(true);
        setError(null);

        const updated = await updateFloorObject(objectId, input);

        setObjects((current) =>
          current.map((item) => (item.id === objectId ? updated : item)),
        );

        return updated;
      } catch (err) {
        const message =
          err instanceof Error ? err.message : "Unable to update floor object.";

        setError(message);
        throw err;
      } finally {
        setSaving(false);
      }
    },
    [],
  );

  const removeObject = useCallback(async (objectId: string) => {
    try {
      setSaving(true);
      setError(null);

      await deleteFloorObject(objectId);

      setObjects((current) => current.filter((item) => item.id !== objectId));
    } catch (err) {
      const message =
        err instanceof Error ? err.message : "Unable to delete floor object.";

      setError(message);
      throw err;
    } finally {
      setSaving(false);
    }
  }, []);

  return {
    objects,
    loading,
    saving,
    error,
    setError,
    loadObjects,
    addObject,
    editObject,
    removeObject,
  };
}
