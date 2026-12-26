"use client";

import { Download, Printer, X } from "lucide-react";
import { useEffect, useState } from "react";
import { toast } from "sonner";

import {
  getExistingZReport,
  submitZReport,
} from "@/lib/dashboard/api";
import type { Shift, ZReport } from "@/lib/dashboard/types";

type Props = {
  open: boolean;
  onClose: () => void;
  onClosed: (report: ZReport) => void;
  branchId: string | null;
  accessToken: string | null;
  shift: Shift;
  restaurant: string;
  branch: string;
};

function formatMoney(value: number, currency: string) {
  try {
    return new Intl.NumberFormat("en-IN", {
      style: "currency",
      currency: currency || "INR",
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    }).format(value);
  } catch {
    return `${currency || "INR"} ${value.toFixed(2)}`;
  }
}

function formatDate(value: string) {
  return new Date(value).toLocaleString("en-IN", {
    dateStyle: "medium",
    timeStyle: "short",
  });
}

function downloadCsv(report: ZReport) {
  const rows: (string | number)[][] = [
    ["Z-Report", report.number],
    ["Restaurant", report.restaurant],
    ["Branch", report.branch],
    ["Business date", report.businessDate],
    ["Shift", report.shift],
    ["Generated at", report.generatedAt],
    ["Closed by", report.closedBy],
    ["Timezone", report.timezone],
    [],
    ["Collected sales", report.sales],
    ["Successful payments", report.paymentCount],
    ["Orders created", report.orders],
    ["Order value", report.orderValue],
    ["Average order value", report.averageBill],
    [],
    ["Tender", "Amount", "Payments", "Share"],
    ...report.tender.map((item) => [
      item.name,
      item.amount,
      item.count,
      item.percent,
    ]),
    [],
    ["Channel", "Orders", "Share"],
    ...report.channels.map((item) => [
      item.name,
      item.orders,
      item.share,
    ]),
    [],
    ["CGST", "Not configured"],
    ["SGST", "Not configured"],
    ["Opening cash float", "Not configured"],
    ["Expected drawer cash", "Not available"],
    ["Counted cash", report.cashDrawer.countedCash ?? ""],
    ["Cash variance", "Not available"],
  ];

  const csv = rows
    .map((row) =>
      row
        .map((cell) => `"${String(cell ?? "").replace(/"/g, '""')}"`)
        .join(","),
    )
    .join("\n");

  const url = URL.createObjectURL(
    new Blob([csv], { type: "text/csv;charset=utf-8" }),
  );

  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.download = `${report.number}.csv`;
  anchor.click();

  URL.revokeObjectURL(url);
}

