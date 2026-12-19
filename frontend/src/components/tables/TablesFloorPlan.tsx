
"use client";

import {
  useCallback,
  useMemo,
  useRef,
  useState,
  type PointerEvent as ReactPointerEvent,
} from "react";

import {
  Armchair,
  Check,
  Pencil,
  Users,
  MapPin,
  Move,
  Maximize2,
  Save,
  Shapes,
  Trash2,
  RotateCw,
  BrickWall,
  DoorOpen,
  AppWindow,
  Sofa,
  ChefHat,
  Loader2,
} from "lucide-react";

import type {
  FloorObject,
  FloorObjectInput,
  FloorObjectType,
  RestaurantTable,
} from "@/lib/api/tables";

import type {
  FloorTable,
  FloorTableLayout,
  FloorTableShape,
} from "@/lib/tables/types";

import {
  getStatusClasses,
  getStatusLabel,
} from "@/lib/tables/utils";

import {
  FloorObjectShape,
  TableChairs,
} from "./FloorShapes";

type Props = {
  tables: RestaurantTable[];
  selectedTable: RestaurantTable | null;
  onSelect: (table: RestaurantTable) => void;
  onLayoutChange: (
    table: RestaurantTable,
    layout: FloorTableLayout,
  ) => Promise<void>;
  layoutSavingId: string | null;

  floorObjects: FloorObject[];
  objectsLoading: boolean;
  objectsSaving: boolean;
  objectsError: string | null;

  onAddFloorObject: (input: FloorObjectInput) => Promise<FloorObject>;
  onEditFloorObject: (
    id: string,
    input: Partial<FloorObjectInput>,
  ) => Promise<FloorObject>;
  onRemoveFloorObject: (id: string) => Promise<void>;

  canvasClassName?: string;
  defaultEditing?: boolean;
};

type Layout = FloorTableLayout;

type PositionedTable = {
  table: FloorTable;
  layout: Layout;
};

type DragSession = {
  tableId: string;
  pointerId: number;
  mode: "move" | "resize";
  startX: number;
  startY: number;
  startLayout: Layout;
  currentLayout: Layout;
  canvasWidth: number;
  canvasHeight: number;
};

type ObjectBox = {
  position_x: number;
  position_y: number;
  width: number;
  height: number;
};

type ObjectDrag = {
  objectId: string;
  pointerId: number;
  mode: "move" | "resize";
  startX: number;
  startY: number;
  start: ObjectBox;
  current: ObjectBox;
  rotation: number;
  canvasWidth: number;
  canvasHeight: number;
};

const OBJ_MIN = 1.5;
const round2 = (n: number) => Math.round(n * 100) / 100;

const MIN_SIZE = 8;
const MAX_SIZE = 40;

const clamp = (v: number, min: number, max: number) =>
  Math.max(min, Math.min(max, v));

function SizeField({
  label,
  value,
  max,
  disabled,
  onCommit,
}: {
  label: string;
  value: number;
  max: number;
  disabled: boolean;
  onCommit: (v: number) => void;
}) {
  const [text, setText] = useState(String(round2(value)));

  const commit = () => {
    const n = Number(text);

    if (!Number.isFinite(n)) {
      return setText(String(round2(value)));
    }

    const v = clamp(n, OBJ_MIN, max);

    if (Math.abs(v - value) > 0.01) {
      onCommit(round2(v));
    } else {
      setText(String(round2(value)));
    }
  };

  return (
    <label className="flex items-center gap-1.5 text-xs text-[var(--muted)]">
      {label}

      <input
        type="number"
        step="0.5"
        min={OBJ_MIN}
        max={max}
        disabled={disabled}
        value={text}
        onChange={(e) => setText(e.target.value)}
        onBlur={commit}
        onKeyDown={(e) => e.key === "Enter" && commit()}
        className="app-control h-9 w-16 px-2 text-xs"
      />

      %
    </label>
  );
}

const SHAPES: { value: FloorTableShape; label: string }[] = [
  { value: "square", label: "Square" },
  { value: "rectangle", label: "Rectangle" },
  { value: "round", label: "Round" },
];

const OBJECT_PRESETS: {
  type: FloorObjectType;
  label: string;
  width: number;
  height: number;
  icon: typeof BrickWall;
}[] = [
  { type: "wall", label: "Wall", width: 24, height: 3, icon: BrickWall },
  { type: "door", label: "Door", width: 10, height: 4, icon: DoorOpen },
  { type: "window", label: "Window", width: 18, height: 3, icon: AppWindow },
  { type: "sofa", label: "Sofa", width: 16, height: 10, icon: Sofa },
  { type: "kitchen", label: "Kitchen", width: 20, height: 16, icon: ChefHat },
];

