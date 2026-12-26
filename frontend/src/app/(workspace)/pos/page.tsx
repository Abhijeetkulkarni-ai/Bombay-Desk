
"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { Loader2, ShoppingCart } from "lucide-react";
import { Toaster, toast } from "sonner";

import { createPOSOrder } from "@/lib/api/pos";
import {
  getOrderBill,
  getSessionBill,
  payOrder,
  paySession,
  printBill,
} from "@/lib/pos/api";

import type {
  ActiveOrder,
  OrderBill,
  OrderType,
  PanelView,
  PaymentMethod,
  POSTable,
  SessionBill,
} from "@/lib/pos/types";

import {
  dueOf,
  enrichOrderPayment,
  money,
  orderLines,
  toBillLines,
} from "@/lib/pos/utils";

import { useActiveBranch } from "@/hooks/pos/useActiveBranch";
import { useCart } from "@/hooks/pos/useCart";
import { usePOSData } from "@/hooks/pos/usePOSData";
import { usePOSOrders } from "@/hooks/pos/usePOSOrders";
import { useTableSession } from "@/hooks/pos/useTableSession";

import { BillView } from "@/components/pos/BillView";
import { ErrorBanner } from "@/components/pos/ErrorBanner";
import { LiveOrdersSheet } from "@/components/pos/LiveOrdersSheet";
import { MenuPanel } from "@/components/pos/MenuPanel";
import { OrderContextBar } from "@/components/pos/OrderContextBar";
import { OrderPanel } from "@/components/pos/OrderPanel";
import { PosHeader } from "@/components/pos/PosHeader";
import { Sheet } from "@/components/pos/Sheet";