export function ZReportDialog({
  open,
  onClose,
  onClosed,
  branchId,
  accessToken,
  shift,
  restaurant,
  branch,
}: Props) {
  const [counted, setCounted] = useState("");
  const [busy, setBusy] = useState(false);
  const [report, setReport] = useState<ZReport | null>(null);
  const [alreadyClosed, setAlreadyClosed] = useState(false);
  const [checkingExisting, setCheckingExisting] = useState(false);

  useEffect(() => {
    if (!open) return;

    let cancelled = false;

    setCounted("");
    setBusy(false);
    setReport(null);
    setAlreadyClosed(false);

    if (!branchId || !accessToken) {
      setCheckingExisting(false);
      return () => {
        cancelled = true;
      };
    }

    setCheckingExisting(true);

    void getExistingZReport({
      branchId,
      accessToken,
    })
      .then((existing) => {
        if (cancelled || !existing) return;

        setReport(existing);
        setAlreadyClosed(true);
        onClosed(existing);
      })
      .catch((error) => {
        if (cancelled) return;

        toast.error(
          error instanceof Error
            ? error.message
            : "Unable to check existing Z-Report.",
        );
      })
      .finally(() => {
        if (!cancelled) {
          setCheckingExisting(false);
        }
      });

    return () => {
      cancelled = true;
    };
  }, [open, branchId, accessToken, onClosed]);

  useEffect(() => {
    if (!open || busy) return;

    const handleKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") onClose();
    };

    window.addEventListener("keydown", handleKey);
    return () => window.removeEventListener("keydown", handleKey);
  }, [open, busy, onClose]);

  if (!open) return null;

  async function closeBusinessDay() {
    if (busy || report) return;

    if (!branchId) {
      toast.error("Select an active branch first.");
      return;
    }

    if (!accessToken) {
      toast.error("Your session has expired. Please sign in again.");
      return;
    }

    const trimmed = counted.trim();
    const countedCash =
      trimmed === "" ? null : Number(trimmed);

    if (
      countedCash !== null &&
      (!Number.isFinite(countedCash) || countedCash < 0)
    ) {
      toast.error("Enter a valid counted cash amount.");
      return;
    }

    setBusy(true);
    const toastId = toast.loading("Calculating and saving Z-Report…");

    try {
      const result = await submitZReport({
        branchId,
        accessToken,
        shift,
        countedCash,
      });

      setReport(result.report);
      setAlreadyClosed(result.alreadyClosed);
      onClosed(result.report);

      toast.success(
        result.alreadyClosed
          ? "This business day was already closed. Showing the saved Z-Report."
          : "Z-Report saved successfully.",
        { id: toastId },
      );
    } catch (error) {
      const message =
        error instanceof Error ? error.message : "Unable to close business day.";

      toast.error(message, { id: toastId });
    } finally {
      setBusy(false);
    }
  }

  const activeReport = report;

  return (
    <div
      className="fixed inset-0 z-[100] flex items-center justify-center overflow-y-auto bg-black/60 p-4"
      role="dialog"
      aria-modal="true"
      aria-label="Z-Report"
    >
      <style>{`
        @media print {
          body * { visibility: hidden !important; }
          #z-report-sheet, #z-report-sheet * { visibility: visible !important; }
          #z-report-sheet {
            position: absolute !important;
            inset: 0 auto auto 0 !important;
            width: 80mm !important;
            max-width: 100% !important;
            padding: 4mm !important;
            background: white !important;
            color: black !important;
            border: 0 !important;
          }
          #z-report-sheet * {
            color: black !important;
            border-color: black !important;
          }
          .z-no-print { display: none !important; }
        }
      `}</style>

      {checkingExisting ? (
        <div className="w-full max-w-[440px] rounded-xl border border-[var(--border)] bg-[var(--surface)] p-8 text-center">
          <p className="text-sm font-medium">
            Checking existing Z-Report…
          </p>
          <p className="mt-2 text-xs text-[var(--muted)]">
            Verifying today's business-day closure.
          </p>
        </div>
      ) : !activeReport ? (
        <div className="w-full max-w-[440px] rounded-xl border border-[var(--border)] bg-[var(--surface)] p-6">
          <div className="flex items-start justify-between gap-4">
            <div>
              <div className="text-xs font-semibold uppercase tracking-wider text-[var(--muted)]">
                End-of-day reconciliation
              </div>
              <h2 className="mt-2 text-xl font-semibold">Close business day</h2>
              <p className="mt-2 text-sm text-[var(--muted)]">
                The server will calculate the report from saved orders and successful payments.
              </p>
            </div>

            <button
              type="button"
              onClick={onClose}
              disabled={busy}
              className="rounded-lg p-2 hover:bg-[var(--surface-raised)] disabled:opacity-40"
              aria-label="Close dialog"
            >
              <X size={18} />
            </button>
          </div>

          <div className="mt-6 space-y-3 rounded-lg border border-[var(--border)] bg-[var(--surface-raised)] p-4 text-sm">
            <InfoRow label="Restaurant" value={restaurant} />
            <InfoRow label="Branch" value={branch} />
            <InfoRow label="Shift" value={shift} />
            <InfoRow label="Report source" value="Saved orders and paid payments" />
          </div>

          <label className="mt-5 block text-sm font-medium">
            Counted cash in drawer
            <span className="ml-1 font-normal text-[var(--muted)]">
              (optional)
            </span>

            <input
              type="number"
              min="0"
              step="0.01"
              inputMode="decimal"
              value={counted}
              onChange={(event) => setCounted(event.target.value)}
              disabled={busy}
              placeholder="Enter physical cash counted"
              className="mt-2 h-11 w-full rounded-lg border border-[var(--border)] bg-[var(--bg)] px-3 font-mono text-sm outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)]"
            />
          </label>

          <p className="mt-3 rounded-lg border border-[var(--border)] p-3 text-xs leading-relaxed text-[var(--muted)]">
            Tax totals and expected drawer balance are not configured yet.
            Counted cash will be saved, but no cash variance will be calculated
            until an opening float is recorded.
          </p>

          <div className="mt-6 flex justify-end gap-2">
            <button
              type="button"
              onClick={onClose}
              disabled={busy}
              className="app-button"
            >
              Cancel
            </button>

            <button
              type="button"
              onClick={() => void closeBusinessDay()}
              disabled={busy || !branchId || !accessToken}
              className="app-button inline-flex items-center gap-2"
              style={{
                background: "var(--accent)",
                color: "#fff",
                borderColor: "var(--accent)",
              }}
            >
              {busy ? "Saving report…" : "Confirm & close"}
            </button>
          </div>
        </div>
      ) : (
        <div className="w-full max-w-[560px] overflow-hidden rounded-xl border border-[var(--border)] bg-[var(--surface)]">
          <div className="z-no-print flex items-center justify-between border-b border-[var(--border)] p-4">
            <div>
              <h2 className="font-semibold">
                {alreadyClosed ? "Existing Z-Report" : "Z-Report saved"}
              </h2>
              <p className="mt-1 text-xs text-[var(--muted)]">
                {activeReport.number}
              </p>
            </div>

            <button
              type="button"
              onClick={onClose}
              className="rounded-lg p-2 hover:bg-[var(--surface-raised)]"
              aria-label="Close report"
            >
              <X size={18} />
            </button>
          </div>

          <div
            id="z-report-sheet"
            className="max-h-[70vh] space-y-5 overflow-y-auto p-6"
          >
            <div className="text-center">
              <h3 className="text-lg font-bold">{activeReport.restaurant}</h3>
              <p className="mt-1 text-sm">{activeReport.branch}</p>
              <p className="mt-3 text-xs font-semibold uppercase tracking-widest">
                Z-Report · {activeReport.shift}
              </p>
              <p className="mt-1 font-mono text-xs">{activeReport.number}</p>
            </div>

            <div className="space-y-2 border-y border-[var(--border)] py-3 text-xs">
              <InfoRow label="Business date" value={activeReport.businessDate} />
              <InfoRow label="Generated" value={formatDate(activeReport.generatedAt)} />
              <InfoRow label="Timezone" value={activeReport.timezone} />
              <InfoRow label="Closed by" value={activeReport.closedBy} />
            </div>

            <section>
              <h4 className="mb-3 text-xs font-semibold uppercase tracking-wider text-[var(--muted)]">
                Financial summary
              </h4>
              <div className="space-y-3">
                <InfoRow
                  label="Collected sales"
                  value={formatMoney(activeReport.sales, activeReport.currency)}
                  strong
                />
                <InfoRow label="Successful payments" value={String(activeReport.paymentCount)} />
                <InfoRow label="Orders created" value={String(activeReport.orders)} />
                <InfoRow
                  label="Order value"
                  value={formatMoney(activeReport.orderValue, activeReport.currency)}
                />
                <InfoRow
                  label="Average order value"
                  value={formatMoney(activeReport.averageBill, activeReport.currency)}
                />
              </div>
            </section>

            <section>
              <h4 className="mb-3 text-xs font-semibold uppercase tracking-wider text-[var(--muted)]">
                Payment methods
              </h4>

              {activeReport.tender.length === 0 ? (
                <p className="text-sm text-[var(--muted)]">No successful payments recorded.</p>
              ) : (
                <div className="space-y-2">
                  {activeReport.tender.map((item) => (
                    <InfoRow
                      key={item.method}
                      label={`${item.name} · ${item.count} payments`}
                      value={formatMoney(item.amount, activeReport.currency)}
                    />
                  ))}
                </div>
              )}
            </section>

            <section>
              <h4 className="mb-3 text-xs font-semibold uppercase tracking-wider text-[var(--muted)]">
                Order channels
              </h4>

              {activeReport.channels.length === 0 ? (
                <p className="text-sm text-[var(--muted)]">No orders recorded.</p>
              ) : (
                <div className="space-y-2">
                  {activeReport.channels.map((item) => (
                    <InfoRow
                      key={item.type}
                      label={item.name}
                      value={`${item.orders} orders · ${item.share}%`}
                    />
                  ))}
                </div>
              )}
            </section>

            <section className="space-y-2 border-t border-[var(--border)] pt-4">
              <h4 className="text-xs font-semibold uppercase tracking-wider text-[var(--muted)]">
                Tax and cash reconciliation
              </h4>
              <InfoRow label="CGST" value="Not configured" />
              <InfoRow label="SGST" value="Not configured" />
              <InfoRow label="Opening cash float" value="Not recorded" />
              <InfoRow label="Expected drawer cash" value="Unavailable" />
              <InfoRow
                label="Counted cash"
                value={
                  activeReport.cashDrawer.countedCash === null
                    ? "Not entered"
                    : formatMoney(
                      activeReport.cashDrawer.countedCash,
                      activeReport.currency,
                    )
                }
              />
              <InfoRow label="Cash variance" value="Unavailable" />
            </section>

            <p className="text-center text-[10px] text-[var(--muted)]">
              Saved financial snapshot · {activeReport.timezone}
            </p>
          </div>

          <div className="z-no-print flex flex-wrap justify-end gap-2 border-t border-[var(--border)] p-4">
            <button
              type="button"
              onClick={() => downloadCsv(activeReport)}
              className="app-button inline-flex items-center gap-2"
            >
              <Download size={15} />
              CSV
            </button>

            <button
              type="button"
              onClick={() => window.print()}
              className="app-button inline-flex items-center gap-2"
            >
              <Printer size={15} />
              Print
            </button>

            <button
              type="button"
              onClick={onClose}
              className="app-button"
              style={{
                background: "var(--accent)",
                color: "#fff",
                borderColor: "var(--accent)",
              }}
            >
              Done
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

function InfoRow({
  label,
  value,
  strong = false,
}: {
  label: string;
  value: string;
  strong?: boolean;
}) {
  return (
    <div className="flex items-start justify-between gap-4 text-sm">
      <span className="text-[var(--muted)]">{label}</span>
      <span className={`text-right ${strong ? "font-semibold" : "font-medium"}`}>
        {value}
      </span>
    </div>
  );
}
