
"use client";

import { ClipboardList } from "lucide-react";
import type { SocketStatus } from "@/lib/pos/types";

const STATUS = {
  connected: {
    dot: "bg-[var(--ok)]",
    text: "Online",
  },
  connecting: {
    dot: "bg-[var(--warn)] animate-pulse",
    text: "Connecting",
  },
  disconnected: {
    dot: "bg-[var(--err)]",
    text: "Offline",
  },
} as const;

export function ConnectionBadge({
  status,
}: {
  status: SocketStatus;
}) {
  const s = STATUS[status];

  return (
    <span
      title={`Realtime connection: ${s.text.toLowerCase()}`}
      className="inline-flex h-8 items-center gap-2 border border-[var(--border)] bg-[var(--surface)] px-2.5 text-[11px] font-medium text-[var(--ink-secondary)] sm:h-9 sm:px-3 sm:text-xs"
    >
      <span className={`h-1.5 w-1.5 shrink-0 ${s.dot}`} />
      {s.text}
    </span>
  );
}

type Props = {
  restaurantName?: string;
  branchName?: string;
  socketStatus: SocketStatus;
  liveCount: number;
  onOpenLive: () => void;
};

export function PosHeader({
  restaurantName,
  branchName,
  socketStatus,
  liveCount,
  onOpenLive,
}: Props) {
  return (
    <header className="flex h-16 shrink-0 items-center justify-between gap-3 border-b border-[var(--border)] bg-[var(--surface)] px-3 sm:px-5 lg:px-6">
      {/* Restaurant identity */}
      <div className="flex min-w-0 items-center gap-3 sm:gap-3.5">
        <div className="flex h-9 w-9 shrink-0 items-center justify-center border border-[var(--border-strong)] bg-[var(--surface-raised)] text-[var(--accent)] sm:h-10 sm:w-10">
          <span className="text-lg font-bold tracking-tight">B</span>
        </div>

        <div className="min-w-0">
          <h1 className="truncate text-[13px] font-bold tracking-[.12em] text-[var(--ink)] sm:text-[15px] sm:tracking-[.16em]">
            {restaurantName ?? "BOMBAY DESK"}
          </h1>

          <p className="mt-0.5 truncate text-[9px] font-semibold tracking-[.14em] text-[var(--muted)] sm:text-[10px] sm:tracking-[.2em]">
            DESK POS · {branchName ?? "MAIN BRANCH"}
          </p>
        </div>
      </div>

      {/* Header actions */}
      <div className="flex shrink-0 items-center gap-2 sm:gap-3">
        <ConnectionBadge status={socketStatus} />

        <button
          type="button"
          onClick={onOpenLive}
          className="inline-flex h-8 items-center gap-2 border border-[var(--border)] bg-[var(--surface)] px-2.5 text-xs font-medium text-[var(--ink-secondary)] transition-colors hover:border-[var(--border-strong)] hover:bg-[var(--surface-hover)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent)] sm:h-9 sm:px-3 sm:text-sm"
        >
          <ClipboardList size={15} />

          <span className="hidden sm:inline">Orders</span>

          {liveCount > 0 && (
            <span className="flex h-5 min-w-5 items-center justify-center bg-[var(--accent)] px-1.5 text-[10px] font-semibold tabular-nums text-[var(--accent-foreground)]">
              {liveCount > 99 ? "99+" : liveCount}
            </span>
          )}
        </button>
      </div>
    </header>
  );
}
