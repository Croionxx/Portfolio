import type React from "react";

export type CameraPreset = "iso" | "front" | "top" | "side";

function buildSpurGearPath(
  cx: number,
  cy: number,
  teeth: number,
  outerR: number,
  innerR: number,
  phaseDeg = 0,
): string {
  const step = (Math.PI * 2) / teeth;
  const phase = (phaseDeg * Math.PI) / 180;
  const points: string[] = [];

  for (let i = 0; i < teeth; i += 1) {
    const base = phase + i * step;
    const a0 = base - step * 0.28;
    const a1 = base - step * 0.14;
    const a2 = base + step * 0.14;
    const a3 = base + step * 0.28;

    const coords: [number, number][] = [
      [cx + Math.cos(a0) * innerR, cy + Math.sin(a0) * innerR],
      [cx + Math.cos(a1) * outerR, cy + Math.sin(a1) * outerR],
      [cx + Math.cos(a2) * outerR, cy + Math.sin(a2) * outerR],
      [cx + Math.cos(a3) * innerR, cy + Math.sin(a3) * innerR],
    ];

    for (const [x, y] of coords) {
      const cmd = points.length === 0 ? "M" : "L";
      points.push(`${cmd} ${x.toFixed(2)} ${y.toFixed(2)}`);
    }
  }

  return `${points.join(" ")} Z`;
}

export const GEAR_A_CENTER = { x: 13, y: 16 };
export const GEAR_B_CENTER = { x: 29.5, y: 16 };
export const GEAR_A_TEETH = 12;
export const GEAR_B_TEETH = 18;

const GEAR_A_PATH = buildSpurGearPath(
  GEAR_A_CENTER.x,
  GEAR_A_CENTER.y,
  GEAR_A_TEETH,
  7.6,
  5.2,
  0,
);
const GEAR_B_PATH = buildSpurGearPath(
  GEAR_B_CENTER.x,
  GEAR_B_CENTER.y,
  GEAR_B_TEETH,
  10.9,
  8.5,
  10,
);

const PRESET_OPTIONS: { id: CameraPreset; label: string }[] = [
  { id: "iso", label: "ISO" },
  { id: "front", label: "FRONT" },
  { id: "top", label: "TOP" },
  { id: "side", label: "SIDE" },
];

