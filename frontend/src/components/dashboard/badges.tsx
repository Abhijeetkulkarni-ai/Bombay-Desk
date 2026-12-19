import { AlertTriangle, Circle } from "lucide-react";
import type { ReactNode } from "react";

/** Marks a block whose data comes from the real API. */
export function LiveBadge() {
  return (
    <span
      className="inline-flex items-center gap-1 rounded-md border border-[var(--ok)] px-1.5 py-0.5 text-[9px] font-semibold uppercase tracking-wider text-[var(--ok)]"
      title="Live data from the dashboard API"
    >
      <Circle size={6} fill="currentColor" /> Live
    </span>
  );
}

/** Marks a block that still runs on demo data. */
export function PendingBadge({ endpoint }: { endpoint?: string }) {
  return (
    <span
      className="inline-flex items-center gap-1 rounded-md border border-dashed border-[var(--warn)] px-1.5 py-0.5 text-[9px] font-semibold uppercase tracking-wider text-[var(--warn)]"
      title={
        endpoint
          ? `API pending (${endpoint}) — showing demo data`
          : "API pending — showing demo data"
      }
    >
      API pending
    </span>
  );
}

export function Status({
  type,
  children,
}: {
  type: "ok" | "warn" | "err";
  children: ReactNode;
}) {
  const shapes = {
    ok: <Circle size={9} fill="currentColor" />,
    warn: <AlertTriangle size={12} fill="currentColor" />,
    err: <span className="h-2 w-2 bg-current" />,
  };
  const color =
    type === "ok"
      ? "text-[var(--ok)]"
      : type === "warn"
        ? "text-[var(--warn)]"
        : "text-[var(--err)]";

  return (
    <span className={`inline-flex items-center gap-2 text-xs font-medium ${color}`}>
      {shapes[type]}
      {children}
    </span>
  );
}

export function VegMark({ type }: { type: "veg" | "nonveg" }) {
  return (
    <span
      className={`inline-flex h-4 w-4 shrink-0 items-center justify-center border ${
        type === "veg" ? "border-[var(--ok)]" : "border-[var(--err)]"
      }`}
      aria-label={type === "veg" ? "Vegetarian" : "Non-vegetarian"}
      title={type === "veg" ? "Vegetarian" : "Non-vegetarian"}
    >
      {type === "veg" ? (
        <Circle size={7} fill="var(--ok)" color="var(--ok)" />
      ) : (
        <span
          className="h-0 w-0 border-x-[4px] border-b-[7px] border-x-transparent"
          style={{ borderBottomColor: "var(--err)" }}
        />
      )}
    </span>
  );
}
