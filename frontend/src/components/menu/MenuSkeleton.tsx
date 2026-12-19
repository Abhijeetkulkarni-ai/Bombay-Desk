
"use client";

export default function MenuSkeleton() {
  return (
    <div
      aria-hidden="true"
      className="app-card min-w-0 overflow-hidden shadow-sm"
    >
      <div className="relative h-28 animate-pulse bg-[var(--surface-hover)] sm:h-32 lg:h-36 2xl:h-40">
        <div className="absolute left-2 top-2 flex gap-1">
          <div className="h-5 w-10 rounded bg-[var(--surface-raised)] opacity-80" />
          <div className="h-5 w-12 rounded bg-[var(--surface-raised)] opacity-70" />
        </div>

        <div className="absolute right-2 top-2 h-7 w-7 rounded-md bg-[var(--surface-raised)] opacity-80" />
      </div>

      <div className="p-2 sm:p-2.5 xl:p-3">
        <div className="flex items-start justify-between gap-1.5">
          <div className="min-w-0 flex-1">
            <div className="h-2.5 w-14 animate-pulse rounded bg-[var(--surface-hover)]" />
            <div className="mt-2 h-3 w-3/4 animate-pulse rounded bg-[var(--surface-hover)]" />
          </div>

          <div className="h-4 w-12 animate-pulse rounded bg-[var(--surface-hover)]" />
        </div>

        <div className="mt-2 space-y-1.5">
          <div className="h-2.5 w-full animate-pulse rounded bg-[var(--surface-hover)]" />
          <div className="h-2.5 w-4/5 animate-pulse rounded bg-[var(--surface-hover)]" />
        </div>

        <div className="mt-2 flex items-center justify-between border-t border-[var(--border)] pt-2">
          <div className="space-y-1.5">
            <div className="h-2 w-7 animate-pulse rounded bg-[var(--surface-hover)]" />
            <div className="h-2.5 w-9 animate-pulse rounded bg-[var(--surface-hover)]" />
          </div>

          <div className="flex items-center gap-1.5">
            <div className="h-2.5 w-12 animate-pulse rounded bg-[var(--surface-hover)]" />
            <div className="h-5 w-9 animate-pulse rounded-full bg-[var(--surface-hover)]" />
          </div>
        </div>
      </div>
    </div>
  );
}