export function CadAxisTriad({
  svgRef,
  activePreset,
  onSelectPreset,
}: {
  svgRef: React.RefObject<SVGSVGElement | null>;
  activePreset?: CameraPreset | null;
  onSelectPreset?: (preset: CameraPreset) => void;
}) {
  return (
    <div
      data-cad-triad
      className="absolute right-5 top-4 z-20 hidden flex-col items-end gap-2 md:right-10 md:flex"
    >
      <div
        aria-hidden="true"
        className="pointer-events-none rounded-full border border-hairline bg-surface/95 p-1"
      >
        <svg
          ref={svgRef}
          aria-hidden="true"
          width="80"
          height="80"
          viewBox="0 0 88 88"
          className="block"
        >
          <circle
            cx="44"
            cy="44"
            r="39"
            fill="none"
            stroke="#23262f"
            strokeWidth="1"
            strokeDasharray="2 3"
          />
          <line
            data-triad-line="x"
            x1="44"
            y1="44"
            x2="68"
            y2="44"
            stroke="#f97316"
            strokeWidth="1.5"
            strokeLinecap="round"
          />
          <line
            data-triad-line="y"
            x1="44"
            y1="44"
            x2="44"
            y2="20"
            stroke="#8a91a0"
            strokeWidth="1.5"
            strokeLinecap="round"
          />
          <line
            data-triad-line="z"
            x1="44"
            y1="44"
            x2="30"
            y2="58"
            stroke="#225bff"
            strokeWidth="1.5"
            strokeLinecap="round"
          />
          <circle cx="44" cy="44" r="2" fill="#f2f4f8" />
          <circle data-triad-dot="x" cx="68" cy="44" r="2.2" fill="#f97316" />
          <circle data-triad-dot="y" cx="44" cy="20" r="2.2" fill="#8a91a0" />
          <circle data-triad-dot="z" cx="30" cy="58" r="2.2" fill="#225bff" />
          <text
            data-triad-text="x"
            x="76"
            y="44"
            fill="#f2f4f8"
            fontSize="9"
            fontFamily="monospace"
            textAnchor="middle"
            dominantBaseline="central"
          >
            X
          </text>
          <text
            data-triad-text="y"
            x="44"
            y="12"
            fill="#f2f4f8"
            fontSize="9"
            fontFamily="monospace"
            textAnchor="middle"
            dominantBaseline="central"
          >
            Y
          </text>
          <text
            data-triad-text="z"
            x="23"
            y="65"
            fill="#f2f4f8"
            fontSize="9"
            fontFamily="monospace"
            textAnchor="middle"
            dominantBaseline="central"
          >
            Z
          </text>
        </svg>
      </div>

      {onSelectPreset && (
        <div
          role="group"
          aria-label="3D camera view presets"
          className="flex items-center gap-1 rounded-pill border border-hairline bg-surface/95 p-1"
        >
          {PRESET_OPTIONS.map((opt) => {
            const active = activePreset === opt.id;
            return (
              <button
                key={opt.id}
                type="button"
                aria-pressed={active}
                onClick={() => onSelectPreset(opt.id)}
                className={`rounded-pill px-2 py-0.5 font-mono text-[9px] tracking-wider transition-colors duration-150 ease-hairline ${
                  active
                    ? "bg-cobalt text-ink-primary"
                    : "text-ink-secondary hover:text-ink-primary"
                }`}
              >
                {opt.label}
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}

export function MeshingGearsIcon({
  gearARef,
  gearBRef,
}: {
  gearARef: React.RefObject<SVGGElement | null>;
  gearBRef: React.RefObject<SVGGElement | null>;
}) {
  return (
    <svg
      aria-hidden="true"
      width="42"
      height="28"
      viewBox="0 0 44 32"
      className="shrink-0"
    >
      <g
        ref={gearARef}
        data-gear-a
        transform={`rotate(0.00 ${GEAR_A_CENTER.x} ${GEAR_A_CENTER.y})`}
      >
        <path
          d={GEAR_A_PATH}
          fill="none"
          stroke="#225bff"
          strokeWidth="1"
          strokeLinejoin="round"
        />
        <circle
          cx={GEAR_A_CENTER.x}
          cy={GEAR_A_CENTER.y}
          r="2"
          fill="none"
          stroke="#8a91a0"
          strokeWidth="1"
        />
        <line
          x1={GEAR_A_CENTER.x}
          y1={GEAR_A_CENTER.y - 4.2}
          x2={GEAR_A_CENTER.x}
          y2={GEAR_A_CENTER.y - 2.2}
          stroke="#225bff"
          strokeWidth="1"
        />
      </g>
      <g
        ref={gearBRef}
        data-gear-b
        transform={`rotate(0.00 ${GEAR_B_CENTER.x} ${GEAR_B_CENTER.y})`}
      >
        <path
          d={GEAR_B_PATH}
          fill="none"
          stroke="#8a91a0"
          strokeWidth="1"
          strokeLinejoin="round"
        />
        <circle
          cx={GEAR_B_CENTER.x}
          cy={GEAR_B_CENTER.y}
          r="2.8"
          fill="none"
          stroke="#8a91a0"
          strokeWidth="1"
        />
        <line
          x1={GEAR_B_CENTER.x}
          y1={GEAR_B_CENTER.y - 7.2}
          x2={GEAR_B_CENTER.x}
          y2={GEAR_B_CENTER.y - 3.2}
          stroke="#8a91a0"
          strokeWidth="1"
        />
      </g>
    </svg>
  );
}
