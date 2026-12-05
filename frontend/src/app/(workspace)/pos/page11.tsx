"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { Loader2 } from "lucide-react";
import { Toaster, toast } from "sonner";
import { createPOSOrder } from "@/lib/api/pos";
import { getOrderBill, getSessionBill, payOrder, paySession, printBill } from "@/lib/pos/api";
import type {
  ActiveOrder, OrderBill, OrderType, PanelView, PaymentMethod, POSTable, SessionBill,
} from "@/lib/pos/types";
import { dueOf, enrichOrderPayment, money, orderLines, toBillLines } from "@/lib/pos/utils";
import { useActiveBranch } from "@/hooks/pos/useActiveBranch";
import { useCart } from "@/hooks/pos/useCart";
import { usePOSData } from "@/hooks/pos/usePOSData";
import { usePOSOrders } from "@/hooks/pos/usePOSOrders";
import { useTableSession } from "@/hooks/pos/useTableSession";
import { BillView } from "@/components/pos/BillView";
import { ErrorBanner } from "@/components/pos/ErrorBanner";
import { LiveOrdersSheet } from "@/components/pos/LiveOrdersSheet";
import { MenuPanel } from "@/components/pos/MenuPanel";
import { MobileOrderBar } from "@/components/pos/MobileOrderBar";
import { OrderContextBar } from "@/components/pos/OrderContextBar";
import { OrderPanel } from "@/components/pos/OrderPanel";
import { PosHeader } from "@/components/pos/PosHeader";
import { Sheet } from "@/components/pos/Sheet";

