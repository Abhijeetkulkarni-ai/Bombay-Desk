
import Link from "next/link";
import { Plus, RefreshCw } from "lucide-react";

type Props = {
  refreshing: boolean;
  onRefresh: () => void;
  onCreate: () => void;
};

export function TablesHeader({
  refreshing,
  onRefresh,
  onCreate,
}: Props) {
  return (
    <header className="flex flex-col justify-between gap-5 xl:flex-row xl:items-end">
      <div>
        <div className="mb-2 flex items-center gap-2 text-xs font-medium text-[var(--muted)]">
          <Link
            href="/dashboard"
            className="transition hover:text-[var(--accent)]"
          >
            Overview
          </Link>

          <span className="text-[var(--subtle)]">/</span>

          <span className="text-[var(--ink)]">Tables</span>
        </div>

        <h1 className="text-3xl font-semibold tracking-[-0.045em] text-[var(--ink)]">
          Tables
        </h1>

        <p className="app-muted mt-1.5 text-sm">
          Manage your dining floor and table availability.
        </p>
      </div>

      <div className="flex flex-wrap gap-2">
        <button
          type="button"
          onClick={onRefresh}
          disabled={refreshing}
          className="app-button app-button-secondary flex h-10 items-center gap-2 px-4 text-sm disabled:opacity-60"
        >
          <RefreshCw
            size={15}
            className={refreshing ? "animate-spin" : ""}
          />
          Refresh
        </button>

        <button
          type="button"
          onClick={onCreate}
          className="app-button app-button-primary flex h-10 items-center gap-2 px-4 text-sm"
        >
          <Plus size={16} />
          Add table
        </button>
      </div>
    </header>
  );
}
