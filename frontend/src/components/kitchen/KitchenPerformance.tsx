"use client";

type Props = { averagePrepTime: number; onTimePercentage: number };

export function KitchenPerformance({ averagePrepTime, onTimePercentage }: Props) {
  return (
    <section className="flex flex-col gap-4 border border-[#dce4de] bg-white px-5 py-4 sm:flex-row sm:items-center sm:justify-between">
      <div>
        <p className="text-xs font-semibold text-[#3b4b42]">Kitchen performance</p>
        <p className="mt-1 text-[10px] text-[#8a958f]">Based on kitchen start → ready timestamps</p>
      </div>
      <div className="flex items-center gap-6">
        <div>
          <p className="text-xl font-semibold text-[#26362d]">{averagePrepTime} min</p>
          <p className="text-[9px] text-[#8d9892]">Average prep time</p>
        </div>
        <div className="h-8 w-px bg-[#e5ebe7]" />
        <div>
          <p className="text-xl font-semibold text-[#28764e]">{onTimePercentage}%</p>
          <p className="text-[9px] text-[#8d9892]">On-time orders</p>
        </div>
      </div>
    </section>
  );
}
