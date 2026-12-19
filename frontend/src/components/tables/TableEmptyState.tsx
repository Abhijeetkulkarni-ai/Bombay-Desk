
import { Armchair, Plus } from "lucide-react";

export function TableEmptyState({
  hasTables,
  onCreate,
}: {
  hasTables: boolean;
  onCreate: () => void;
}) {
  return (
    <div className="app-empty mt-5 border border-dashed border-[var(--border-strong)] bg-[var(--surface)] px-6 py-16 text-center">
      <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-[var(--radius-md)] bg-[var(--accent-soft)] text-[var(--accent)]">
        <Armchair size={28} />
      </div>

      <h2 className="mt-5 text-xl font-semibold tracking-[-0.02em] text-[var(--ink)]">
        {hasTables ? "No matching tables" : "No tables yet"}
      </h2>

      <p className="app-muted mx-auto mt-2 max-w-md text-sm leading-6">
        {hasTables
          ? "Try changing your search or status filter."
          : "Create your first restaurant table to start managing your dining floor."}
      </p>

      {!hasTables && (
        <button
          type="button"
          onClick={onCreate}
          className="app-button app-button-primary mt-6 inline-flex h-11 items-center justify-center gap-2 px-5"
        >
          <Plus size={16} />
          Add your first table
        </button>
      )}
    </div>
  );
}
