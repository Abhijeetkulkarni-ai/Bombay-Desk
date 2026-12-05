
import { ClipboardList } from "lucide-react";
import type { SocketStatus } from "@/lib/pos/types";

const STATUS = {
  connected: {
    dot: "bg-emerald-500",
    text: "Online",
  },
  connecting: {
    dot: "bg-amber-500 animate-pulse",
    text: "Connecting",
  },
  disconnected: {
    dot: "bg-rose-500",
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
      className="inline-flex h-8 items-center gap-2 border border-[#e5e9df] bg-white px-2.5 text-[11px] font-medium text-[#344331] sm:h-9 sm:px-3 sm:text-xs"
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
    <header className="flex h-[64px] shrink-0 items-center justify-between gap-3 border-b border-[#eceee8] bg-white px-3 sm:h-[68px] sm:px-5 lg:px-7">
      {/* Restaurant identity */}
      <div className="flex min-w-0 items-center gap-3 sm:gap-3.5">
        <div className="flex h-9 w-9 shrink-0 items-center justify-center border border-[#dfe8d8] bg-[#edf2e8] text-[#45663b] sm:h-10 sm:w-10">
          <span className="text-lg font-bold tracking-tight">B</span>
        </div>

        <div className="min-w-0">
          <h1 className="truncate text-[13px] font-bold tracking-[.12em] text-[#20241f] sm:text-[15px] sm:tracking-[.16em]">
            {restaurantName ?? "BOMBAY DESK"}
          </h1>

          <p className="mt-0.5 truncate text-[9px] font-semibold tracking-[.14em] text-[#858b80] sm:text-[10px] sm:tracking-[.2em]">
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
          className="inline-flex h-8 items-center gap-2 border border-[#e8ebe3] bg-white px-2.5 text-xs font-medium text-[#30372e] transition-colors hover:border-[#cbd7c1] hover:bg-[#f5f7f1] sm:h-9 sm:px-3 sm:text-sm"
        >
          <ClipboardList size={15} />

          <span className="hidden sm:inline">Orders</span>

          {liveCount > 0 && (
            <span className="flex h-5 min-w-5 items-center justify-center bg-[#527642] px-1.5 text-[10px] font-semibold tabular-nums text-white">
              {liveCount > 99 ? "99+" : liveCount}
            </span>
          )}
        </button>
      </div>
    </header>
  );
}
