import type { ProjectCategory } from "@/lib/projects";

type SchematicPlateProps = {
  index: string;
  category: ProjectCategory;
  telemetryLabel: string;
};

export function SchematicPlate({
  index,
  category,
  telemetryLabel,
}: SchematicPlateProps) {
  const isThermal = category === "THERMAL / CFD";
  const accentHex = isThermal ? "#f97316" : "#225bff";
  const patternId = `schematic-grid-${index}`;

  return (
    <div className="relative h-full w-full overflow-hidden bg-viewport select-none">
      <svg
        aria-hidden="true"
        className="h-full w-full"
        viewBox="0 0 640 400"
        preserveAspectRatio="xMidYMid slice"
        fill="none"
      >
        <defs>
          <pattern
            id={patternId}
            width="32"
            height="32"
            patternUnits="userSpaceOnUse"
          >
            <path d="M 32 0 H 0 V 32" stroke="#23262f" strokeWidth="1" />
          </pattern>
        </defs>

        <rect width="640" height="400" fill={`url(#${patternId})`} />

        {/* Parametric axis datum lines */}
        <line
          x1="48"
          y1="200"
          x2="592"
          y2="200"
          stroke="#2e3340"
          strokeWidth="1"
          strokeDasharray="4 6"
        />
        <line
          x1="320"
          y1="36"
          x2="320"
          y2="364"
          stroke="#2e3340"
          strokeWidth="1"
          strokeDasharray="4 6"
        />

        {/* Concentric datum reference */}
        <circle
          cx="320"
          cy="200"
          r="96"
          stroke="#2e3340"
          strokeWidth="1"
        />
        <circle
          cx="320"
          cy="200"
          r="56"
          stroke={accentHex}
          strokeOpacity="0.6"
          strokeWidth="1"
          strokeDasharray="3 4"
        />
        <rect
          x="208"
          y="128"
          width="224"
          height="144"
          stroke="#2e3340"
          strokeWidth="1"
        />

        {/* Center target ticks */}
        <path
          d="M 308 200 H 332 M 320 188 V 212"
          stroke={accentHex}
          strokeWidth="1.25"
        />
        <circle cx="320" cy="200" r="3" fill={accentHex} />

        {/* Corner fiducials */}
        <path
          d="M 64 76 V 60 H 80 M 560 60 H 576 V 76 M 64 324 V 340 H 80 M 560 340 H 576 V 324"
          stroke="#757c8c"
          strokeOpacity="0.65"
          strokeWidth="1"
        />
      </svg>

      <div className="pointer-events-none absolute left-4 top-4 inline-flex items-center gap-2 rounded-pill border border-hairline bg-surface px-2.5 py-1 font-mono text-[10px] tracking-wider text-ink-secondary">
        <span
          aria-hidden="true"
          className={`h-1.5 w-1.5 rounded-full ${
            isThermal ? "bg-thermal" : "bg-cobalt"
          }`}
        />
        <span>SCHEMATIC</span>
      </div>

      <div className="pointer-events-none absolute bottom-4 left-4 rounded-pill border border-hairline bg-surface px-2.5 py-1 font-mono text-[10px] tracking-wider text-ink-muted">
        {telemetryLabel}
      </div>
    </div>
  );
}