const isValidNumber = (v: unknown): v is number =>
  typeof v === "number" && Number.isFinite(v);

function getTableLayout(table: FloorTable): Layout | null {
  if (
    !isValidNumber(table.position_x) ||
    !isValidNumber(table.position_y) ||
    !isValidNumber(table.width) ||
    !isValidNumber(table.height) ||
    table.width <= 0 ||
    table.height <= 0
  ) {
    return null;
  }

  const width = clamp(table.width, MIN_SIZE, MAX_SIZE);
  const height = clamp(table.height, MIN_SIZE, MAX_SIZE);

  return {
    section: table.section || "Main floor",
    shape:
      table.shape === "round" || table.shape === "rectangle"
        ? table.shape
        : "square",
    position_x: clamp(table.position_x, 0, 100 - width),
    position_y: clamp(table.position_y, 0, 100 - height),
    width,
    height,
  };
}

const getObjectLabel = (o: FloorObject) =>
  o.label || o.object_type.replaceAll("_", " ");

export function TablesFloorPlan({
  tables,
  selectedTable,
  onSelect,
  onLayoutChange,
  layoutSavingId,
  floorObjects,
  objectsLoading,
  objectsSaving,
  objectsError,
  onAddFloorObject,
  onEditFloorObject,
  onRemoveFloorObject,
  canvasClassName,
  defaultEditing = false,
}: Props) {
  const [editing, setEditing] = useState(defaultEditing);

  const dragSession = useRef<DragSession | null>(null);
  const suppressClick = useRef(false);
  const objectDrag = useRef<ObjectDrag | null>(null);

  const [previewLayouts, setPreviewLayouts] = useState<
    Record<string, Layout>
  >({});

  const [selectedObjectId, setSelectedObjectId] = useState<string | null>(
    null,
  );

  const [objectActionError, setObjectActionError] = useState<string | null>(
    null,
  );

  const [objectActionLoading, setObjectActionLoading] = useState(false);

  const [objectPreviews, setObjectPreviews] = useState<
    Record<string, ObjectBox>
  >({});

  const selectedObject = floorObjects.find(
    (o) => o.id === selectedObjectId,
  );

  const floorTables = useMemo(() => {
    const positioned: PositionedTable[] = [];
    const unplaced: FloorTable[] = [];

    for (const raw of tables) {
      const table = raw as FloorTable;
      const layout = getTableLayout(table);

      if (!layout) {
        unplaced.push(table);
      } else {
        positioned.push({
          table,
          layout: previewLayouts[table.id] ?? layout,
        });
      }
    }

    return { positioned, unplaced };
  }, [tables, previewLayouts]);

  const sections = useMemo(
    () => [
      ...new Set([
        ...floorTables.positioned.map(
          ({ layout }) => layout.section || "Main floor",
        ),
        ...floorObjects.map((o) => o.section || "Main floor"),
      ]),
    ],
    [floorTables.positioned, floorObjects],
  );

  const selectedFloorTable = floorTables.positioned.find(
    ({ table }) => table.id === selectedTable?.id,
  );

  const selectedLayout = selectedFloorTable?.layout;

  const updatePreview = useCallback((id: string, layout: Layout) => {
    setPreviewLayouts((c) => ({ ...c, [id]: layout }));
  }, []);

  const clearPreview = useCallback((id: string) => {
    setPreviewLayouts((c) => {
      const next = { ...c };
      delete next[id];
      return next;
    });
  }, []);

  const clearObjectPreview = useCallback((id: string) => {
    setObjectPreviews((c) => {
      const next = { ...c };
      delete next[id];
      return next;
    });
  }, []);

  /* ---------- drag / resize ---------- */

  const startInteraction = (
    event: ReactPointerEvent<HTMLElement>,
    table: FloorTable,
    layout: Layout,
    mode: "move" | "resize",
  ) => {
    if (!editing || layoutSavingId === table.id) return;

    event.preventDefault();
    event.stopPropagation();

    const canvas = event.currentTarget.closest<HTMLElement>(
      "[data-floor-canvas='true']",
    );

    if (!canvas) return;

    const bounds = canvas.getBoundingClientRect();

    if (!bounds.width || !bounds.height) return;

    onSelect(table);
    setSelectedObjectId(null);

    dragSession.current = {
      tableId: table.id,
      pointerId: event.pointerId,
      mode,
      startX: event.clientX,
      startY: event.clientY,
      startLayout: { ...layout },
      currentLayout: { ...layout },
      canvasWidth: bounds.width,
      canvasHeight: bounds.height,
    };

    event.currentTarget.setPointerCapture(event.pointerId);
  };

  const handlePointerMove = (
    event: ReactPointerEvent<HTMLElement>,
  ) => {
    const o = objectDrag.current;

    if (o && o.pointerId === event.pointerId) {
      const dxPx = event.clientX - o.startX;
      const dyPx = event.clientY - o.startY;

      let next: ObjectBox;

      if (o.mode === "move") {
        next = {
          ...o.start,
          position_x: clamp(
            o.start.position_x + (dxPx / o.canvasWidth) * 100,
            0,
            100 - o.start.width,
          ),
          position_y: clamp(
            o.start.position_y + (dyPx / o.canvasHeight) * 100,
            0,
            100 - o.start.height,
          ),
        };
      } else {
        const r = (o.rotation * Math.PI) / 180;
        const lx = dxPx * Math.cos(r) + dyPx * Math.sin(r);
        const ly = -dxPx * Math.sin(r) + dyPx * Math.cos(r);

        next = {
          ...o.start,
          width: clamp(
            o.start.width + (lx / o.canvasWidth) * 100,
            OBJ_MIN,
            100 - o.start.position_x,
          ),
          height: clamp(
            o.start.height + (ly / o.canvasHeight) * 100,
            OBJ_MIN,
            100 - o.start.position_y,
          ),
        };
      }

      o.current = next;

      setObjectPreviews((c) => ({
        ...c,
        [o.objectId]: next,
      }));

      return;
    }

    const s = dragSession.current;

    if (!s || s.pointerId !== event.pointerId) return;

    const dx = ((event.clientX - s.startX) / s.canvasWidth) * 100;
    const dy = ((event.clientY - s.startY) / s.canvasHeight) * 100;

    const start = s.startLayout;

    const next: Layout =
      s.mode === "move"
        ? {
            ...start,
            position_x: clamp(
              start.position_x + dx,
              0,
              100 - start.width,
            ),
            position_y: clamp(
              start.position_y + dy,
              0,
              100 - start.height,
            ),
          }
        : {
            ...start,
            width: clamp(
              start.width + dx,
              MIN_SIZE,
              Math.min(MAX_SIZE, 100 - start.position_x),
            ),
            height: clamp(
              start.height + dy,
              MIN_SIZE,
              Math.min(MAX_SIZE, 100 - start.position_y),
            ),
          };

    s.currentLayout = next;
    updatePreview(s.tableId, next);
  };

  const finishInteraction = async (
    event: ReactPointerEvent<HTMLElement>,
  ) => {
    const o = objectDrag.current;

    if (o && o.pointerId === event.pointerId) {
      objectDrag.current = null;

      const moved = (
        Object.keys(o.start) as (keyof ObjectBox)[]
      ).some((k) => Math.abs(o.current[k] - o.start[k]) > 0.01);

      if (!moved) return clearObjectPreview(o.objectId);

      suppressClick.current = true;

      window.setTimeout(() => {
        suppressClick.current = false;
      }, 0);

      const c = o.current;

      await runObjectAction(
        "Unable to save floor object.",
        async () => {
          await onEditFloorObject(o.objectId, {
            position_x: round2(c.position_x),
            position_y: round2(c.position_y),
            width: round2(c.width),
            height: round2(c.height),
          });
        },
      );

      clearObjectPreview(o.objectId);
      return;
    }

    const s = dragSession.current;

    if (!s || s.pointerId !== event.pointerId) return;

    dragSession.current = null;

    const a = s.currentLayout;
    const b = s.startLayout;

    const moved =
      Math.abs(a.position_x - b.position_x) > 0.01 ||
      Math.abs(a.position_y - b.position_y) > 0.01 ||
      Math.abs(a.width - b.width) > 0.01 ||
      Math.abs(a.height - b.height) > 0.01;

    if (!moved) return;

    suppressClick.current = true;

    window.setTimeout(() => {
      suppressClick.current = false;
    }, 0);

    const table = tables.find((t) => t.id === s.tableId);

    if (!table) return clearPreview(s.tableId);

    try {
      await onLayoutChange(table, s.currentLayout);
    } catch (error) {
      console.error("Unable to save table layout:", error);
    } finally {
      clearPreview(s.tableId);
    }
  };

  const cancelInteraction = (
    event: ReactPointerEvent<HTMLElement>,
  ) => {
    const o = objectDrag.current;

    if (o && o.pointerId === event.pointerId) {
      objectDrag.current = null;
      return clearObjectPreview(o.objectId);
    }

    const s = dragSession.current;

    if (!s || s.pointerId !== event.pointerId) return;

    dragSession.current = null;
    clearPreview(s.tableId);
  };

  const saveProperty = async (
    table: RestaurantTable,
    layout: Layout,
  ) => {
    updatePreview(table.id, layout);

    try {
      await onLayoutChange(table, layout);
    } catch (error) {
      console.error("Unable to update table:", error);
    } finally {
      clearPreview(table.id);
    }
  };

  /* ---------- floor objects ---------- */

  const startObjectInteraction = (
    event: ReactPointerEvent<HTMLElement>,
    object: FloorObject,
    mode: "move" | "resize",
  ) => {
    if (!editing || objectActionLoading || objectsSaving) return;

    event.preventDefault();
    event.stopPropagation();

    const canvas = event.currentTarget.closest<HTMLElement>(
      "[data-floor-canvas='true']",
    );

    if (!canvas) return;

    const bounds = canvas.getBoundingClientRect();

    if (!bounds.width || !bounds.height) return;

    const box: ObjectBox = {
      position_x: Number(object.position_x),
      position_y: Number(object.position_y),
      width: Number(object.width),
      height: Number(object.height),
    };

    setSelectedObjectId(object.id);

    objectDrag.current = {
      objectId: object.id,
      pointerId: event.pointerId,
      mode,
      startX: event.clientX,
      startY: event.clientY,
      start: box,
      current: { ...box },
      rotation: object.rotation ?? 0,
      canvasWidth: bounds.width,
      canvasHeight: bounds.height,
    };

    event.currentTarget.setPointerCapture(event.pointerId);
  };

  const runObjectAction = async (
    fallback: string,
    fn: () => Promise<void>,
  ) => {
    try {
      setObjectActionLoading(true);
      setObjectActionError(null);
      await fn();
    } catch (error) {
      setObjectActionError(
        error instanceof Error ? error.message : fallback,
      );
    } finally {
      setObjectActionLoading(false);
    }
  };

  const resizeSelectedObject = (
    patch: Partial<Pick<ObjectBox, "width" | "height">>,
  ) =>
    selectedObject &&
    runObjectAction("Unable to resize floor object.", async () => {
      await onEditFloorObject(selectedObject.id, patch);
    });

  const addFloorObject = (
    preset: (typeof OBJECT_PRESETS)[number],
  ) =>
    runObjectAction("Unable to add floor object.", async () => {
      const created = await onAddFloorObject({
        object_type: preset.type,
        label: preset.label,
        section:
          selectedLayout?.section ||
          selectedObject?.section ||
          sections[0] ||
          "Main floor",
        position_x: 40,
        position_y: 40,
        width: preset.width,
        height: preset.height,
        rotation: 0,
        z_index: 1,
        properties: {},
      });

      setSelectedObjectId(created.id);
    });

  const rotateSelectedObject = () =>
    selectedObject &&
    runObjectAction("Unable to rotate floor object.", async () => {
      await onEditFloorObject(selectedObject.id, {
        rotation: ((selectedObject.rotation ?? 0) + 90) % 360,
      });
    });

  const deleteSelectedObject = () =>
    selectedObject &&
    runObjectAction("Unable to delete floor object.", async () => {
      await onRemoveFloorObject(selectedObject.id);
      setSelectedObjectId(null);
    });

  const toggleEditing = () => {
    if (editing) {
      setSelectedObjectId(null);

      if (dragSession.current) {
        clearPreview(dragSession.current.tableId);
      }

      if (objectDrag.current) {
        clearObjectPreview(objectDrag.current.objectId);
      }

      dragSession.current = null;
      objectDrag.current = null;
    }

    setEditing((v) => !v);
  };

  /* ---------- render ---------- */

  return (
    <section className="app-card mt-6 p-4 sm:p-5">
      {/* HEADER */}
      <div className="mb-5 flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
        <div>
          <div className="flex items-center gap-2">
            <h2 className="text-lg font-semibold tracking-[-0.02em] text-[var(--ink)]">
              Floor designer
            </h2>

            {editing && (
              <span className="app-status app-status-online px-2 py-1 text-[10px] font-semibold">
                EDIT MODE
              </span>
            )}

            <button
              type="button"
              onClick={toggleEditing}
              aria-pressed={editing}
              className={`app-button inline-flex h-8 items-center gap-1.5 px-3 text-xs ${
                editing
                  ? "app-button-primary"
                  : "app-button-secondary"
              }`}
            >
              {editing ? <Check size={13} /> : <Pencil size={13} />}
              {editing ? "Done" : "Edit layout"}
            </button>
          </div>

          <p className="app-muted mt-1 text-xs">
            {editing
              ? "Move tables, resize them and manage your saved floor objects."
              : "Select a table to inspect it. Choose Edit layout to change the floor plan."}
          </p>
        </div>

        <div className="flex flex-wrap gap-x-4 gap-y-2 text-[11px] text-[var(--muted)]">
          {[
            "available",
            "occupied",
            "reserved",
            "cleaning",
            "out_of_service",
          ].map((status) => {
            const styles = getStatusClasses(status);

            return (
              <span
                key={status}
                className="inline-flex items-center gap-1.5"
              >
                <i className={`h-2 w-2 ${styles.dot}`} />
                {getStatusLabel(status)}
              </span>
            );
          })}
        </div>
      </div>

      {/* OBJECT TOOLBAR */}
      {editing && (
        <div className="mb-5 flex flex-col gap-3 rounded-[var(--radius-md)] border border-[var(--border)] bg-[var(--surface-raised)] p-3 lg:flex-row lg:items-center lg:justify-between">
          <div>
            <p className="text-[10px] font-semibold uppercase tracking-[0.12em] text-[var(--muted)]">
              Add to floor
            </p>

            <div className="mt-2 flex flex-wrap gap-2">
              {OBJECT_PRESETS.map((preset) => {
                const Icon = preset.icon;

                return (
                  <button
                    key={preset.type}
                    type="button"
                    disabled={objectActionLoading || objectsSaving}
                    onClick={() => void addFloorObject(preset)}
                    className="app-button app-button-secondary inline-flex h-9 items-center gap-2 px-3 text-xs disabled:cursor-not-allowed disabled:opacity-50"
                  >
                    <Icon size={14} />
                    {preset.label}
                  </button>
                );
              })}
            </div>
          </div>

          {selectedObject && (
            <div className="flex flex-wrap items-center gap-2 border-t border-[var(--border)] pt-3 lg:border-l lg:border-t-0 lg:pl-4 lg:pt-0">
              <span className="mr-1 text-xs font-semibold text-[var(--ink-secondary)]">
                {getObjectLabel(selectedObject)}
              </span>

              <SizeField
                key={`w-${selectedObject.id}-${selectedObject.width}`}
                label="W"
                value={Number(selectedObject.width)}
                max={100 - Number(selectedObject.position_x)}
                disabled={objectActionLoading || objectsSaving}
                onCommit={(width) =>
                  void resizeSelectedObject({ width })
                }
              />

              <SizeField
                key={`h-${selectedObject.id}-${selectedObject.height}`}
                label="H"
                value={Number(selectedObject.height)}
                max={100 - Number(selectedObject.position_y)}
                disabled={objectActionLoading || objectsSaving}
                onCommit={(height) =>
                  void resizeSelectedObject({ height })
                }
              />

              <button
                type="button"
                disabled={objectActionLoading || objectsSaving}
                onClick={() => void rotateSelectedObject()}
                className="app-button app-button-secondary inline-flex h-9 items-center gap-2 px-3 text-xs disabled:opacity-50"
              >
                <RotateCw size={13} />
                Rotate
              </button>

              <button
                type="button"
                disabled={objectActionLoading || objectsSaving}
                onClick={() => void deleteSelectedObject()}
                className="app-button app-button-danger inline-flex h-9 items-center gap-2 px-3 text-xs disabled:opacity-50"
              >
                <Trash2 size={13} />
                Delete
              </button>
            </div>
          )}
        </div>
      )}

      {/* SAVE / ERROR STATES */}
      {(objectsLoading || objectsSaving || objectActionLoading) && (
        <div className="mb-3 flex items-center gap-2 text-xs text-[var(--accent)]">
          <Loader2 size={13} className="animate-spin" />

          {objectsLoading
            ? "Loading floor-plan objects…"
            : "Saving floor-plan changes…"}
        </div>
      )}

      {(objectsError || objectActionError) && (
        <div className="app-error mb-3 px-3 py-2 text-xs">
          {objectsError || objectActionError}
        </div>
      )}

      {/* SELECTED TABLE INSPECTOR */}
      {selectedFloorTable && selectedLayout && (
        <div className="mb-5 flex flex-col gap-4 rounded-[var(--radius-md)] border border-[var(--border)] bg-[var(--surface-raised)] p-4 lg:flex-row lg:items-end lg:justify-between">
          <div>
            <p className="text-[10px] font-semibold uppercase tracking-[0.12em] text-[var(--muted)]">
              Selected table
            </p>

            <p className="mt-1 text-sm font-semibold text-[var(--ink)]">
              {selectedFloorTable.table.table_number}
            </p>

            <p className="app-muted mt-1 text-xs">
              {selectedFloorTable.table.capacity} seats ·{" "}
              {getStatusLabel(selectedFloorTable.table.status)}
            </p>
          </div>

          {editing && (
            <div className="flex flex-wrap items-end gap-3">
              <label className="flex flex-col gap-1">
                <span className="text-[10px] font-semibold uppercase tracking-wide text-[var(--muted)]">
                  Shape
                </span>

                <select
                  value={selectedLayout.shape}
                  disabled={layoutSavingId === selectedFloorTable.table.id}
                  onChange={(e) =>
                    void saveProperty(selectedFloorTable.table, {
                      ...selectedLayout,
                      shape: e.target.value as FloorTableShape,
                    })
                  }
                  className="app-control h-9 min-w-28 px-2 text-xs"
                >
                  {SHAPES.map((s) => (
                    <option key={s.value} value={s.value}>
                      {s.label}
                    </option>
                  ))}
                </select>
              </label>

              <label className="flex flex-col gap-1">
                <span className="text-[10px] font-semibold uppercase tracking-wide text-[var(--muted)]">
                  Section
                </span>

                <select
                  value={selectedLayout.section || "Main floor"}
                  disabled={layoutSavingId === selectedFloorTable.table.id}
                  onChange={(e) =>
                    void saveProperty(selectedFloorTable.table, {
                      ...selectedLayout,
                      section: e.target.value,
                    })
                  }
                  className="app-control h-9 min-w-32 px-2 text-xs"
                >
                  {[...new Set(["Main floor", ...sections])].map((s) => (
                    <option key={s} value={s}>
                      {s}
                    </option>
                  ))}
                </select>
              </label>

              <div className="flex h-9 items-center gap-2 text-xs text-[var(--muted)]">
                <Maximize2 size={13} />
                {Math.round(selectedLayout.width)} ×{" "}
                {Math.round(selectedLayout.height)}
              </div>

              {layoutSavingId === selectedFloorTable.table.id && (
                <span className="flex h-9 items-center gap-1.5 text-xs text-[var(--accent)]">
                  <Save size={13} />
                  Saving…
                </span>
              )}
            </div>
          )}
        </div>
      )}

      {/* FLOOR SECTIONS */}
      {sections.map((section) => {
        const sectionTables = floorTables.positioned.filter(
          ({ layout }) =>
            (layout.section || "Main floor") === section,
        );

        const sectionObjects = floorObjects
          .filter((o) => (o.section || "Main floor") === section)
          .sort((a, b) => (a.z_index ?? 0) - (b.z_index ?? 0));

        return (
          <div key={section} className="mb-5 last:mb-0">
            <div className="mb-2 flex items-center justify-between">
              <h3 className="text-xs font-semibold uppercase tracking-[0.12em] text-[var(--ink-secondary)]">
                {section}
              </h3>

              <span className="text-[11px] text-[var(--muted)]">
                {sectionTables.length} tables · {sectionObjects.length} objects
              </span>
            </div>

            {/* CANVAS */}
            <div
              data-floor-canvas="true"
              className={`relative min-h-[480px] touch-pan-y overflow-hidden rounded-[var(--radius-md)] border border-[var(--border)] bg-[var(--surface-raised)] ${
                canvasClassName ?? ""
              }`}
              style={{
                backgroundImage:
                  "linear-gradient(to right, color-mix(in srgb, var(--accent) 5%, transparent) 1px, transparent 1px), linear-gradient(to bottom, color-mix(in srgb, var(--accent) 5%, transparent) 1px, transparent 1px)",
                backgroundSize: "28px 28px",
              }}
              onPointerMove={handlePointerMove}
              onPointerUp={(e) => void finishInteraction(e)}
              onPointerCancel={cancelInteraction}
              onClick={() => setSelectedObjectId(null)}
            >
              {/* FLOOR OBJECTS */}
              {sectionObjects.map((object) => {
                const selected = selectedObjectId === object.id;
                const name = getObjectLabel(object);
                const box = objectPreviews[object.id] ?? object;

                return (
                  <button
                    key={object.id}
                    type="button"
                    aria-label={`Select ${name}`}
                    title={name}
                    tabIndex={editing ? 0 : -1}
                    onPointerDown={(e) =>
                      startObjectInteraction(e, object, "move")
                    }
                    onClick={(e) => {
                      e.stopPropagation();

                      if (suppressClick.current) {
                        suppressClick.current = false;
                        return;
                      }

                      setSelectedObjectId(object.id);
                    }}
                    className={[
                      "absolute z-[1] select-none transition-[filter]",
                      editing
                        ? "cursor-grab active:cursor-grabbing"
                        : "pointer-events-none",
                      selected
                        ? "z-[3] ring-2 ring-[var(--accent)] ring-offset-1 ring-offset-[var(--surface)]"
                        : "hover:z-[2] hover:brightness-[0.97]",
                    ].join(" ")}
                    style={{
                      left: `${box.position_x}%`,
                      top: `${box.position_y}%`,
                      width: `${box.width}%`,
                      height: `${box.height}%`,
                      transform: `rotate(${object.rotation ?? 0}deg)`,
                      transformOrigin: "center",
                      touchAction: editing ? "none" : "auto",
                    }}
                  >
                    <FloorObjectShape
                      type={object.object_type}
                      label={name}
                    />

                    {selected && editing && (
                      <span
                        role="presentation"
                        onPointerDown={(e) =>
                          startObjectInteraction(e, object, "resize")
                        }
                        className="absolute -bottom-2.5 -right-2.5 z-10 flex h-5 w-5 cursor-nwse-resize items-center justify-center rounded-sm border border-[var(--accent)] bg-[var(--surface)] text-[var(--accent)] shadow-sm"
                        style={{ touchAction: "none" }}
                        title="Drag to resize"
                      >
                        <Maximize2 size={10} />
                      </span>
                    )}
                  </button>
                );
              })}

              {/* TABLES */}
              {sectionTables.map(({ table, layout }) => {
                const styles = getStatusClasses(table.status);
                const active = selectedTable?.id === table.id;
                const round = layout.shape === "round";
                const saving = layoutSavingId === table.id;

                return (
                  <div
                    key={table.id}
                    role="button"
                    tabIndex={0}
                    aria-label={`${table.table_number}, ${table.capacity} seats`}
                    onClick={(e) => {
                      e.stopPropagation();

                      if (suppressClick.current) {
                        suppressClick.current = false;
                        return;
                      }

                      setSelectedObjectId(null);
                      onSelect(table);
                    }}
                    onKeyDown={(e) => {
                      if (e.key === "Enter" || e.key === " ") {
                        e.preventDefault();
                        setSelectedObjectId(null);
                        onSelect(table);
                      }
                    }}
                    onPointerDown={(e) => {
                      if (
                        (e.target as HTMLElement).dataset.resizeHandle ===
                        "true"
                      ) {
                        return;
                      }

                      startInteraction(e, table, layout, "move");
                    }}
                    className={[
                      "group absolute z-[2] select-none outline-none hover:z-[4]",
                      editing
                        ? "cursor-grab active:cursor-grabbing"
                        : "cursor-pointer",
                      active ? "z-[5]" : "",
                      saving ? "opacity-70" : "",
                    ].join(" ")}
                    style={{
                      left: `${layout.position_x}%`,
                      top: `${layout.position_y}%`,
                      width: `${layout.width}%`,
                      height: `${layout.height}%`,
                      minWidth: 92,
                      minHeight: 88,
                      touchAction: editing ? "none" : "auto",
                    }}
                  >
                    <TableChairs
                      shape={layout.shape}
                      capacity={table.capacity}
                    />

                    {/* TABLE TOP */}
                    <div
                      className={[
                        "absolute inset-3 flex flex-col items-center justify-center border bg-[var(--surface)] shadow-sm transition-shadow group-hover:shadow-md",
                        styles.card,
                        round ? "rounded-full" : "rounded-md",
                        active
                          ? "border-[var(--accent)] ring-2 ring-[var(--accent)] ring-offset-2 ring-offset-[var(--surface)]"
                          : "border-[var(--border)] group-focus-visible:ring-2 group-focus-visible:ring-[var(--accent)]",
                      ].join(" ")}
                    >
                      <span
                        className={`mb-0.5 flex h-6 w-6 items-center justify-center ${styles.icon} ${
                          round ? "rounded-full" : ""
                        }`}
                      >
                        <Armchair size={13} />
                      </span>

                      <span className="max-w-full truncate px-1 text-xs font-bold text-[var(--ink)]">
                        {table.table_number}
                      </span>

                      <span className="app-muted mt-0.5 flex items-center gap-1 text-[10px]">
                        <Users size={10} />
                        {table.capacity}
                      </span>
                    </div>

                    {layout.shape === "rectangle" && (
                      <span className="sr-only">
                        Rectangular table
                      </span>
                    )}

                    {active && editing && (
                      <>
                        <span className="pointer-events-none absolute -left-1 -top-1 flex h-5 w-5 items-center justify-center rounded-sm border border-[var(--border)] bg-[var(--surface)] text-[var(--accent)]">
                          <Move size={10} />
                        </span>

                        <span
                          data-resize-handle="true"
                          role="presentation"
                          onPointerDown={(e) =>
                            startInteraction(e, table, layout, "resize")
                          }
                          className="absolute -bottom-1 -right-1 flex h-5 w-5 cursor-nwse-resize items-center justify-center rounded-sm border border-[var(--accent)] bg-[var(--surface)] text-[var(--accent)] shadow-sm"
                          style={{ touchAction: "none" }}
                          title="Drag to resize"
                        >
                          <Maximize2 size={10} />
                        </span>
                      </>
                    )}
                  </div>
                );
              })}

              {sectionTables.length === 0 &&
                sectionObjects.length === 0 && (
                  <div className="absolute inset-0 flex items-center justify-center text-sm text-[var(--muted)]">
                    This section is empty.
                  </div>
                )}
            </div>
          </div>
        );
      })}

      {/* EMPTY STATE */}
      {floorTables.positioned.length === 0 &&
        floorObjects.length === 0 && (
          <div className="app-empty flex min-h-[220px] flex-col items-center justify-center border border-dashed border-[var(--border-strong)] bg-[var(--surface-raised)] px-5 text-center">
            <MapPin size={24} className="text-[var(--muted)]" />

            <p className="mt-3 text-sm font-semibold text-[var(--ink)]">
              Your floor plan is empty
            </p>

            <p className="app-muted mt-1 max-w-sm text-xs leading-5">
              Tables need saved positions and dimensions before they appear
              here. You can also add walls, doors and furniture.
            </p>
          </div>
        )}

      {/* UNPLACED TABLES */}
      {floorTables.unplaced.length > 0 && (
        <div className="app-panel mt-5 p-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h3 className="text-sm font-semibold text-[var(--ink)]">
                Unplaced tables
              </h3>

              <p className="app-muted mt-1 text-xs">
                These tables don&apos;t have saved floor positions yet.
              </p>
            </div>

            <span className="text-xs font-semibold text-[var(--muted)]">
              {floorTables.unplaced.length} unplaced
            </span>
          </div>

          <div className="mt-3 flex flex-wrap gap-2">
            {floorTables.unplaced.map((table) => {
              const active = selectedTable?.id === table.id;
              const styles = getStatusClasses(table.status);

              return (
                <button
                  key={table.id}
                  type="button"
                  onClick={() => onSelect(table)}
                  className={[
                    "inline-flex items-center gap-2 rounded-[var(--radius-sm)] border px-3 py-2 text-xs transition",
                    "border-[var(--border)] bg-[var(--surface)] hover:border-[var(--border-strong)]",
                    active
                      ? "border-[var(--accent)] bg-[var(--accent-soft)]"
                      : "",
                  ].join(" ")}
                >
                  <span className={`h-2 w-2 ${styles.dot}`} />

                  <span className="font-semibold text-[var(--ink-secondary)]">
                    {table.table_number}
                  </span>

                  <span className="text-[var(--muted)]">
                    {table.capacity} seats
                  </span>
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* FOOTER */}
      <div className="mt-4 flex flex-wrap items-center justify-between gap-2 text-[11px] text-[var(--muted)]">
        <span>
          {floorTables.positioned.length} positioned ·{" "}
          {floorTables.unplaced.length} unplaced ·{" "}
          {floorObjects.length} floor objects
        </span>

        <span className="flex items-center gap-1.5">
          <Shapes size={12} />

          {editing
            ? "Drag tables and objects to move · Corner handle to resize · W/H fields for exact size"
            : "Click a table to inspect it"}
        </span>
      </div>
    </section>
  );
}
