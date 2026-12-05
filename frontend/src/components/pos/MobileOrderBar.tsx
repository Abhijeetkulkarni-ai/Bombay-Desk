import {
  ChevronRight,
  ReceiptText,
  ShoppingBag,
  Utensils,
} from "lucide-react";
import { money } from "@/lib/pos/utils";

type Props = {
  label: string;
  count: number;
  total: number;
  currency: string;
  liveCount: number;
  onOpenCart: () => void;
  onOpenLive: () => void;
};

export function MobileOrderBar({
  label,
  count,
  total,
  currency,
  liveCount,
  onOpenCart,
  onOpenLive,
}: Props) {
  const tab =
    "relative flex h-14 flex-1 flex-col items-center justify-center gap-1 text-[11px] font-semibold text-[#737c6c] transition-colors active:bg-[#f1f4ed]";

  return (
    <div className="lg:hidden">
      {/* Floating bill action */}
      <div className="fixed inset-x-3 bottom-[72px] z-30">
        <button
          type="button"
          onClick={onOpenCart}
          className="flex h-[58px] w-full items-center justify-between border border-[#456738] bg-[#527642] px-4 text-white shadow-lg shadow-[#344b2c]/15 transition-colors hover:bg-[#466a38] active:bg-[#405f32] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#73965b]"
        >
          <span className="flex min-w-0 items-center gap-3 text-left">
            <span className="flex h-9 w-9 shrink-0 items-center justify-center border border-white/20 bg-white/10">
              <ShoppingBag size={17} />
            </span>

            <span className="min-w-0">
              <span className="block truncate text-sm font-semibold leading-tight">
                {label}
              </span>
              <span className="mt-1 block text-[11px] text-white/75 tabular-nums">
                {count > 0
                  ? `${count} items · ${money(total, currency)}`
                  : "No items yet"}
              </span>
            </span>
          </span>

          <span className="flex shrink-0 items-center gap-1 text-xs font-semibold">
            View bill
            <ChevronRight size={16} />
          </span>
        </button>
      </div>

      {/* Bottom navigation */}
      <nav
        aria-label="POS navigation"
        className="fixed inset-x-0 bottom-0 z-30 flex border-t border-[#e9ece5] bg-[#fffefa] pb-[env(safe-area-inset-bottom)]"
      >
        <button
          type="button"
          className={tab}
          onClick={() =>
            document
              .getElementById("pos-menu")
              ?.scrollIntoView({ behavior: "smooth", block: "start" })
          }
        >
          <Utensils size={18} strokeWidth={1.8} />
          <span>Menu</span>
        </button>

        <button
          type="button"
          className={tab}
          onClick={onOpenLive}
        >
          <span className="relative">
            <ReceiptText size={18} strokeWidth={1.8} />
            {liveCount > 0 && (
              <span className="absolute -right-3 -top-2 flex h-4 min-w-4 items-center justify-center bg-[#527642] px-1 text-[9px] font-bold text-white">
                {liveCount > 9 ? "9+" : liveCount}
              </span>
            )}
          </span>
          
          <span>Orders</span>
        </button>

        <button
          type="button"
          className={tab}
          onClick={onOpenCart}
        >
          <ShoppingBag size={18} strokeWidth={1.8} />
          <span>Bill</span>
        </button>
      </nav>
    </div>
  );
}