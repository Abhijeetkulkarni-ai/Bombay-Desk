import type { CSSProperties } from "react";
import type { FloorTableShape } from "@/lib/tables/types";

/**
 * Top-down "real shape" drawings for floor objects and tables.
 * Everything is drawn inside the object's own box, so move / resize / rotate keep working.
 */

const ns = { vectorEffect: "non-scaling-stroke" } as const;
const stretch = { viewBox: "0 0 100 100", preserveAspectRatio: "none", className: "absolute inset-0 h-full w-full" } as const;
const fit = (h: number) => ({ viewBox: `0 0 100 ${h}`, preserveAspectRatio: "xMidYMid meet", className: "absolute inset-0 h-full w-full" }) as const;

function Door({ leaf, tint }: { leaf: string; tint: string }) {
  return (
    <svg {...stretch} aria-hidden>
      {/* swing area */}
      <path d="M6 94 L6 6 A88 88 0 0 0 94 94 Z" fill={tint} stroke={leaf} strokeWidth="1" strokeDasharray="3 3" {...ns} />
      {/* open door leaf */}
      <line x1="6" y1="94" x2="6" y2="6" stroke={leaf} strokeWidth="3.5" strokeLinecap="round" {...ns} />
      {/* jambs */}
      <rect x="0" y="86" width="8" height="14" fill={leaf} />
      <rect x="92" y="86" width="8" height="14" fill={leaf} />
    </svg>
  );
}

function Window() {
  return (
    <svg {...stretch} aria-hidden>
      <rect x="0" y="0" width="100" height="100" fill="#d6ebee" stroke="#7fa6ab" strokeWidth="1.5" {...ns} />
      <rect x="3" y="22" width="94" height="56" fill="#eef8f9" stroke="#9bbfc3" strokeWidth="1" {...ns} />
      <line x1="50" y1="22" x2="50" y2="78" stroke="#7fa6ab" strokeWidth="1" {...ns} />
    </svg>
  );
}

function Wall() {
  return (
    <div
      aria-hidden
      className="absolute inset-0"
      style={{
        background: "#b99b7a",
        backgroundImage:
          "repeating-linear-gradient(90deg, rgba(90,62,35,.35) 0 1px, transparent 1px 16px), repeating-linear-gradient(0deg, rgba(90,62,35,.28) 0 1px, transparent 1px 6px)",
        boxShadow: "inset 0 0 0 1px #967653",
      }}
    />
  );
}

function Sofa() {
  return (
    <svg {...fit(60)} aria-hidden>
      {/* backrest */}
      <rect x="2" y="4" width="96" height="16" rx="6" fill="#9c7650" stroke="#7d5b3a" strokeWidth="1" {...ns} />
      {/* arms */}
      <rect x="2" y="12" width="12" height="44" rx="5" fill="#a97f55" stroke="#7d5b3a" strokeWidth="1" {...ns} />
      <rect x="86" y="12" width="12" height="44" rx="5" fill="#a97f55" stroke="#7d5b3a" strokeWidth="1" {...ns} />
      {/* seat cushions */}
      {[16, 39, 62].map((x) => (
        <rect key={x} x={x} y="22" width="22" height="32" rx="4" fill="#c49a6c" stroke="#8a6540" strokeWidth="1" {...ns} />
      ))}
    </svg>
  );
}

function Kitchen() {
  const line = { stroke: "#b9c8bb", strokeWidth: 1, ...ns };
  return (
    <>
      <div aria-hidden className="absolute inset-0 border border-dashed border-[#b9c8bb] bg-[#f3f6f2]" />
      <svg {...fit(70)} aria-hidden>
        {/* back counter */}
        <rect x="2" y="2" width="96" height="18" fill="#dfe6e0" {...line} />
        {/* sink */}
        <rect x="8" y="5" width="22" height="12" rx="2" fill="#fff" {...line} />
        <circle cx="19" cy="11" r="1.8" fill="#8fa196" />
        {/* stove with burners */}
        <rect x="40" y="4" width="28" height="14" rx="1.5" fill="#cfd8d1" {...line} />
        {[[47, 8], [61, 8], [47, 14], [61, 14]].map(([cx, cy]) => (
          <circle key={`${cx}${cy}`} cx={cx} cy={cy} r="2.6" fill="#6b7a70" />
        ))}
        {/* fridge */}
        <rect x="78" y="4" width="16" height="14" rx="1.5" fill="#eef2ee" {...line} />
        <line x1="78" y1="11" x2="94" y2="11" {...line} />
        {/* island */}
        <rect x="22" y="38" width="56" height="20" rx="3" fill="#e6dccb" stroke="#b9a58a" strokeWidth="1" {...ns} />
      </svg>
    </>
  );
}

function Column() {
  return (
    <svg {...fit(100)} aria-hidden>
      <circle cx="50" cy="50" r="44" fill="#d5c8b5" stroke="#a99a83" strokeWidth="2" {...ns} />
      <circle cx="50" cy="50" r="28" fill="#e4dac9" stroke="#a99a83" strokeWidth="1" {...ns} />
    </svg>
  );
}

