
"use client";

import {
  AlertCircle,
  Check,
  CheckCircle2,
  Clock3,
  Loader2,
  Play,
  Printer,
  RefreshCw,
  Utensils,
  Users,
  Wifi,
  WifiOff,
  X,
} from "lucide-react";
import Link from "next/link";

import { useKitchen } from "@/hooks/kitchen/useKitchen";

import { KitchenHeader } from "@/components/kitchen/KitchenHeader";
import { KitchenStats } from "@/components/kitchen/KitchenStats";
import { KitchenControls } from "@/components/kitchen/KitchenControls";
import { KitchenBoard } from "@/components/kitchen/KitchenBoard";
import { KitchenPerformance } from "@/components/kitchen/KitchenPerformance";
import { KitchenOrderDetails } from "@/components/kitchen/KitchenOrderDetails";
import { KitchenToast } from "@/components/kitchen/KitchenToast";
import { StatusBadge } from "@/components/kitchen/StatusBadge";
import { PriorityBadge } from "@/components/kitchen/PriorityBadge";
import { MiniDetail } from "@/components/kitchen/MiniDetail";

export default function KitchenPage() {
  const {
    orders,
    filteredOrders,

    activeStatus,
    setActiveStatus,
    search,
    setSearch,

    selectedOrder,
    setSelectedOrder,

    soundEnabled,
    toggleSound,

    kotSettings,
    toast,
    dismissToast,

    updateStatus,
    toggleItem,
    handlePrintKOT,

    kotPreview,
    kotPrintState,
    kotPrintError,
    closeKOTPreview,

    printAgentStatus,
    printAgentName,
    printAgentPrinterName,
    printAgentPrinterCount,
    refreshPrintAgentStatus,

    counts,
    newCount,
    preparingCount,
    readyCount,
    urgentCount,

    averagePrepTime,
    onTimePercentage,
  } = useKitchen();

  const previewOrder = kotPreview
    ? orders.find(
        (order) => order.backendId === kotPreview.order_id,
      )
    : undefined;

  const isPrintBusy =
    kotPrintState === "loading" ||
    kotPrintState === "sending";

  const agentStatusLabel = {
    checking: "Checking Print Agent",
    connected: "Print Agent connected",
    no_printer: "No printer available",
    disconnected: "Print Agent disconnected",
  }[printAgentStatus];

  return (
    <main className="min-h-[calc(100dvh-var(--global-header-height,64px))] overflow-x-hidden bg-[var(--bg)] text-[var(--ink)]">
      <div className="mx-auto min-h-full w-full max-w-[1900px] p-3 sm:p-4 lg:p-6">

        {/* HEADER */}
        <div className="mb-5">
          <div className="mb-3 flex items-center gap-2 text-xs font-medium text-[var(--muted)]">
            <Link
              href="/dashboard"
              className="transition-colors hover:text-[var(--accent)]"
            >
              Overview
            </Link>

            <span className="text-[var(--subtle)]">/</span>

            <span className="text-[var(--ink)]">Kitchen</span>
          </div>

          <KitchenHeader
            title="Kitchen"
            description="Manage KOTs, kitchen orders, preparation, and service."
          />

          {/* PRINT AGENT STATUS */}
          <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border border-[var(--border)] bg-[var(--surface)] px-3 py-3">
            <div className="flex min-w-0 items-center gap-3">
              <div
                className={`flex h-9 w-9 shrink-0 items-center justify-center ${
                  printAgentStatus === "connected"
                    ? "bg-[var(--status-success-bg)] text-[var(--ok)]"
                    : printAgentStatus === "checking"
                      ? "bg-[var(--surface-raised)] text-[var(--muted)]"
                      : "bg-[var(--status-warning-bg)] text-[var(--warn)]"
                }`}
              >
                {printAgentStatus === "checking" ? (
                  <Loader2 size={17} className="animate-spin" />
                ) : printAgentStatus === "connected" ? (
                  <Wifi size={17} />
                ) : (
                  <WifiOff size={17} />
                )}
              </div>

              <div className="min-w-0">
                <p className="text-xs font-semibold text-[var(--ink)]">
                  {agentStatusLabel}
                </p>

                <p className="mt-1 truncate text-[10px] text-[var(--muted)]">
                  {printAgentStatus === "connected"
                    ? `${printAgentName ?? "Print Agent"} · ${printAgentPrinterName ?? "Printer"} · ${printAgentPrinterCount} usable printer${printAgentPrinterCount === 1 ? "" : "s"}`
                    : printAgentStatus === "no_printer"
                      ? `${printAgentName ?? "Print Agent"} is online, but no usable printer was found.`
                      : printAgentStatus === "checking"
                        ? "Searching for your connected printing agent..."
                        : "KOT preview will be available when you print."}
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={() => void refreshPrintAgentStatus()}
              disabled={printAgentStatus === "checking"}
              className="inline-flex h-8 shrink-0 items-center gap-2 border border-[var(--border-strong)] px-3 text-[11px] font-semibold text-[var(--ink-secondary)] transition-colors hover:bg-[var(--surface-hover)] disabled:cursor-wait disabled:opacity-50"
            >
              <RefreshCw
                size={12}
                className={
                  printAgentStatus === "checking"
                    ? "animate-spin"
                    : ""
                }
              />
              Refresh
            </button>
          </div>
        </div>

        {/* KITCHEN STATISTICS */}
        <KitchenStats
          newCount={newCount}
          preparingCount={preparingCount}
          readyCount={readyCount}
          urgentCount={urgentCount}
        />

        {/* CONTROLS */}
        <div className="mt-5">
          <KitchenControls
            activeStatus={activeStatus}
            onStatusChange={setActiveStatus}
            counts={counts}
            search={search}
            onSearchChange={setSearch}
            soundEnabled={soundEnabled}
            onToggleSound={toggleSound}
          />
        </div>

        {/* ORDER BOARD */}
        <section className="mt-6">
          <div className="mb-3 flex flex-wrap items-end justify-between gap-3">
            <div>
              <h2 className="text-sm font-semibold text-[var(--ink)]">
                Kitchen orders
              </h2>

              <p className="mt-1 text-[11px] text-[var(--muted)]">
                Showing {filteredOrders.length} of {orders.length} orders
              </p>
            </div>

            <span className="inline-flex items-center gap-2 text-[10px] font-medium text-[var(--muted)]">
              <span className="h-1.5 w-1.5 rounded-full bg-[var(--ok)]" />
              Live kitchen board
            </span>
          </div>

          <KitchenBoard
            orders={filteredOrders}
            onSelect={setSelectedOrder}
            onStatusChange={updateStatus}
            onToggleItem={toggleItem}
            onPrintKOT={handlePrintKOT}
            showPrintKOT={kotSettings?.manual_print_kot !== false}
          />
        </section>

        {/* PERFORMANCE */}
        <section className="mt-6">
          <KitchenPerformance
            averagePrepTime={averagePrepTime}
            onTimePercentage={onTimePercentage}
          />
        </section>
      </div>

      {/* ORDER DETAILS */}
      <KitchenOrderDetails
        order={selectedOrder}
        onClose={() => setSelectedOrder(null)}
      >
        {selectedOrder && (
          <div>
            {/* STATUS */}
            <div className="flex items-center justify-between gap-3">
              <StatusBadge status={selectedOrder.status} />
              <PriorityBadge priority={selectedOrder.priority} />
            </div>

            {/* ORDER INFORMATION */}
            <div className="mt-5 border border-[var(--border)] bg-[var(--surface-raised)] p-4">
              <div className="flex items-center gap-3">
                <div className="flex h-11 w-11 shrink-0 items-center justify-center bg-[var(--surface-hover)] text-[var(--accent)]">
                  <Utensils size={18} />
                </div>

                <div className="min-w-0">
                  <p className="truncate text-sm font-semibold text-[var(--ink)]">
                    {selectedOrder.customer}
                  </p>

                  <p className="mt-1 text-[11px] text-[var(--muted)]">
                    {selectedOrder.type}
                    {selectedOrder.table !== "—"
                      ? ` · Table ${selectedOrder.table}`
                      : ""}
                  </p>
                </div>
              </div>

              <div className="mt-4 grid grid-cols-3 gap-2">
                <MiniDetail
                  label="Guests"
                  value={selectedOrder.guests?.toString() ?? "—"}
                />

                <MiniDetail
                  label="Elapsed"
                  value={`${selectedOrder.elapsed}m`}
                />

                <MiniDetail
                  label="Server"
                  value={selectedOrder.server ?? "—"}
                />
              </div>
            </div>

            {/* ORDER ITEMS */}
            <div className="mt-6">
              <div className="flex items-center justify-between gap-3">
                <h3 className="text-sm font-semibold text-[var(--ink)]">
                  Order items
                </h3>

                <span className="text-[11px] tabular-nums text-[var(--muted)]">
                  {selectedOrder.items.filter((item) => item.done).length}
                  /{selectedOrder.items.length} complete
                </span>
              </div>

              <div className="mt-3 space-y-2">
                {selectedOrder.items.map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() =>
                      toggleItem(selectedOrder.id, item.id)
                    }
                    disabled={
                      selectedOrder.status === "ready" ||
                      selectedOrder.status === "served"
                    }
                    className="flex w-full items-center gap-3 border border-[var(--border)] bg-[var(--surface)] p-3 text-left transition-colors hover:bg-[var(--surface-hover)] disabled:cursor-default"
                  >
                    <span
                      className={`flex h-6 w-6 shrink-0 items-center justify-center border ${
                        item.done
                          ? "border-[var(--ok)] bg-[var(--ok)] text-white"
                          : "border-[var(--border-strong)] bg-[var(--surface)] text-transparent"
                      }`}
                    >
                      <Check size={13} />
                    </span>

                    <span className="min-w-0 flex-1">
                      <span
                        className={`block text-xs font-semibold ${
                          item.done
                            ? "text-[var(--muted)] line-through"
                            : "text-[var(--ink)]"
                        }`}
                      >
                        {item.name}
                      </span>

                      {item.note && (
                        <span className="mt-1 block text-[11px] font-medium text-[var(--warn)]">
                          Note: {item.note}
                        </span>
                      )}
                    </span>

                    <span className="shrink-0 bg-[var(--surface-raised)] px-2 py-1 text-[11px] font-bold tabular-nums text-[var(--ink-secondary)]">
                      ×{item.quantity}
                    </span>
                  </button>
                ))}
              </div>
            </div>

            {/* ORDER ACTIONS */}
            <div className="mt-6 space-y-2">
              {kotSettings?.manual_print_kot !== false && (
                <button
                  type="button"
                  onClick={() => void handlePrintKOT(selectedOrder)}
                  disabled={isPrintBusy}
                  className="flex h-11 w-full items-center justify-center gap-2 border border-[var(--border-strong)] bg-[var(--surface)] text-sm font-semibold text-[var(--ink)] transition-colors hover:bg-[var(--surface-hover)] disabled:cursor-wait disabled:opacity-50"
                >
                  {isPrintBusy ? (
                    <Loader2 size={15} className="animate-spin" />
                  ) : (
                    <Printer size={15} />
                  )}

                  {kotPrintState === "loading"
                    ? "Preparing KOT..."
                    : kotPrintState === "sending"
                      ? "Sending to Print Agent..."
                      : "Print KOT"}
                </button>
              )}

              {selectedOrder.status === "new" && (
                <button
                  type="button"
                  onClick={() =>
                    updateStatus(selectedOrder.id, "preparing")
                  }
                  className="flex h-11 w-full items-center justify-center gap-2 bg-[var(--accent)] text-sm font-semibold text-[var(--accent-foreground)] transition-colors hover:bg-[var(--accent-hover)]"
                >
                  <Play size={15} />
                  Start preparing
                </button>
              )}

              {selectedOrder.status === "preparing" && (
                <>
                  <button
                    type="button"
                    onClick={() =>
                      updateStatus(selectedOrder.id, "ready")
                    }
                    disabled={
                      selectedOrder.items.length === 0 ||
                      selectedOrder.items.some((item) => !item.done)
                    }
                    className="flex h-11 w-full items-center justify-center gap-2 bg-[var(--accent)] text-sm font-semibold text-[var(--accent-foreground)] transition-colors hover:bg-[var(--accent-hover)] disabled:cursor-not-allowed disabled:opacity-45"
                  >
                    <CheckCircle2 size={15} />
                    Mark order ready
                  </button>

                  {selectedOrder.items.some((item) => !item.done) && (
                    <p className="text-center text-[11px] font-medium text-[var(--warn)]">
                      Complete all items before marking the order ready.
                    </p>
                  )}
                </>
              )}

              {selectedOrder.status === "ready" && (
                <div className="flex h-11 items-center justify-center gap-2 border border-[var(--border)] bg-[var(--surface-raised)] text-sm font-semibold text-[var(--ok)]">
                  <CheckCircle2 size={15} />
                  Ready for waiter service
                </div>
              )}

              {selectedOrder.status === "served" && (
                <div className="flex h-11 items-center justify-center gap-2 border border-[var(--border)] bg-[var(--surface-raised)] text-sm font-semibold text-[var(--ok)]">
                  <CheckCircle2 size={15} />
                  Order completed
                </div>
              )}
            </div>

            {/* CREATED TIME */}
            <div className="mt-5 flex items-center gap-2 text-[11px] text-[var(--muted)]">
              <Clock3 size={13} />
              Order created at {selectedOrder.createdAt}
            </div>
          </div>
        )}
      </KitchenOrderDetails>

      {/* KOT PREVIEW DRAWER */}
      {kotPreview && (
        <div className="fixed inset-0 z-[100] flex justify-end">
          <button
            type="button"
            aria-label="Close KOT preview"
            onClick={closeKOTPreview}
            className="absolute inset-0 bg-black/60 backdrop-blur-[2px]"
          />

          <aside className="relative flex h-full w-full max-w-[520px] flex-col border-l border-[var(--border)] bg-[var(--bg)]">
            {/* DRAWER HEADER */}
            <div className="flex shrink-0 items-center justify-between border-b border-[var(--border)] px-5 py-4">
              <div>
                <div className="flex items-center gap-2">
                  <Printer size={16} className="text-[var(--accent)]" />

                  <h2 className="text-sm font-bold text-[var(--ink)]">
                    KOT Print Preview
                  </h2>
                </div>

                <p className="mt-1 text-[11px] text-[var(--muted)]">
                  Kitchen order ticket
                </p>
              </div>

              <button
                type="button"
                onClick={closeKOTPreview}
                aria-label="Close preview"
                className="flex h-9 w-9 items-center justify-center border border-[var(--border)] text-[var(--muted)] transition-colors hover:bg-[var(--surface-hover)] hover:text-[var(--ink)]"
              >
                <X size={17} />
              </button>
            </div>

            {/* CONNECTION WARNING */}
            <div className="shrink-0 border-b border-[var(--border)] px-5 py-3">
              <div className="flex items-start gap-3">
                <div className="mt-0.5 text-[var(--warn)]">
                  <AlertCircle size={17} />
                </div>

                <div className="min-w-0 flex-1">
                  <p className="text-xs font-semibold text-[var(--ink)]">
                    {kotPrintError ?? "Print Agent unavailable"}
                  </p>

                  <p className="mt-1 text-[11px] leading-relaxed text-[var(--muted)]">
                    Connect your Print Agent and make sure a usable printer is available to print this KOT automatically.
                  </p>
                </div>

                <button
                  type="button"
                  onClick={() => void refreshPrintAgentStatus()}
                  className="flex h-8 shrink-0 items-center gap-1.5 border border-[var(--border-strong)] px-2 text-[10px] font-semibold text-[var(--ink-secondary)] hover:bg-[var(--surface-hover)]"
                >
                  <RefreshCw size={11} />
                  Check
                </button>
              </div>
            </div>

            {/* RECEIPT CONTENT */}
            <div className="flex-1 overflow-y-auto p-5">
              <div className="mx-auto max-w-[390px] border border-[var(--border)] bg-[var(--surface)] p-5 sm:p-7">
                {/* RECEIPT BRAND */}
                <div className="border-b border-dashed border-[var(--border-strong)] pb-5 text-center">
                  <h3 className="text-lg font-black tracking-wide text-[var(--ink)]">
                    {kotPreview.restaurant_name ?? "BOMBAY DESK"}
                  </h3>

                  <p className="mt-1 text-[10px] font-bold tracking-[0.2em] text-[var(--muted)]">
                    KITCHEN ORDER TICKET
                  </p>

                  <div className="mt-4 inline-flex border border-[var(--border-strong)] px-4 py-2">
                    <span className="text-xl font-black tabular-nums text-[var(--ink)]">
                      #{kotPreview.order_number}
                    </span>
                  </div>
                </div>

                {/* ORDER META */}
                <div className="grid grid-cols-2 gap-3 border-b border-dashed border-[var(--border-strong)] py-4">
                  <div>
                    <p className="text-[9px] font-semibold uppercase tracking-wider text-[var(--muted)]">
                      Order type
                    </p>
                    <p className="mt-1 text-xs font-bold text-[var(--ink)]">
                      {String(kotPreview.order_type ?? "Dine-in").replaceAll("_", " ")}
                    </p>
                  </div>

                  <div>
                    <p className="text-[9px] font-semibold uppercase tracking-wider text-[var(--muted)]">
                      Table
                    </p>
                    <p className="mt-1 text-xs font-bold text-[var(--ink)]">
                      {kotPreview.table_id ?? "—"}
                    </p>
                  </div>

                  <div className="col-span-2">
                    <p className="text-[9px] font-semibold uppercase tracking-wider text-[var(--muted)]">
                      Created
                    </p>
                    <p className="mt-1 text-xs font-semibold text-[var(--ink-secondary)]">
                      {kotPreview.created_at
                        ? new Date(kotPreview.created_at).toLocaleString()
                        : "—"}
                    </p>
                  </div>
                </div>

                {/* ITEMS */}
                <div className="py-4">
                  <div className="mb-3 flex items-center justify-between border-b border-[var(--border-strong)] pb-2">
                    <span className="text-[10px] font-black uppercase tracking-wider text-[var(--muted)]">
                      Item
                    </span>

                    <span className="text-[10px] font-black uppercase tracking-wider text-[var(--muted)]">
                      Qty
                    </span>
                  </div>

                  <div className="space-y-4">
                    {kotPreview.items.map((item, index) => (
                      <div
                        key={`${item.name}-${index}`}
                        className="flex items-start justify-between gap-4"
                      >
                        <div className="min-w-0 flex-1">
                          <p className="text-sm font-bold text-[var(--ink)]">
                            {item.name}
                          </p>

                          {item.note && (
                            <p className="mt-1 text-[11px] font-medium text-[var(--warn)]">
                              Note: {item.note}
                            </p>
                          )}
                        </div>

                        <span className="shrink-0 text-sm font-black tabular-nums text-[var(--ink)]">
                          ×{item.quantity}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>

                {/* ORDER NOTES */}
                {kotPreview.notes && (
                  <div className="border-t border-dashed border-[var(--border-strong)] pt-4">
                    <p className="text-[9px] font-black uppercase tracking-wider text-[var(--muted)]">
                      Order notes
                    </p>

                    <p className="mt-2 text-xs font-medium leading-relaxed text-[var(--ink-secondary)]">
                      {kotPreview.notes}
                    </p>
                  </div>
                )}

                {/* RECEIPT FOOTER */}
                <div className="mt-6 border-t border-dashed border-[var(--border-strong)] pt-4 text-center">
                  <p className="text-[10px] font-bold tracking-widest text-[var(--muted)]">
                    END OF KITCHEN TICKET
                  </p>
                </div>
              </div>
            </div>

            {/* DRAWER FOOTER */}
            <div className="shrink-0 border-t border-[var(--border)] bg-[var(--surface)] p-4">
              <div className="mb-3 flex items-center justify-between gap-3">
                <span className="text-[11px] text-[var(--muted)]">
                  {kotPreview.items.length} item lines
                </span>

                <span className="text-[10px] font-semibold text-[var(--warn)]">
                  Preview only · Not printed
                </span>
              </div>

              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={closeKOTPreview}
                  className="h-11 flex-1 border border-[var(--border-strong)] text-xs font-semibold text-[var(--ink-secondary)] transition-colors hover:bg-[var(--surface-hover)]"
                >
                  Close
                </button>

                <button
                  type="button"
                  disabled={!previewOrder || isPrintBusy}
                  onClick={() => {
                    if (previewOrder) {
                      void handlePrintKOT(previewOrder);
                    }
                  }}
                  className="flex h-11 flex-[1.5] items-center justify-center gap-2 bg-[var(--accent)] text-xs font-bold text-[var(--accent-foreground)] transition-colors hover:bg-[var(--accent-hover)] disabled:cursor-not-allowed disabled:opacity-50"
                >
                  {isPrintBusy ? (
                    <Loader2 size={14} className="animate-spin" />
                  ) : (
                    <Printer size={14} />
                  )}

                  {isPrintBusy ? "Checking..." : "Retry printing"}
                </button>
              </div>
            </div>
          </aside>
        </div>
      )}

      {/* TOAST */}
      <KitchenToast
        toast={toast}
        onDismiss={dismissToast}
      />
    </main>
  );
}
