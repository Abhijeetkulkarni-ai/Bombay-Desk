"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { Armchair, LayoutGrid, List, Maximize2, Minimize2, RefreshCw } from "lucide-react";

import { useTables } from "@/hooks/tables/useTables";

import { TablesHeader } from "@/components/tables/TablesHeader";
import { TablesAlerts } from "@/components/tables/TablesAlerts";
import { TablesStats } from "@/components/tables/TablesStats";
import { TablesToolbar } from "@/components/tables/TablesToolbar";
import { TablesGrid } from "@/components/tables/TablesGrid";
import { TableEmptyState } from "@/components/tables/TableEmptyState";
import { TableFormModal } from "@/components/tables/TableFormModal";
import { TablesFloorPlan } from "@/components/tables/TablesFloorPlan";
import { TablesSkeleton } from "@/components/tables/TablesSkeleton";
import { useFloorPlanner } from "@/hooks/tables/useFloorPlanner";

type TablesView = "floor" | "list";

export default function TablesPage() {
  const t = useTables();
  const floorPlanner = useFloorPlanner({ branchId: t.branchId });
  const [view, setView] = useState<TablesView>("floor");

  /* ---------- full screen ---------- */
  const workspaceRef = useRef<HTMLDivElement>(null);
  const [expanded, setExpanded] = useState(false);

  const toggleFullscreen = useCallback(async () => {
    if (expanded) {
      setExpanded(false);
      if (document.fullscreenElement) await document.exitFullscreen().catch(() => {});
      return;
    }
    setExpanded(true); // CSS full screen works everywhere, including iOS Safari
    try {
      await workspaceRef.current?.requestFullscreen?.(); // upgrade to real full screen when available
    } catch {
      /* keep the CSS full screen */
    }
  }, [expanded]);

  useEffect(() => {
    // Leaving native full screen with Esc should also leave our expanded layout.
    const onChange = () => {
      if (!document.fullscreenElement) setExpanded(false);
    };
    document.addEventListener("fullscreenchange", onChange);
    return () => document.removeEventListener("fullscreenchange", onChange);
  }, []);

  useEffect(() => {
    if (!expanded) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setExpanded(false);
    window.addEventListener("keydown", onKey);
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      window.removeEventListener("keydown", onKey);
      document.body.style.overflow = prev;
    };
  }, [expanded]);

  /* ---------- states ---------- */

  if (t.loading) return <TablesSkeleton />;

  if (!t.branchId) {
    return (
      <main className="flex min-h-[70vh] w-full min-w-0 items-center justify-center bg-[#f6f8f5] px-6 text-[#17231d]">
        <div className="w-full max-w-md border border-[#dfe7e1] bg-white p-8 text-center">
          <div className="mx-auto flex h-16 w-16 items-center justify-center bg-[#eef5f0] text-[#547363]">
            <Armchair size={28} />
          </div>
          <h1 className="mt-5 text-xl font-semibold text-[#1d2c24]">No active branch found</h1>
          <p className="mx-auto mt-2 max-w-sm text-sm leading-6 text-[#7b8981]">
            Your restaurant does not have an active branch available for table management.
          </p>
          <button
            type="button"
            onClick={() => void t.loadTables(true)}
            className="mt-6 inline-flex h-11 items-center justify-center gap-2 bg-[#173f2d] px-5 text-sm font-semibold text-white hover:bg-[#123524]"
          >
            <RefreshCw size={16} />
            Try again
          </button>
        </div>
      </main>
    );
  }

  const hasTables = t.filteredTables.length > 0;

  const viewBtn = (active: boolean) =>
    `inline-flex h-9 items-center gap-2 px-3 text-xs font-semibold transition-colors ${
      active ? "bg-[#173f2d] text-white" : "text-[#728078] hover:bg-[#f2f6f3] hover:text-[#25382d]"
    }`;

  return (
    // w-full + min-w-0: the page fills whatever width the layout gives it, so it
    // grows and shrinks automatically when the sidebar collapses or expands.
    <main className="min-h-screen w-full min-w-0 bg-[#f6f8f5] text-[#17231d]">
      <div className="w-full min-w-0 px-4 py-5 sm:px-6 lg:px-8">
        <TablesHeader
          refreshing={t.refreshing}
          onRefresh={() => {
            t.setSearch("");
            t.setFilter("all");
            void t.loadTables(true);
          }}
          onCreate={t.openCreateModal}
        />

        <TablesAlerts
          error={t.error}
          success={t.success}
          onDismissError={() => t.setError(null)}
          onDismissSuccess={() => t.setSuccess(null)}
        />

        <TablesStats counts={t.counts} filter={t.filter} onFilter={t.setFilter} />

        <TablesToolbar filter={t.filter} onFilter={t.setFilter} search={t.search} onSearch={t.setSearch} />

        {/* Workspace: this whole block goes full screen */}
        <div
          ref={workspaceRef}
          className={
            expanded
              ? "fixed inset-0 z-50 overflow-y-auto bg-[#f6f8f5] px-4 py-4 sm:px-6"
              : "mt-7 w-full min-w-0"
          }
        >
          <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
            <div>
              <div className="flex items-center gap-2">
                <h2 className="text-xl font-semibold tracking-[-0.03em] text-[#1f3027]">Dining floor</h2>
                <span className="border border-[#dce6df] bg-white px-2 py-1 text-[10px] font-semibold uppercase tracking-[0.08em] text-[#557261]">
                  Live
                </span>
              </div>
              <p className="mt-1 text-sm text-[#89958f]">
                {t.filteredTables.length} of {t.tables.length} tables
                {" · "}
                {t.branch?.name ?? "Main Branch"}
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2 self-start lg:self-auto">
              <div className="flex items-center border border-[#dce4de] bg-white p-1">
                <button type="button" onClick={() => setView("floor")} aria-pressed={view === "floor"} className={viewBtn(view === "floor")}>
                  <LayoutGrid size={15} />
                  Floor plan
                </button>
                <button type="button" onClick={() => setView("list")} aria-pressed={view === "list"} className={viewBtn(view === "list")}>
                  <List size={15} />
                  Table list
                </button>
              </div>

              <button
                type="button"
                onClick={() => void toggleFullscreen()}
                aria-pressed={expanded}
                title={expanded ? "Exit full screen (Esc)" : "Full screen"}
                className="inline-flex h-11 items-center gap-2 border border-[#dce4de] bg-white px-3 text-xs font-semibold text-[#43564b] transition-colors hover:border-[#9aafa1] hover:bg-[#f2f7f3]"
              >
                {expanded ? <Minimize2 size={15} /> : <Maximize2 size={15} />}
                {expanded ? "Exit full screen" : "Full screen"}
              </button>
            </div>
          </div>

          <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-y border-[#e4eae5] py-3">
            <div className="flex items-center gap-2 text-xs text-[#7d8a83]">
              <span className="h-2 w-2 bg-[#2aa36b]" />
              Connected to branch data
              <span className="text-[#d3dbd6]">/</span>
              <span>{t.branch?.city ?? "Restaurant"}</span>
            </div>
            <span className="text-xs text-[#89958f]">
              {view === "floor" ? "Select a table to view its details" : "Manage individual tables and their status"}
            </span>
          </div>

          <section className="mt-5 w-full min-w-0">
            {!hasTables ? (
              <TableEmptyState hasTables={t.tables.length > 0} onCreate={t.openCreateModal} />
            ) : view === "floor" ? (
              <TablesFloorPlan
                tables={t.filteredTables}
                selectedTable={t.selectedTable}
                onSelect={t.setSelectedTable}
                onLayoutChange={t.handleLayoutChange}
                layoutSavingId={t.layoutSavingId}
                floorObjects={floorPlanner.objects}
                objectsLoading={floorPlanner.loading}
                objectsSaving={floorPlanner.saving}
                objectsError={floorPlanner.error}
                onAddFloorObject={floorPlanner.addObject}
                onEditFloorObject={floorPlanner.editObject}
                onRemoveFloorObject={floorPlanner.removeObject}
                // Canvas fills the screen height; positions are percentages, so it
                // reflows on its own when the sidebar collapses.
                canvasClassName={
                  expanded
                    ? "h-[calc(100dvh-380px)] min-h-[480px]"
                    : "h-[calc(100dvh-460px)] min-h-[480px]"
                }
              />
            ) : (
              <TablesGrid
                tables={t.filteredTables}
                actionLoading={t.actionLoading}
                selectedTable={t.selectedTable}
                showMenu={t.showMenu}
                onSelect={t.setSelectedTable}
                onMenu={t.setShowMenu}
                onEdit={t.openEditModal}
                onStatus={t.handleStatusChange}
                onDelete={t.handleDelete}
                onStartOrder={t.handleStartOrder}
              />
            )}
          </section>

          {hasTables && (
            <div className="mt-5 flex flex-col gap-2 border-t border-[#e4eae5] pt-4 text-xs text-[#8a968f] sm:flex-row sm:items-center sm:justify-between">
              <span>
                Showing <strong className="font-semibold text-[#53635a]">{t.filteredTables.length}</strong> of{" "}
                <strong className="font-semibold text-[#53635a]">{t.tables.length}</strong> tables
              </span>
              <span>
                Branch: <strong className="font-semibold text-[#53635a]">{t.branch?.name ?? "Main Branch"}</strong>
              </span>
            </div>
          )}
        </div>
      </div>

      <TableFormModal
        mode={t.modalMode}
        branchName={t.branch?.name ?? "this branch"}
        selectedTable={t.selectedTable}
        form={t.form}
        saving={t.saving}
        onForm={t.setForm}
        onClose={t.closeModal}
        onSubmit={() => void (t.modalMode === "create" ? t.handleCreate() : t.handleUpdate())}
      />

      {t.showMenu && (
        <button type="button" aria-label="Close menu" className="fixed inset-0 z-20 cursor-default" onClick={() => t.setShowMenu(null)} />
      )}
    </main>
  );
}