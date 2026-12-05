"use client";

function SkeletonBlock({ className = "" }: { className?: string }) {
  return (
    <div
      className={`animate-pulse bg-[#edf1ee] ${className}`}
    />
  );
}

export function OrdersStatsSkeleton() {
  return (
    <div className="grid grid-cols-2 gap-2 sm:gap-3 lg:grid-cols-4">
      {Array.from({ length: 4 }).map((_, index) => (
        <div
          key={index}
          className="min-h-[104px] border border-[#e7ece9] bg-white p-4"
        >
          <SkeletonBlock className="h-2.5 w-20" />
          <SkeletonBlock className="mt-4 h-7 w-12" />
          <SkeletonBlock className="mt-3 h-2 w-24" />
        </div>
      ))}
    </div>
  );
}

export default function OrderLoadingSkeleton() {
  return (
    <div
      className="overflow-hidden border border-[#e1e8e2] bg-white"
      aria-label="Loading orders"
      aria-busy="true"
    >
      <div className="grid grid-cols-5 gap-3 border-b border-[#e7ece9] bg-[#fafcfb] px-3 py-4 sm:px-4">
        {["w-14", "w-16", "w-14", "w-12", "w-14"].map(
          (width, index) => (
            <SkeletonBlock key={index} className={`h-2.5 ${width}`} />
          ),
        )}
      </div>

      {Array.from({ length: 6 }).map((_, index) => (
        <div
          key={index}
          className="grid min-h-[76px] grid-cols-5 items-center gap-3 border-b border-[#eef1ef] px-3 py-4 last:border-0 sm:gap-4 sm:px-4"
        >
          <div className="space-y-2">
            <SkeletonBlock className="h-3 w-16 sm:w-20" />
            <SkeletonBlock className="h-2.5 w-12 sm:w-16" />
          </div>
          <div className="space-y-2">
            <SkeletonBlock className="h-3 w-16 sm:w-24" />
            <SkeletonBlock className="h-2.5 w-12 sm:w-16" />
          </div>
          <SkeletonBlock className="h-5 w-12 sm:w-16" />
          <SkeletonBlock className="h-3 w-10 sm:w-14" />
          <SkeletonBlock className="h-7 w-12 sm:w-20" />
        </div>
      ))}
    </div>
  );
}