export default function POSPage() {
  const { branchId, initialized } = useActiveBranch();
  const [error, setError] = useState<string | null>(null);
  const onError = useCallback((m: string) => setError(m), []);

  const pos = usePOSData(branchId, onError);
  const live = usePOSOrders(branchId, initialized && !!branchId, onError);
  const cart = useCart();
  const table = useTableSession(branchId, onError);

  const [orderType, setOrderType] = useState<OrderType>("dine_in");
  const [selectedTable, setSelectedTable] = useState<POSTable | null>(null);
  const [creating, setCreating] = useState(false);

  const [panelOpen, setPanelOpen] = useState(false); // mobile sheet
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
    cart.reset();
    setError(null);
    void pos.reload();
    void live.reload();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [initialized, branchId]);

  const quantities = useMemo(
    () => Object.fromEntries(cart.items.map((i) => [i.id, i.quantity])),
    [cart.items],
  );

  const orderLabel =
    orderType === "takeaway" ? "Takeaway" : orderType === "delivery" ? "Delivery"
    : selectedTable ? `Table ${selectedTable.table_number}` : "Dine-in";

  /* ---- actions ---- */

  function selectTable(t: POSTable) {
    if (!branchId || t.branch_id !== branchId) return setError("This table doesn't belong to the active branch.");
    setError(null);
    setSelectedTable(t);
    if (t.status === "occupied") void table.load(t.id);
    else table.clear();
  }

  function changeOrderType(t: OrderType) {
    setOrderType(t);
    if (t !== "dine_in") {
      setSelectedTable(null);
      table.clear();
    }
  }

  function resetPaymentForm() {
    setReference("");
    setMethod("cash");
  }

  async function confirmOrder() {
    if (!branchId) return setError("No active branch is selected.");
    if (!cart.items.length) return setError("Add at least one menu item.");
    if (orderType === "dine_in" && !selectedTable) return setError("Select a table for dine-in.");

    try {
      setCreating(true);
      setError(null);
      const result = await createPOSOrder({
        order_type: orderType,
        branch_id: branchId,
        table_id: orderType === "dine_in" ? selectedTable?.id ?? null : null,
        notes: cart.notes.trim() || null,
        discount: Math.max(0, Number(cart.discount) || 0),
        items: cart.items.map((i) => ({
          menu_item_id: i.id,
          quantity: i.quantity,
          unit_price: i.price,
          tax_rate: i.tax,
          notes: i.notes ?? null,
        })),
      });
      if (!result.order) throw new Error("The order was created without order data.");

      live.upsert(result.order as ActiveOrder);
      toast.success(`#${result.order.order_number} confirmed`);
      cart.reset();
      setPanelOpen(false);

      if (orderType === "dine_in" && selectedTable) {
        setSelectedTable({ ...selectedTable, status: "occupied" });
        await table.load(selectedTable.id);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unable to create order.");
    } finally {
      setCreating(false);
    }
  }

  /** Table bill: show what we already have, then refresh from the server. */
  async function openTableBill() {
    if (!table.session) return setError("No active table session.");
    if (!branchId || table.session.branch_id !== branchId) return setError("This session belongs to another branch.");
    setError(null);

    const items = table.orders.flatMap(toBillLines);
    const sum = (k: "subtotal" | "discount" | "tax") =>
      table.orders.reduce((s, o) => s + Number(k === "subtotal" ? o.subtotal ?? o.total ?? 0 : o[k] ?? 0), 0);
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
      const r = await getSessionBill(table.session.id, branchId);
      if (r.bill) setBill(r.bill);
    } catch (err) {
      setError(`Couldn't refresh the bill, showing the current total. ${err instanceof Error ? err.message : ""}`);
    }
  }

  /** From Live orders: dine-in opens the table bill, others open a single-order bill. */
  async function openOrderBill(order: ActiveOrder) {
    if (!branchId) return setError("No active branch is selected.");
    setLiveOpen(false);
    setPanelOpen(false);
    setLoadingBill(true);
    setError(null);

    try {
      if (order.session_id) {
        const r = await getSessionBill(order.session_id, branchId);
        const t = tables.find((x) => x.id === r.bill.session.table_id);
        table.setSession(r.bill.session);
        table.setOrders(r.bill.orders ?? []);
        setBill(r.bill);
        if (t) {
          setSelectedTable(t);
          setOrderType("dine_in");
        }
        setView("bill");
        setPanelOpen(true);
        return;
      }

      const r = await getOrderBill(order.id, branchId);
      const o = r.bill.orders?.[0] ? enrichOrderPayment(r.bill.orders[0]) : enrichOrderPayment(order);
      setSelectedOrder(o);
      setOrderBill({
        ...r.bill,
        payment_status: r.bill.payment_status ?? o.payment_status,
        paid_amount: r.bill.paid_amount ?? o.paid_amount,
        remaining_amount: r.bill.remaining_amount ?? o.remaining_amount,
      });
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unable to load order bill.");
    } finally {
      setLoadingBill(false);
    }
  }

  function closeOrderBill() {
    setOrderBill(null);
    setSelectedOrder(null);
  }

  async function paySessionBill() {
    if (!table.session || !bill || !branchId) return setError("No active table session to pay.");
    const amount = Math.max(0, Number(bill.total ?? 0));
    if (amount <= 0) return setError("Nothing is due for this table.");

    try {
      setPaying(true);
      await paySession(table.session.id, branchId, { method, amount, reference: reference.trim() || null });
      toast.success(`Payment collected for table ${selectedTable?.table_number ?? ""}`.trim());
      setPanelOpen(false);
      setView("order");
      setBill(null);
      table.clear();
      setSelectedTable(null);
      resetPaymentForm();
      await Promise.all([pos.reload(true), live.reload(true)]);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Unable to complete payment.");
    } finally {
      setPaying(false);
    }
  }

  async function payOrderBill() {
    if (!selectedOrder || !orderBill || !branchId) return;
    const due = Math.max(0, Number(orderBill.remaining_amount ?? dueOf(selectedOrder)));
    if (due <= 0) {
      closeOrderBill();
      return void live.reload(true);
    }

    try {
      setPaying(true);
      const r = await payOrder(selectedOrder.id, branchId, { method, amount: due, reference: reference.trim() || null });
      live.remove(selectedOrder.id);
      toast.success(
        r.change > 0
          ? `#${selectedOrder.order_number} paid. Change ${money(r.change, currency)}`
          : `#${selectedOrder.order_number} paid`,
      );
      closeOrderBill();
      resetPaymentForm();
      void pos.reload(true);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unable to complete payment.");
    } finally {
      setPaying(false);
    }
  }

  async function print(target: SessionBill) {
    if (!branchId) return;
    try {
      const r = await printBill({
        branchId,
        restaurantName: pos.data?.restaurant?.name ?? "RESTOPOS",
        branchName: pos.data?.branch?.name ?? null,
        orderType: "dine_in",
        tableNumber: selectedTable?.table_number ?? null,
        sessionId: target.session?.id ?? null,
        orderNumbers: target.orders.map((o) => o.order_number),
        createdAt: new Date().toISOString(),
        items: target.items.map((i) => ({
          name: i.item_name,
          quantity: Number(i.quantity ?? 0),
          unitPrice: Number(i.unit_price ?? 0),
          total: Number(i.total ?? Number(i.unit_price ?? 0) * Number(i.quantity ?? 0)),
          orderNumber: i.order_number ?? null,
          note: i.notes ?? null,
        })),
        subtotal: Number(target.subtotal ?? 0),
        tax: Number(target.tax ?? 0),
        discount: Number(target.discount ?? 0),
        deliveryCharge: Number(target.delivery_charge ?? 0),
        total: Number(target.total ?? 0),
        copies: 1,
      });
      toast.success(r.message ?? "Bill sent to the printer");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Unable to print bill.");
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

  /* ---- render ---- */

  if (!initialized || pos.loading) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-[#11110f]">
        <Loader2 className="animate-spin text-amber-400" />
      </main>
    );
  }

  const tableDue = table.session && table.orders.length > 0 && !cart.items.length ? table.total : null;

  const orderPanel = (
    <OrderPanel
      view={view}
      title={orderLabel}
      hasItems={cart.items.length > 0}
      onClear={() => cart.reset()}
      onBackToOrder={() => { setView("order"); setBill(null); }}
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
        canSubmit: cart.items.length > 0 && (orderType !== "dine_in" || !!selectedTable),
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
          method, onMethod: setMethod,
          reference, onReference: setReference,
          payAmount: Number(bill.total ?? 0),
          paying,
          onPay: () => void paySessionBill(),
          onPrint: () => void print(bill),
        }
      }
    />
  );

  const orderDue = selectedOrder && orderBill ? Math.max(0, Number(orderBill.remaining_amount ?? dueOf(selectedOrder))) : 0;

  return (
    <>
      <Toaster position="top-right" richColors closeButton duration={3200} visibleToasts={3} />

      <main className="min-h-screen bg-[#11110f] pb-36 text-stone-100 lg:pb-0">
        <PosHeader
          restaurantName={pos.data?.restaurant?.name}
          branchName={pos.data?.branch?.name}
          socketStatus={live.socketStatus}
          liveCount={live.orders.length}
          onOpenLive={() => setLiveOpen(true)}
        />

        <div className="mx-auto max-w-[1900px] space-y-4 p-3 sm:p-5 lg:p-6">
          {error && <ErrorBanner message={error} onDismiss={() => setError(null)} />}

          <OrderContextBar
            orderType={orderType}
            onOrderType={changeOrderType}
            tables={tables}
            selectedTable={selectedTable}
            onSelectTable={selectTable}
          />

          <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_380px] xl:grid-cols-[minmax(0,1fr)_430px]">
            <MenuPanel
              categories={pos.data?.menu.categories ?? []}
              items={pos.data?.menu.items ?? []}
              quantities={quantities}
              currency={currency}
              onAdd={(item) => { setError(null); cart.add(item); }}
            />
            <aside className="hidden lg:block">
              <div className="sticky top-[84px] flex h-[calc(100vh-104px)] flex-col overflow-hidden rounded-2xl border border-white/10 bg-[#191916] shadow-2xl shadow-black/20">
                {orderPanel}
              </div>
            </aside>
          </div>
        </div>
      </main>

      <MobileOrderBar
        label={orderLabel}
        count={cart.count}
        total={cart.total}
        currency={currency}
        liveCount={live.orders.length}
        onOpenCart={() => setPanelOpen(true)}
        onOpenLive={() => setLiveOpen(true)}
      />

      <Sheet open={panelOpen} onClose={() => setPanelOpen(false)} title={orderLabel} className="lg:hidden">
        <div className="flex h-[80dvh] flex-col">{orderPanel}</div>
      </Sheet>

      <LiveOrdersSheet
        open={liveOpen}
        onClose={() => setLiveOpen(false)}
        orders={live.orders}
        loading={live.loading || loadingBill}
        socketStatus={live.socketStatus}
        currency={currency}
        onRefresh={() => void live.reload()}
        onSelect={(o) => void openOrderBill(o)}
      />

      <Sheet
        open={!!orderBill && !!selectedOrder}
        onClose={closeOrderBill}
        title={`Order #${selectedOrder?.order_number ?? ""}`}
        subtitle={selectedOrder ? orderLines(selectedOrder).length + " items" : undefined}
      >
        {orderBill && selectedOrder && (
          <div className="flex max-h-[75dvh] flex-col">
            <BillView
              lines={toBillLines(orderBill.orders?.[0] ?? selectedOrder)}
              totals={orderBill}
              currency={currency}
              payment={{
                status: orderBill.payment_status ?? selectedOrder.payment_status,
                paid: Number(orderBill.paid_amount ?? selectedOrder.paid_amount ?? 0),
                due: orderDue,
              }}
              method={method} onMethod={setMethod}
              reference={reference} onReference={setReference}
              payAmount={orderDue}
              paying={paying}
              onPay={() => void payOrderBill()}
              onPrint={printOrderBill}
            />
          </div>
        )}
      </Sheet>
    </>
  );
}
