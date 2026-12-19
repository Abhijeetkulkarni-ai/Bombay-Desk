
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
        <nav className="app-muted hidden items-center gap-2 text-[11px] font-medium sm:flex">
          <Link
            href="/dashboard"
            className="transition-colors hover:text-[var(--accent)]"
          >
            Overview
          </Link>

          <ChevronRight size={12} />

          <span className="text-[var(--ink)]">Orders</span>
        </nav>

        {/* Title */}
        <div className="flex items-center gap-2 sm:mt-1">
          <h1 className="app-page-title text-[27px] sm:text-[34px]">
            Orders
          </h1>

          {refreshing && (
            <RefreshCw
              size={15}
              className="animate-spin text-[var(--muted)]"
              aria-label="Refreshing orders"
            />
          )}
        </div>

        <p className="app-page-description mt-0.5 text-xs sm:text-sm">
          Live restaurant orders at a glance.
        </p>
      </div>

      {/* Take order action */}
      <button
        type="button"
        onClick={onTakeOrder}
        aria-label="Take order"
        className="app-button app-button-primary flex h-10 shrink-0 items-center justify-center gap-2 px-3 text-xs shadow-sm sm:px-4 sm:text-sm"
      >
        <ShoppingBag size={15} />
        <span className="hidden sm:inline">Take order</span>
        <span className="sm:hidden">New</span>
      </button>
    </header>
  );
}
