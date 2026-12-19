"use client";

import { Download, Printer, ShieldCheck, X } from "lucide-react";
import { useEffect, useState } from "react";
import { toast } from "sonner";

import { PendingBadge } from "./badges";
import { submitZReport, verifyManagerPin } from "@/lib/dashboard/api";
import { money, money2 } from "@/lib/dashboard/derive";
import type {
  ChannelLine,
  Shift,
  TenderLine,
  ZReport,
} from "@/lib/dashboard/types";

type Props = {
  open: boolean;
  onClose: () => void;
  onClosed: (report: ZReport) => void;
  shift: Shift;
  sales: number;
  orders: number;
  average: number;
  tender: TenderLine[];
  cgst: number;
  sgst: number;
  channels: ChannelLine[];
  drawerFloat: number;
  expectedDrawer: number;
  openExceptions: number;
  eightySixed: string[];
  restaurant: string;
  branch: string;
  counter: string;
  closedBy: string;
};

type Step = "pin" | "generating" | "report";

const SHIFT_CODE: Record<Shift, string> = { Lunch: "L", Dinner: "D", "All Day": "A" };

function localDate(d: Date) {
  const p = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`;
}

export function ZReportDialog(props: Props) {
  const { open, onClose, onClosed } = props;

  const [step, setStep] = useState<Step>("pin");
  const [pin, setPin] = useState("");
  const [pinError, setPinError] = useState(false);
  const [counted, setCounted] = useState("");
  const [report, setReport] = useState<ZReport | null>(null);

  // Reset whenever the dialog is (re)opened.
  useEffect(() => {
    if (open) {
      setStep("pin");
      setPin("");
      setPinError(false);
      setCounted("");
      setReport(null);
    }
  }, [open]);

  // Escape closes, except while generating.
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape" && step !== "generating") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, step, onClose]);

  if (!open) return null;

  async function submit() {
    if (pin.length !== 4 || step !== "pin") return;

    setStep("generating");
    const valid = await verifyManagerPin(pin);

    if (!valid) {
      setPinError(true);
      setPin("");
      setStep("pin");
      toast.error("Incorrect manager PIN");
      return;
    }

    const now = new Date();
    const countedCash = counted.trim() === "" ? null : Number(counted);
    const safeCounted =
      countedCash !== null && Number.isFinite(countedCash) ? countedCash : null;

    const z: ZReport = {
      number: `Z-${localDate(now).replace(/-/g, "")}-${SHIFT_CODE[props.shift]}`,
      generatedAt: now.toISOString(),
      businessDate: localDate(now),
      shift: props.shift,
      restaurant: props.restaurant,
      branch: props.branch,
      counter: props.counter,
      closedBy: props.closedBy,
      sales: props.sales,
      orders: props.orders,
      averageBill: props.average,
      tender: props.tender,
      cgst: props.cgst,
      sgst: props.sgst,
      channels: props.channels,
      drawerFloat: props.drawerFloat,
      expectedDrawer: props.expectedDrawer,
      countedCash: safeCounted,
      variance: safeCounted === null ? null : safeCounted - props.expectedDrawer,
      openExceptions: props.openExceptions,
      eightySixed: props.eightySixed,
    };

    const toastId = toast.loading("Generating Z-Report…");
    try {
      await submitZReport(z);
      toast.success("Z-Report generated", { id: toastId });
    } catch {
      toast.error("Unable to generate Z-Report", { id: toastId });
      setStep("pin");
      return;
    }

    setReport(z);
    setStep("report");
    onClosed(z);
  }

  function downloadCsv(z: ZReport) {
    const rows: (string | number)[][] = [
      ["Z-Report", z.number],
      ["Restaurant", z.restaurant],
      ["Branch", z.branch],
      ["Counter", z.counter],
      ["Business date", z.businessDate],
      ["Shift", z.shift],
      ["Generated at", z.generatedAt],
      ["Closed by", z.closedBy],
      [],
      ["Total sales", z.sales],
      ["Orders", z.orders],
      ["Average bill", z.averageBill],
      ["CGST", z.cgst],
      ["SGST", z.sgst],
      [],
      ...z.tender.map((t) => [`Tender: ${t.name}`, t.amount]),
      [],
      ...z.channels.map((c) => [`Channel: ${c.name}`, c.orders]),
      [],
      ["Drawer float", z.drawerFloat],
      ["Expected drawer", z.expectedDrawer],
      ["Counted cash", z.countedCash ?? ""],
      ["Variance", z.variance ?? ""],
      ["Open exceptions", z.openExceptions],
      ["86 items", z.eightySixed.join("; ")],
    ];
    const csv = rows
      .map((r) => r.map((c) => `"${String(c).replace(/"/g, '""')}"`).join(","))
      .join("\n");
    const url = URL.createObjectURL(new Blob([csv], { type: "text/csv" }));
    const a = document.createElement("a");
    a.href = url;
    a.download = `${z.number}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  }

  const busy = step === "generating";

  return (
    <div
      className="fixed inset-0 z-[100] flex items-center justify-center overflow-y-auto bg-black/60 p-4"
      role="dialog"
      aria-modal="true"
      aria-label="Close shift"
    >
      <style>{`
        @keyframes zshake{0%,100%{transform:translateX(0)}25%{transform:translateX(-6px)}75%{transform:translateX(6px)}}
        @media print{
          body *{visibility:hidden!important}
          #z-report-sheet,#z-report-sheet *{visibility:visible!important}
          #z-report-sheet{position:absolute;left:0;top:0;width:80mm;max-width:100%;
            background:#fff!important;color:#000!important;border:0!important;padding:4mm!important}
          #z-report-sheet *{color:#000!important;border-color:#000!important}
          .z-no-print{display:none!important}
        }
      `}</style>

      {step !== "report" ? (
        <div
          className="w-full max-w-[400px] rounded-xl border border-[var(--border)] bg-[var(--surface)] p-6"
          style={pinError ? { animation: "zshake .25s ease-in-out" } : undefined}
        >
          <div className="flex items-start justify-between">
            <div>
              <div className="flex h-10 w-10 items-center justify-center rounded-lg border border-[var(--border)]">
                <ShieldCheck size={20} />
              </div>
              <h2 className="mt-4 text-lg font-semibold tracking-tight">Close shift</h2>
              <p className="mt-1 text-xs leading-relaxed text-[var(--muted)]">
                Confirm manager authorization before generating the Z-Report.
              </p>
            </div>
            <button
              onClick={onClose}
              disabled={busy}
              className="flex h-10 w-10 items-center justify-center rounded-lg hover:bg-[var(--surface-raised)] disabled:opacity-40"
              aria-label="Close confirmation"
            >
              <X size={17} />
            </button>
          </div>

          <div className="mt-6 space-y-3 rounded-lg border border-[var(--border)] bg-[var(--surface-raised)] p-3 text-xs">
            <Row label="Shift" value={props.shift} />
            <Row label="Net sales" value={money(props.sales)} mono />
            <Row label="Orders" value={String(props.orders)} mono />
            <Row label="Expected drawer" value={money(props.expectedDrawer)} mono />
          </div>

          {props.openExceptions > 0 && (
            <p className="mt-3 rounded-lg border border-dashed border-[var(--warn)] px-3 py-2 text-[11px] text-[var(--warn)]">
              {props.openExceptions} open exception{props.openExceptions > 1 ? "s" : ""} will be
              noted on the Z-Report.
            </p>
          )}

          <label className="mt-5 block text-xs font-medium">
            Counted cash in drawer <span className="font-normal text-[var(--muted)]">(optional)</span>
            <input
              type="text"
              inputMode="decimal"
              value={counted}
              onChange={(e) => setCounted(e.target.value.replace(/[^\d.]/g, ""))}
              placeholder={String(props.expectedDrawer)}
              disabled={busy}
              className="mt-2 h-11 w-full rounded-lg border border-[var(--border)] bg-[var(--bg)] px-4 font-mono text-sm outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)]"
            />
          </label>

          <label className="mt-4 block text-xs font-medium">
            Manager PIN
            <input
              type="password"
              inputMode="numeric"
              maxLength={4}
              value={pin}
              disabled={busy}
              onChange={(e) => {
                setPin(e.target.value.replace(/\D/g, ""));
                setPinError(false);
              }}
              onKeyDown={(e) => {
                if (e.key === "Enter") void submit();
              }}
              placeholder="Enter 4-digit PIN"
              autoFocus
              className="mt-2 h-12 w-full rounded-lg border border-[var(--border)] bg-[var(--bg)] px-4 text-center font-mono text-lg tracking-[0.5em] outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)]"
            />
          </label>

          {pinError && (
            <p className="mt-2 text-xs text-[var(--err)]">Incorrect PIN. Please try again.</p>
          )}

          <p className="mt-3 flex items-center gap-2 text-[10px] text-[var(--muted)]">
            <PendingBadge endpoint="POST /shifts/verify-pin" /> Demo PIN check
          </p>

          <div className="mt-5 flex gap-3">
            <button
              onClick={onClose}
              disabled={busy}
              className="min-h-12 flex-1 rounded-lg border border-[var(--border)] text-xs font-medium hover:bg-[var(--surface-raised)] disabled:opacity-40"
            >
              Cancel
            </button>
            <button
              disabled={pin.length !== 4 || busy}
              onClick={() => void submit()}
              className="min-h-12 flex-1 rounded-lg bg-[var(--accent)] text-xs font-semibold text-white disabled:cursor-not-allowed disabled:opacity-40"
            >
              {busy ? "Generating…" : "Confirm & Close"}
            </button>
          </div>
        </div>
      ) : (
        report && (
          <div className="my-6 w-full max-w-[460px]">
            <div
              id="z-report-sheet"
              className="rounded-xl border border-[var(--border)] bg-[var(--surface)] p-6 text-xs"
            >
              <div className="text-center">
                <p className="text-sm font-semibold">{report.restaurant}</p>
                <p className="mt-1 text-[var(--muted)]">
                  {report.branch} · {report.counter}
                </p>
                <p className="mt-3 text-[15px] font-semibold tracking-wide">Z-REPORT</p>
                <p className="mt-1 font-mono text-[var(--muted)]">{report.number}</p>
              </div>

              <Rule />
              <Row label="Business date" value={report.businessDate} />
              <Row label="Shift" value={report.shift} />
              <Row
                label="Generated"
                value={new Date(report.generatedAt).toLocaleString("en-IN")}
              />
              <Row label="Closed by" value={report.closedBy} />

              <Rule />
              <Heading>Sales summary</Heading>
              <Row label="Total sales" value={money2(report.sales)} mono bold />
              <Row label="Orders" value={String(report.orders)} mono />
              <Row label="Average bill" value={money2(report.averageBill)} mono />
              <Row label="CGST 2.5%" value={money2(report.cgst)} mono />
              <Row label="SGST 2.5%" value={money2(report.sgst)} mono />

              <Rule />
              <Heading>Tender</Heading>
              {report.tender.map((t) => (
                <Row key={t.name} label={`${t.name} (${t.percent}%)`} value={money2(t.amount)} mono />
              ))}

              <Rule />
              <Heading>Channels</Heading>
              {report.channels.map((c) => (
                <Row key={c.name} label={c.name} value={`${c.orders} orders`} mono />
              ))}

              <Rule />
              <Heading>Cash reconciliation</Heading>
              <Row label="Opening float" value={money2(report.drawerFloat)} mono />
              <Row label="Expected in drawer" value={money2(report.expectedDrawer)} mono />
              <Row
                label="Counted cash"
                value={report.countedCash === null ? "Not counted" : money2(report.countedCash)}
                mono
              />
              {report.variance !== null && (
                <Row
                  label="Variance"
                  value={`${report.variance > 0 ? "+" : ""}${money2(report.variance)}`}
                  mono
                  bold
                />
              )}

              <Rule />
              <Row label="Open exceptions" value={String(report.openExceptions)} mono />
              <Row
                label="86'd items"
                value={report.eightySixed.length ? report.eightySixed.join(", ") : "None"}
              />

              <Rule />
              <p className="text-center text-[10px] text-[var(--muted)]">
                *** End of Z-Report ***
              </p>
            </div>

            <div className="z-no-print mt-4 flex flex-wrap items-center gap-3">
              <PendingBadge endpoint="POST /shifts/close" />
              <span className="text-[10px] text-[var(--muted)]">
                Report is generated locally until the backend is wired.
              </span>
            </div>

            <div className="z-no-print mt-3 flex gap-3">
              <button
                onClick={() => window.print()}
                className="flex min-h-11 flex-1 items-center justify-center gap-2 rounded-lg border border-[var(--border)] bg-[var(--surface)] text-xs font-medium hover:bg-[var(--surface-raised)]"
              >
                <Printer size={15} /> Print
              </button>
              <button
                onClick={() => downloadCsv(report)}
                className="flex min-h-11 flex-1 items-center justify-center gap-2 rounded-lg border border-[var(--border)] bg-[var(--surface)] text-xs font-medium hover:bg-[var(--surface-raised)]"
              >
                <Download size={15} /> CSV
              </button>
              <button
                onClick={onClose}
                className="min-h-11 flex-1 rounded-lg bg-[var(--accent)] text-xs font-semibold text-white"
              >
                Done
              </button>
            </div>
          </div>
        )
      )}
    </div>
  );
}

function Row({
  label,
  value,
  mono,
  bold,
}: {
  label: string;
  value: string;
  mono?: boolean;
  bold?: boolean;
}) {
  return (
    <div className="flex justify-between gap-4 py-1">
      <span className="text-[var(--muted)]">{label}</span>
      <span
        className={`text-right ${mono ? "font-mono tabular-nums" : ""} ${bold ? "font-semibold" : "font-medium"}`}
      >
        {value}
      </span>
    </div>
  );
}

function Heading({ children }: { children: React.ReactNode }) {
  return (
    <p className="mb-1 text-[10px] font-semibold uppercase tracking-wider">{children}</p>
  );
}

function Rule() {
  return <div className="my-3 border-t border-dashed border-[var(--border)]" />;
}
