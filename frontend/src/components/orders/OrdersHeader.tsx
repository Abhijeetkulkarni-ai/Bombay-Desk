
import Link from "next/link";
import { RefreshCw, ShoppingBag, ChevronRight } from "lucide-react";

type OrdersHeaderProps = {
  refreshing: boolean;
  onTakeOrder: () => void;
};

export default function OrdersHeader({
  refreshing,
  onTakeOrder,
}: OrdersHeaderProps) {
  return (
    <header className="flex items-center justify-between gap-4">
      <div className="min-w-0">
        {/* Breadcrumb */}
        <nav className="hidden items-center gap-2 text-[11px] font-medium text-[#89958f] sm:flex">
          <Link
            href="/dashboard"
            className="transition-colors hover:text-[#176b45]"
          >
            Overview
          </Link>

          <ChevronRight size={12} />

          <span className="text-[#23342b]">Orders</span>
        </nav>

        {/* Title */}
        <div className="flex items-center gap-2 sm:mt-1">
          <h1 className="text-[27px] font-semibold tracking-tight text-[#15221b] sm:text-[34px]">
            Orders
          </h1>

          {refreshing && (
            <RefreshCw
              size={15}
              className="animate-spin text-[#718079]"
              aria-label="Refreshing orders"
            />
          )}
        </div>

        <p className="mt-0.5 text-xs text-[#7b8981] sm:text-sm">
          Live restaurant orders at a glance.
        </p>
      </div>

      {/* Take order action */}
      <button
        type="button"
        onClick={onTakeOrder}
        aria-label="Take order"
        className="flex h-10 shrink-0 items-center justify-center gap-2 bg-[#173f2d] px-3 text-xs font-semibold text-white shadow-sm transition hover:bg-[#123524] active:bg-[#0e2d1e] sm:px-4 sm:text-sm"
      >
        <ShoppingBag size={15} />
        <span className="hidden sm:inline">Take order</span>
        <span className="sm:hidden">New</span>
      </button>
    </header>
  );
}
