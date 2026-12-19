"use client";

import { useState } from "react";

import { HOURS } from "@/lib/dashboard/demo-data";
import { money } from "@/lib/dashboard/derive";

export function RevenueChart({ values }: { values: number[] }) {
  const [active, setActive] = useState<number | null>(null);

  const width = 660;
  const height = 164;
  const max = Math.max(1, ...values) * 1.15;

  const points = values.map((value, index) => ({
    x: 12 + (index / Math.max(1, values.length - 1)) * (width - 24),
    y: height - 12 - (value / max) * (height - 32),
    value,
  }));

  const line = points.map((p) => `${p.x},${p.y}`).join(" ");
  const tip = active !== null ? points[active] : null;

  return (
    <div className="relative mt-5">
      {tip && active !== null && (
        <div
          className="pointer-events-none absolute z-10 rounded-lg border border-[var(--border)] bg-[var(--surface-raised)] px-3 py-2 text-xs"
          style={{
            left: `${(tip.x / width) * 100}%`,
            top: 0,
            transform: "translateX(-50%)",
          }}
        >
          <div className="font-semibold tabular-nums">{money(tip.value)}</div>
          <div className="mt-1 text-[var(--muted)]">{HOURS[active]}:00</div>
        </div>
      )}

      <svg
        viewBox={`0 0 ${width} ${height}`}
        className="h-[155px] w-full overflow-visible"
        role="img"
        aria-label="Hourly revenue chart"
      >
        {[0, 1, 2, 3].map((i) => (
          <line
            key={i}
            x1="0"
            y1={15 + i * 42}
            x2={width}
            y2={15 + i * 42}
            stroke="var(--border)"
            strokeWidth="1"
            strokeDasharray="3 5"
          />
        ))}

        <polyline
          points={line}
          fill="none"
          stroke="var(--accent)"
          strokeWidth="3"
          strokeLinecap="round"
          strokeLinejoin="round"
        />

        {points.map((p, i) => (
          <g key={i}>
            <circle
              cx={p.x}
              cy={p.y}
              r={active === i ? 6 : 4}
              fill="var(--accent)"
              stroke="var(--surface)"
              strokeWidth="2"
            />
            <circle
              cx={p.x}
              cy={p.y}
              r="13"
              fill="transparent"
              onMouseEnter={() => setActive(i)}
              onMouseLeave={() => setActive(null)}
              onFocus={() => setActive(i)}
              onBlur={() => setActive(null)}
              tabIndex={0}
              role="button"
              aria-label={`${HOURS[i]}:00 revenue ${p.value} rupees`}
            />
          </g>
        ))}
      </svg>

      <div className="flex justify-between text-[10px] tabular-nums text-[var(--muted)]">
        {["12:00", "14:00", "16:00", "18:00", "20:00", "22:00", "23:00"].map(
          (t) => (
            <span key={t}>{t}</span>
          ),
        )}
      </div>
    </div>
  );
}