export default function POSPage() {
  const { branchId, initialized } = useActiveBranch();

  const [error, setError] = useState<string | null>(null);

  const onError = useCallback((message: string) => {
    setError(message);
  }, []);

  const pos = usePOSData(branchId, onError);
  const live = usePOSOrders(branchId, initialized && !!branchId, onError);
  const cart = useCart();
  const table = useTableSession(branchId, onError);

  const [orderType, setOrderType] = useState<OrderType>("dine_in");
  const [selectedTable, setSelectedTable] = useState<POSTable | null>(null);
  const [creating, setCreating] = useState(false);

  const [panelOpen, setPanelOpen] = useState(false);
  const [view, setView] = useState<PanelView>("order");

  const [bill, setBill] = useState<SessionBill | null>(null);
  const [liveOpen, setLiveOpen] = useState(false);

  const [selectedOrder, setSelectedOrder] = useState<ActiveOrder | null>(null);
  const [orderBill, setOrderBill] = useState<OrderBill | null>(null);
  const [loadingBill, setLoadingBill] = useState(false);

  const [method, setMethod] = useState<PaymentMethod>("cash");
  const [reference, setReference] = useState("");
  const [paying, setPaying] = useState(false);

  const currency = pos.data?.restaurant?.currency ?? "INR";
  const tables = pos.data?.tables ?? [];

  /* Reload everything when the branch changes. */
  useEffect(() => {
    if (!initialized || !branchId) return;

    setSelectedTable(null);
    table.clear();
    setBill(null);
    setView("order");
    setPanelOpen(false);
    cart.reset();
    setError(null);

    void pos.reload();
    void live.reload();

    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [initialized, branchId]);

  const quantities = useMemo(
    () =>
      Object.fromEntries(
        cart.items.map((item) => [item.id, item.quantity]),
      ),
    [cart.items],
  );

  const orderLabel =
    orderType === "takeaway"
      ? "Takeaway"
      : orderType === "delivery"
        ? "Delivery"
        : selectedTable
          ? `Table ${selectedTable.table_number}`
          : "Dine-in";

  /* ---- Actions ---- */

  function selectTable(tableItem: POSTable) {
    if (!branchId || tableItem.branch_id !== branchId) {
      setError("This table doesn't belong to the active branch.");
      return;
    }

    setError(null);
    setSelectedTable(tableItem);

    if (tableItem.status === "occupied") {
      void table.load(tableItem.id);
    } else {
      table.clear();
    }
  }

  function changeOrderType(type: OrderType) {
    setOrderType(type);

    if (type !== "dine_in") {
      setSelectedTable(null);
      table.clear();
    }
  }

  function resetPaymentForm() {
    setReference("");
    setMethod("cash");
  }

  async function confirmOrder() {
    if (!branchId) {
      return setError("No active branch is selected.");
    }

    if (!cart.items.length) {
      return setError("Add at least one menu item.");
    }

    if (orderType === "dine_in" && !selectedTable) {
      return setError("Select a table for dine-in.");
    }

    try {
      setCreating(true);
      setError(null);

      const result = await createPOSOrder({
        order_type: orderType,
        branch_id: branchId,
        table_id:
          orderType === "dine_in"
            ? selectedTable?.id ?? null
            : null,
        notes: cart.notes.trim() || null,
        discount: Math.max(0, Number(cart.discount) || 0),
        items: cart.items.map((item) => ({
          menu_item_id: item.id,
          quantity: item.quantity,
          unit_price: item.price,
          tax_rate: item.tax,
          notes: item.notes ?? null,
        })),
      });

      if (!result.order) {
        throw new Error("The order was created without order data.");
      }

      live.upsert(result.order as ActiveOrder);

      toast.success(`#${result.order.order_number} confirmed`);

      cart.reset();
      setPanelOpen(false);

      if (orderType === "dine_in" && selectedTable) {
        setSelectedTable({
          ...selectedTable,
          status: "occupied",
        });

        await table.load(selectedTable.id);
      }
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Unable to create order.",
      );
    } finally {
      setCreating(false);
    }
  }

  /** Table bill: show current data, then refresh from server. */
  async function openTableBill() {
    if (!table.session) {
      return setError("No active table session.");
    }

    if (!branchId || table.session.branch_id !== branchId) {
      return setError("This session belongs to another branch.");
    }

    setError(null);

    const items = table.orders.flatMap(toBillLines);

    const sum = (key: "subtotal" | "discount" | "tax") =>
      table.orders.reduce(
        (total, order) =>
          total +
          Number(
            key === "subtotal"
              ? order.subtotal ?? order.total ?? 0
              : order[key] ?? 0,
          ),
        0,
      );

    setBill({
      session: table.session,
      orders: table.orders,
      items,
      subtotal: sum("subtotal"),
      discount: sum("discount"),
      tax: sum("tax"),
      delivery_charge: 0,
      total: table.total,
    });

    setView("bill");
    setPanelOpen(true);

    try {
      const result = await getSessionBill(table.session.id, branchId);

      if (result.bill) {
        setBill(result.bill);
      }
    } catch (err) {
      setError(
        `Couldn't refresh the bill, showing the current total. ${err instanceof Error ? err.message : ""
        }`,
      );
    }
  }

  /** Open a bill from live orders. */
  async function openOrderBill(order: ActiveOrder) {
    if (!branchId) {
      return setError("No active branch is selected.");
    }

    setLiveOpen(false);
    setPanelOpen(false);
    setLoadingBill(true);
    setError(null);

    try {
      if (order.session_id) {
        const result = await getSessionBill(order.session_id, branchId);

        const selected = tables.find(
          (item) => item.id === result.bill.session.table_id,
        );

        table.setSession(result.bill.session);
        table.setOrders(result.bill.orders ?? []);

        setBill(result.bill);

        if (selected) {
          setSelectedTable(selected);
          setOrderType("dine_in");
        }

        setView("bill");
        setPanelOpen(true);
        return;
      }

      const result = await getOrderBill(order.id, branchId);

      const currentOrder = result.bill.orders?.[0]
        ? enrichOrderPayment(result.bill.orders[0])
        : enrichOrderPayment(order);

      setSelectedOrder(currentOrder);

      setOrderBill({
        ...result.bill,
        payment_status:
          result.bill.payment_status ?? currentOrder.payment_status,
        paid_amount:
          result.bill.paid_amount ?? currentOrder.paid_amount,
        remaining_amount:
          result.bill.remaining_amount ?? currentOrder.remaining_amount,
      });
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Unable to load order bill.",
      );
    } finally {
      setLoadingBill(false);
    }
  }

  function closeOrderBill() {
    setOrderBill(null);
    setSelectedOrder(null);
  }

  async function paySessionBill() {
    if (!table.session || !bill || !branchId) {
      return setError("No active table session to pay.");
    }

    const canPay = bill.orders.every((order) =>
      ["served", "completed"].includes(order.status),
    );

    if (!canPay) {
      return setError("Payment is available only after all orders are served.");
    }

    const amount = Math.max(0, Number(bill.total ?? 0));

    if (amount <= 0) {
      return setError("Nothing is due for this table.");
    }

    try {
      setPaying(true);

      await paySession(table.session.id, branchId, {
        method,
        amount,
        reference: reference.trim() || null,
      });

      toast.success(
        `Payment collected for table ${selectedTable?.table_number ?? ""
          }`.trim(),
      );

      setPanelOpen(false);
      setView("order");
      setBill(null);

      table.clear();
      setSelectedTable(null);
      resetPaymentForm();

      await Promise.all([
        pos.reload(true),
        live.reload(true),
      ]);
    } catch (err) {
      toast.error(
        err instanceof Error
          ? err.message
          : "Unable to complete payment.",
      );
    } finally {
      setPaying(false);
    }
  }

  async function payOrderBill() {
    if (!selectedOrder || !orderBill || !branchId) return;

    const due = Math.max(
      0,
      Number(orderBill.remaining_amount ?? dueOf(selectedOrder)),
    );

    if (due <= 0) {
      closeOrderBill();
      return void live.reload(true);
    }

    try {
      setPaying(true);

      const result = await payOrder(selectedOrder.id, branchId, {
        method,
        amount: due,
        reference: reference.trim() || null,
      });

      live.remove(selectedOrder.id);

      toast.success(
        result.change > 0
          ? `#${selectedOrder.order_number} paid. Change ${money(
            result.change,
            currency,
          )}`
          : `#${selectedOrder.order_number} paid`,
      );

      closeOrderBill();
      resetPaymentForm();

      void pos.reload(true);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Unable to complete payment.",
      );
    } finally {
      setPaying(false);
    }
  }


  async function print(target: SessionBill) {
    if (!branchId) return;

    try {
      const result = await printBill({
        branchId,

        // Restaurant and active branch
        restaurantName: pos.data?.restaurant?.name ?? "RESTOPOS",
        branchName: pos.data?.branch?.name ?? null,

        // Active branch address
        address: pos.data?.branch?.address ?? null,
        city: pos.data?.branch?.city ?? null,
        state: pos.data?.branch?.state ?? null,
        pincode:
          pos.data?.branch?.pincode == null
            ? null
            : String(pos.data.branch.pincode),
        phone: pos.data?.branch?.phone ?? null,

        orderType: "dine_in",
        tableNumber: selectedTable?.table_number ?? null,
        sessionId: target.session?.id ?? null,

        orderNumbers: target.orders.map(
          (order) => order.order_number,
        ),

        createdAt: new Date().toISOString(),

        items: target.items.map((item) => ({
          name: item.item_name,
          quantity: Number(item.quantity ?? 0),
          unitPrice: Number(item.unit_price ?? 0),
          total: Number(
            item.total ??
            Number(item.unit_price ?? 0) *
            Number(item.quantity ?? 0),
          ),
          orderNumber: item.order_number ?? null,
          note: item.notes ?? null,
        })),

        subtotal: Number(target.subtotal ?? 0),
        tax: Number(target.tax ?? 0),
        discount: Number(target.discount ?? 0),
        deliveryCharge: Number(target.delivery_charge ?? 0),
        total: Number(target.total ?? 0),

        copies: 1,
      });

      toast.success(result.message ?? "Bill sent to the printer");
    } catch (err) {
      toast.error(
        err instanceof Error
          ? err.message
          : "Unable to print bill.",
      );
    }
  }


  function printOrderBill() {
    if (!selectedOrder || !orderBill || !branchId) return;

    void print({
      ...orderBill,
      session: {
        id: selectedOrder.session_id ?? "",
        restaurant_id: pos.data?.restaurant?.id ?? "",
        branch_id: branchId,
        table_id: selectedOrder.table_id ?? "",
        status: "open",
      },
      orders: orderBill.orders ?? [selectedOrder],
      items: toBillLines(orderBill.orders?.[0] ?? selectedOrder),
    });
  }

  /* ---- Render ---- */

  if (!initialized || pos.loading) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-zinc-100">
        <Loader2 className="animate-spin text-amber-400" />
      </main>
    );
  }

  const tableDue =
    table.session && table.orders.length > 0 && !cart.items.length
      ? table.total
      : null;

  const orderPanel = (
    <OrderPanel
      view={view}
      title={orderLabel}
      hasItems={cart.items.length > 0}
      onClear={() => cart.reset()}
      onBackToOrder={() => {
        setView("order");
        setBill(null);
      }}
      cart={{
        items: cart.items,
        notes: cart.notes,
        onNotes: cart.setNotes,
        discount: cart.discount,
        onDiscount: cart.setDiscount,
        onChange: cart.change,
        subtotal: cart.subtotal,
        tax: cart.tax,
        total: cart.total,
        currency,
        orderType,
        canSubmit:
          cart.items.length > 0 &&
          (orderType !== "dine_in" || !!selectedTable),
        creating,
        onSubmit: () => void confirmOrder(),
        tableDue,
        tableDueLoading: table.loading,
        onOpenBill: () => void openTableBill(),
      }}
      bill={
        bill && {
          lines: bill.items,
          totals: bill,
          currency,
          canPay: bill.orders.every((order) =>
            ["served", "completed"].includes(order.status),
          ),
          payDisabledReason: "Payment will be available once all orders are served.",
          method,
          onMethod: setMethod,
          reference,
          onReference: setReference,
          payAmount: Number(bill.total ?? 0),
          paying,
          onPay: () => void paySessionBill(),
          onPrint: () => void print(bill),
        }
      }
    />
  );

  const orderDue =
    selectedOrder && orderBill
      ? Math.max(
        0,
        Number(
          orderBill.remaining_amount ?? dueOf(selectedOrder),
        ),
      )
      : 0;

  return (
    <>
      <Toaster
        position="top-right"
        richColors
        closeButton
        duration={3200}
        visibleToasts={3}
      />

      <main className="flex min-h-screen flex-col overflow-hidden bg-[#fbfaf6] text-[#30372e] lg:h-screen lg:min-h-0">
        <PosHeader
          restaurantName={pos.data?.restaurant?.name}
          branchName={pos.data?.branch?.name}
          socketStatus={live.socketStatus}
          liveCount={live.orders.length}
          onOpenLive={() => setLiveOpen(true)}
        />

        <div className="flex min-h-0 flex-1">
          <div className="flex min-h-0 min-w-0 flex-1 flex-col">
            {error && (
              <div className="px-4 pt-3">
                <ErrorBanner
                  message={error}
                  onDismiss={() => setError(null)}
                />
              </div>
            )}

            <OrderContextBar
              orderType={orderType}
              onOrderType={changeOrderType}
              tables={tables}
              selectedTable={selectedTable}
              onSelectTable={selectTable}
            />

            {/* Full-width menu */}
            <div className="flex min-h-0 min-w-0 w-full flex-1">
              <MenuPanel
                categories={pos.data?.menu.categories ?? []}
                items={pos.data?.menu.items ?? []}
                quantities={quantities}
                currency={currency}
                onAdd={(item) => {
                  setError(null);
                  cart.add(item);
                }}
              />
            </div>
          </div>
        </div>
      </main>

      {/* Floating Cart Button — visible only when cart has items */}
      {cart.count > 0 && (
        <button
          type="button"
          onClick={() => setPanelOpen((current) => !current)}
          aria-label="Open cart"
          aria-expanded={panelOpen}
          className="fixed bottom-6 right-6 z-40 flex items-center gap-3 bg-[#244d3b] px-4 py-3.5 text-white shadow-[0_12px_35px_rgba(36,77,59,0.25)] transition-all duration-200 hover:-translate-y-1 hover:bg-[#193d2e] active:scale-95"
        >
          <span className="relative flex h-10 w-10 items-center justify-center bg-white/15">
            <ShoppingCart size={21} />

            <span className="absolute -right-2 -top-2 flex h-5 min-w-5 items-center justify-center bg-[#d8b879] px-1 text-[11px] font-bold text-[#24382d]">
              {cart.count}
            </span>
          </span>

          <span className="flex flex-col items-start">
            <span className="text-[11px] font-medium text-white/70">
              {cart.count} {cart.count === 1 ? "item" : "items"}
            </span>

            <span className="text-sm font-bold">
              {money(cart.total, currency)}
            </span>
          </span>
        </button>
      )}


      {/* Centered Cart / Session Bill */}
      <Sheet
        open={panelOpen}
        onClose={() => setPanelOpen(false)}
        title={view === "bill" ? "Bill" : "Cart"}
        variant="modal"
        className="z-50"
      >
        <div className="flex h-[min(82dvh,760px)] min-h-0 w-full flex-col overflow-hidden">
          <div className="min-h-0 flex-1 overflow-y-auto">
            {orderPanel}
          </div>
        </div>
      </Sheet>

      {/* Live Orders */}
      <LiveOrdersSheet
        open={liveOpen}
        onClose={() => setLiveOpen(false)}
        orders={live.orders}
        loading={live.loading || loadingBill}
        socketStatus={live.socketStatus}
        currency={currency}
        onRefresh={() => void live.reload()}
        onSelect={(order) => void openOrderBill(order)}
      />

      {/* Centered Individual Order Bill — only one instance */}
      <Sheet
        open={!!orderBill && !!selectedOrder}
        onClose={closeOrderBill}
        title={`Order #${selectedOrder?.order_number ?? ""}`}
        subtitle={
          selectedOrder
            ? `${orderLines(selectedOrder).length} items`
            : undefined
        }
        variant="modal"
      >
        {orderBill && selectedOrder && (
          <div className="flex h-[min(82dvh,760px)] min-h-0 w-full flex-col overflow-hidden">
            <div className="min-h-0 flex-1 overflow-y-auto">
              <BillView
                lines={toBillLines(orderBill.orders?.[0] ?? selectedOrder)}
                totals={orderBill}
                currency={currency}
                payment={{
                  status:
                    orderBill.payment_status ?? selectedOrder.payment_status,
                  paid: Number(
                    orderBill.paid_amount ?? selectedOrder.paid_amount ?? 0,
                  ),
                  due: orderDue,
                }}
                method={method}
                onMethod={setMethod}
                reference={reference}
                onReference={setReference}
                payAmount={orderDue}
                paying={paying}
                onPay={() => void payOrderBill()}
                onPrint={printOrderBill}
              />
            </div>
          </div>
        )}
      </Sheet>
    </>
  );
}


