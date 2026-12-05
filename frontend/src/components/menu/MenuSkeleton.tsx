
"use client";

export default function MenuSkeleton() {
  return (
    <div
      aria-hidden="true"
      className="overflow-hidden rounded-xl border border-[#e0e7e2] bg-white shadow-[0_4px_18px_rgba(36,77,59,0.04)]"
    >
      {/* Image and badges */}
      <div className="relative h-44 animate-pulse bg-[#edf1ed]">
        <div className="absolute left-3 top-3 flex gap-2">
          <div className="h-6 w-12 rounded-md bg-white/80" />
          <div className="h-6 w-16 rounded-md bg-white/70" />
        </div>

        <div className="absolute right-3 top-3 h-8 w-8 rounded-lg bg-white/80" />
      </div>

      {/* Item details */}
      <div className="p-3.5">
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0 flex-1">
            <div className="h-3 w-20 animate-pulse rounded bg-[#edf1ed]" />
            <div className="mt-2 h-4 w-3/4 animate-pulse rounded bg-[#edf1ed]" />
          </div>

          <div className="h-5 w-16 animate-pulse rounded bg-[#edf1ed]" />
        </div>

        {/* Description */}
        <div className="mt-3 space-y-2">
          <div className="h-3 w-full animate-pulse rounded bg-[#f0f3f0]" />
          <div className="h-3 w-4/5 animate-pulse rounded bg-[#f0f3f0]" />
        </div>

        {/* Tax and availability */}
        <div className="mt-3 flex items-center justify-between border-t border-[#e0e7e2] pt-3">
          <div className="space-y-1.5">
            <div className="h-2.5 w-8 animate-pulse rounded bg-[#edf1ed]" />
            <div className="h-3 w-10 animate-pulse rounded bg-[#edf1ed]" />
          </div>

          <div className="flex items-center gap-2">
            <div className="h-3 w-16 animate-pulse rounded bg-[#edf1ed]" />
            <div className="h-[22px] w-10 animate-pulse rounded-full bg-[#edf1ed]" />
          </div>
        </div>
      </div>
    </div>
  );
}