function Counter() {
  return (
    <svg {...stretch} aria-hidden>
      <rect x="0" y="0" width="100" height="100" rx="4" fill="#b58a62" stroke="#98704c" strokeWidth="1.5" {...ns} />
      <rect x="3" y="14" width="94" height="72" rx="3" fill="#c9a07a" stroke="#98704c" strokeWidth="1" {...ns} />
    </svg>
  );
}

function Booth() {
  return (
    <svg {...stretch} aria-hidden>
      <path d="M0 0 H100 V100 H88 V16 H12 V100 H0 Z" fill="#a9754d" stroke="#805638" strokeWidth="1.5" {...ns} />
      <rect x="22" y="40" width="56" height="30" rx="3" fill="#e9dcc8" stroke="#b9a58a" strokeWidth="1" {...ns} />
    </svg>
  );
}

function Chair() {
  return (
    <svg {...fit(100)} aria-hidden>
      <rect x="18" y="12" width="64" height="16" rx="5" fill="#9c7650" stroke="#7d5b3a" strokeWidth="1.5" {...ns} />
      <rect x="22" y="32" width="56" height="52" rx="7" fill="#c49a6c" stroke="#8a6540" strokeWidth="1.5" {...ns} />
    </svg>
  );
}

const LABELLED = new Set(["kitchen", "restroom", "service_station"]);

export function FloorObjectShape({ type, label }: { type: string; label: string }) {
  let shape;
  switch (type) {
    case "wall":
    case "partition":
      shape = <Wall />; break;
    case "door":
    case "entrance":
      shape = <Door leaf="#805638" tint="rgba(161,111,74,.14)" />; break;
    case "emergency_exit":
      shape = <Door leaf="#2f7a4d" tint="rgba(47,122,77,.14)" />; break;
    case "window":
      shape = <Window />; break;
    case "sofa":
      shape = <Sofa />; break;
    case "kitchen":
      shape = <Kitchen />; break;
    case "column":
      shape = <Column />; break;
    case "counter":
    case "bar":
      shape = <Counter />; break;
    case "booth":
      shape = <Booth />; break;
    case "chair":
      shape = <Chair />; break;
    default:
      shape = <div aria-hidden className="absolute inset-0 border border-[#c5d1c7] bg-[#e5ebe5]" />;
  }

  const showLabel = LABELLED.has(type) || !["wall","partition","door","entrance","emergency_exit","window","sofa","column","counter","bar","booth","chair"].includes(type);

  return (
    <>
      {shape}
      {showLabel && (
        <span className="pointer-events-none absolute inset-x-0 bottom-1 truncate px-1 text-center text-[10px] font-semibold capitalize text-[#43564b]">
          {label}
        </span>
      )}
    </>
  );
}

/* ---------------- table chairs ---------------- */

const CHAIR_FILL = "#e7dccb";
const CHAIR_BORDER = "#b9a58a";

function chairSides(shape: FloorTableShape, n: number) {
  // [top, bottom, left, right]
  if (shape === "rectangle") {
    const ends = n >= 6 ? 1 : 0;
    const rest = n - ends * 2;
    const top = Math.ceil(rest / 2);
    return [top, rest - top, ends, ends];
  }
  const sides = [0, 0, 0, 0];
  for (let i = 0; i < n; i++) sides[i % 4]++;
  return sides;
}

/** Chairs placed around the table top. Parent must be `relative` with ~12px padding for the chairs. */
export function TableChairs({ shape, capacity }: { shape: FloorTableShape; capacity: number }) {
  const n = Math.max(0, Math.min(12, Math.round(capacity || 0)));
  if (!n) return null;

  const base: CSSProperties = { position: "absolute", background: CHAIR_FILL, border: `1px solid ${CHAIR_BORDER}` };

  if (shape === "round") {
    return (
      <>
        {Array.from({ length: n }, (_, i) => {
          const a = (i / n) * 2 * Math.PI - Math.PI / 2;
          return (
            <span
              key={i}
              aria-hidden
              style={{
                ...base,
                width: 14,
                height: 14,
                borderRadius: 999,
                left: `${50 + 47 * Math.cos(a)}%`,
                top: `${50 + 47 * Math.sin(a)}%`,
                transform: "translate(-50%, -50%)",
              }}
            />
          );
        })}
      </>
    );
  }

  const [top, bottom, left, right] = chairSides(shape, n);
  const row = (count: number, pos: "top" | "bottom") =>
    Array.from({ length: count }, (_, k) => (
      <span
        key={`${pos}${k}`}
        aria-hidden
        style={{ ...base, width: 20, height: 11, borderRadius: 4, left: `${((k + 1) / (count + 1)) * 100}%`, [pos]: 1, transform: "translateX(-50%)" }}
      />
    ));
  const col = (count: number, pos: "left" | "right") =>
    Array.from({ length: count }, (_, k) => (
      <span
        key={`${pos}${k}`}
        aria-hidden
        style={{ ...base, width: 11, height: 20, borderRadius: 4, top: `${((k + 1) / (count + 1)) * 100}%`, [pos]: 1, transform: "translateY(-50%)" }}
      />
    ));

  return (
    <>
      {row(top, "top")}
      {row(bottom, "bottom")}
      {col(left, "left")}
      {col(right, "right")}
    </>
  );
}