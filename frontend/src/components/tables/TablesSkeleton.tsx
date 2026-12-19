
import type { CSSProperties } from "react";

/** Placeholder block. The parent supplies the pulse animation. */
function Bone({
  className = "",
  style,
}: {
  className?: string;
  style?: CSSProperties;
}) {
  return (
    <div
      aria-hidden
      className={`bg-[var(--surface-hover)] ${className}`}
      style={style}
    />
  );
}

// Rough positions (in %) so the canvas looks like a real floor while loading.
const TABLE_BONES = [
  { x: 6, y: 10, w: 14, h: 20, round: false },
  { x: 28, y: 8, w: 14, h: 20, round: true },
  { x: 52, y: 12, w: 18, h: 18, round: false },
  { x: 78, y: 10, w: 14, h: 20, round: true },
  { x: 8, y: 52, w: 16, h: 22, round: false },
  { x: 34, y: 56, w: 14, h: 20, round: true },
  { x: 58, y: 52, w: 14, h: 20, round: false },
  { x: 80, y: 56, w: 12, h: 18, round: true },
];

export function TablesSkeleton() {
  return (
    <main
      role="status"
      aria-busy="true"
      aria-live="polite"
      className="min-h-screen w-full min-w-0 bg-[var(--bg)] text-[var(--ink)]"
    >
      <span className="sr-only">Loading tables…</span>

      <div className="w-full min-w-0 animate-pulse px-4 py-5 motion-reduce:animate-none sm:px-6 lg:px-8">
        {/* Header */}
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="space-y-2.5">
            <Bone className="h-7 w-44" />
            <Bone className="h-3.5 w-72 max-w-full" />
          </div>

          <div className="flex gap-2">
            <Bone className="h-11 w-28" />
            <Bone className="h-11 w-36 !bg-[var(--accent-soft)]" />
          </div>
        </div>

        {/* Stats */}
        <div className="mt-6 grid grid-cols-2 gap-3 md:grid-cols-3 xl:grid-cols-5">
          {Array.from({ length: 5 }, (_, i) => (
            <div
              key={i}
              className="app-card p-4"
            >
              <div className="flex items-center justify-between">
                <Bone className="h-3 w-16" />
                <Bone className="h-8 w-8" />
              </div>
              <Bone className="mt-4 h-7 w-12" />
              <Bone className="mt-2 h-3 w-24" />
            </div>
          ))}
        </div>

        {/* Toolbar */}
        <div className="mt-5 flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
          <Bone className="h-11 w-full lg:max-w-sm" />

          <div className="flex gap-2 overflow-hidden">
            {[72, 88, 80, 84, 96].map((w, i) => (
              <Bone
                key={i}
                className="h-9 shrink-0"
                style={{ width: w }}
              />
            ))}
          </div>
        </div>

        {/* Workspace heading */}
        <div className="mt-7 flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
          <div className="space-y-2.5">
            <Bone className="h-6 w-36" />
            <Bone className="h-3.5 w-52" />
          </div>

          <div className="flex gap-2">
            <Bone className="h-11 w-52" />
            <Bone className="h-11 w-32" />
          </div>
        </div>

        <div className="mt-4 flex items-center justify-between border-y border-[var(--border)] py-3.5">
          <Bone className="h-3 w-56" />
          <Bone className="hidden h-3 w-44 sm:block" />
        </div>

        {/* Floor plan card */}
        <div className="app-card mt-5 p-4 sm:p-5">
          <div className="mb-4 flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
            <div className="space-y-2.5">
              <Bone className="h-5 w-36" />
              <Bone className="h-3 w-64 max-w-full" />
            </div>

            <div className="flex flex-wrap gap-3">
              {[56, 64, 60, 56, 76].map((w, i) => (
                <Bone
                  key={i}
                  className="h-3"
                  style={{ width: w }}
                />
              ))}
            </div>
          </div>

          <div
            className="relative h-[calc(100dvh-460px)] min-h-[420px] w-full overflow-hidden border border-[var(--border)] bg-[var(--surface)]"
            style={{
              backgroundImage:
                "linear-gradient(to right, var(--border) 1px, transparent 1px), linear-gradient(to bottom, var(--border) 1px, transparent 1px)",
              backgroundSize: "28px 28px",
            }}
          >
            {/* Walls */}
            <Bone className="absolute left-0 top-0 h-2 w-full !bg-[var(--border-strong)]" />
            <Bone className="absolute left-[44%] top-[38%] h-2 w-[18%] !bg-[var(--border-strong)]" />

            {TABLE_BONES.map((t, i) => (
              <Bone
                key={i}
                className={`absolute border border-[var(--border)] ${
                  t.round ? "rounded-full" : "rounded-md"
                }`}
                style={{
                  left: `${t.x}%`,
                  top: `${t.y}%`,
                  width: `${t.w}%`,
                  height: `${t.h}%`,
                  minWidth: 84,
                  minHeight: 80,
                }}
              />
            ))}
          </div>

          <div className="mt-4 flex items-center justify-between">
            <Bone className="h-3 w-48" />
            <Bone className="h-3 w-56" />
          </div>
        </div>
      </div>
    </main>
  );
}
