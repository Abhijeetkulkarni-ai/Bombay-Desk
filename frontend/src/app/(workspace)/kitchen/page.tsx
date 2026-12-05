"use client";

import {
  Check,
  CheckCircle2,
  Play,
  Printer,
  Utensils,
  Users,
  Clock3,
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

    counts,
    newCount,
    preparingCount,
    readyCount,
    urgentCount,

    averagePrepTime,
    onTimePercentage,
  } = useKitchen();

  return (
    <main className="min-h-[calc(100dvh-var(--global-header-height,64px))] overflow-x-hidden bg-[#eef2ef] text-[#17231d]">
      <div className="mx-auto min-h-full w-full max-w-[1900px] p-3 sm:p-4 lg:p-6">

        {/* Header */}
        <div className="mb-5">
          <div className="mb-2 flex items-center gap-2 text-xs font-medium text-[#7b8981]">
            <Link
              href="/dashboard"
              className="transition hover:text-[#176b45]"
            >
              Overview
            </Link>

            <span>/</span>

            <span className="text-[#26372e]">Kitchen</span>
          </div>

          <KitchenHeader
            title="Kitchen"
            description="Manage KOTs, kitchen orders, preparation, and service."
          />
        </div>

        {/* Stats */}
        <KitchenStats
          newCount={newCount}
          preparingCount={preparingCount}
          readyCount={readyCount}
          urgentCount={urgentCount}
        />

        {/* Controls */}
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

        {/* Order board */}
        <section className="mt-5">
          <div className="mb-3 flex items-center justify-between">
            <div>
              <h2 className="text-sm font-semibold text-[#34463b]">
                Kitchen orders
              </h2>

              <p className="mt-1 text-[10px] text-[#89958f]">
                Showing {filteredOrders.length} of {orders.length} orders
              </p>
            </div>

            <span className="text-[10px] font-medium text-[#849087]">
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

        {/* Performance */}
        <section className="mt-5">
          <KitchenPerformance
            averagePrepTime={averagePrepTime}
            onTimePercentage={onTimePercentage}
          />
        </section>
      </div>

      {/* Order details */}
      <KitchenOrderDetails
        order={selectedOrder}
        onClose={() => setSelectedOrder(null)}
      >
        {selectedOrder && (
          <div>
            <div className="flex items-center justify-between">
              <StatusBadge status={selectedOrder.status} />

              <PriorityBadge priority={selectedOrder.priority} />
            </div>

            {/* Customer information */}
            <div className="mt-5 border border-[#e5ebe7] bg-[#fafcfb] p-4">
              <div className="flex items-center gap-3">
                <div className="flex h-11 w-11 items-center justify-center bg-[#e8f1eb] text-[#28764e]">
                  <Utensils size={18} />
                </div>

                <div className="min-w-0">
                  <p className="text-sm font-semibold text-[#34443b]">
                    {selectedOrder.customer}
                  </p>

                  <p className="mt-1 text-[10px] text-[#8b9690]">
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

            {/* Items */}
            <div className="mt-6">
              <div className="flex items-center justify-between">
                <h3 className="text-sm font-semibold text-[#2d3d34]">
                  Order items
                </h3>

                <span className="text-[10px] text-[#8c9791]">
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
                    className="flex w-full items-center gap-3 border border-[#e7ece9] bg-white p-3 text-left transition hover:bg-[#fafcfb] disabled:cursor-default"
                  >
                    <span
                      className={`flex h-6 w-6 shrink-0 items-center justify-center border ${
                        item.done
                          ? "border-[#2c9762] bg-[#2c9762] text-white"
                          : "border-[#ccd7d0] bg-white text-transparent"
                      }`}
                    >
                      <Check size={13} />
                    </span>

                    <span className="min-w-0 flex-1">
                      <span
                        className={`block text-xs font-semibold ${
                          item.done
                            ? "text-[#8b9690] line-through"
                            : "text-[#3d4d44]"
                        }`}
                      >
                        {item.name}
                      </span>

                      {item.note && (
                        <span className="mt-1 block text-[10px] font-medium text-[#b16f17]">
                          Note: {item.note}
                        </span>
                      )}
                    </span>

                    <span className="bg-[#f1f4f2] px-2 py-1 text-[10px] font-bold text-[#68756e]">
                      ×{item.quantity}
                    </span>
                  </button>
                ))}
              </div>
            </div>

            {/* Actions */}
            <div className="mt-6 space-y-2">
              {kotSettings?.manual_print_kot !== false && (
                <button
                  type="button"
                  onClick={() => void handlePrintKOT(selectedOrder)}
                  className="flex h-11 w-full items-center justify-center gap-2 border border-[#dce4de] bg-white text-sm font-semibold text-[#31513f] transition hover:bg-[#f7faf8]"
                >
                  <Printer size={15} />
                  Print KOT
                </button>
              )}

              {selectedOrder.status === "new" && (
                <button
                  type="button"
                  onClick={() =>
                    updateStatus(selectedOrder.id, "preparing")
                  }
                  className="flex h-11 w-full items-center justify-center gap-2 bg-[#173f2d] text-sm font-semibold text-white transition hover:bg-[#123524]"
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
                    className="flex h-11 w-full items-center justify-center gap-2 bg-[#173f2d] text-sm font-semibold text-white transition hover:bg-[#123524] disabled:cursor-not-allowed disabled:opacity-45"
                  >
                    <CheckCircle2 size={15} />
                    Mark order ready
                  </button>

                  {selectedOrder.items.some((item) => !item.done) && (
                    <p className="text-center text-[10px] font-medium text-[#9a6d22]">
                      Complete all items before marking the order ready.
                    </p>
                  )}
                </>
              )}

              {selectedOrder.status === "ready" && (
                <button
                  type="button"
                  onClick={() =>
                    updateStatus(selectedOrder.id, "served")
                  }
                  className="flex h-11 w-full items-center justify-center gap-2 bg-[#173f2d] text-sm font-semibold text-white transition hover:bg-[#123524]"
                >
                  <Users size={15} />
                  Mark served
                </button>
              )}

              {selectedOrder.status === "served" && (
                <div className="flex h-11 items-center justify-center gap-2 bg-[#f0f5f2] text-sm font-semibold text-[#5d6c64]">
                  <CheckCircle2 size={15} />
                  Order completed
                </div>
              )}
            </div>

            <div className="mt-5 flex items-center gap-2 text-[10px] text-[#8b9690]">
              <Clock3 size={12} />
              Order created at {selectedOrder.createdAt}
            </div>
          </div>
        )}
      </KitchenOrderDetails>

      {/* Toast */}
      <KitchenToast
        toast={toast}
        onDismiss={dismissToast}
      />
    </main>
  );
}