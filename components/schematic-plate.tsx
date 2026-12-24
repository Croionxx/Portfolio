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
  const isFlightController = index === "03";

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
            <path d="M 32 0 H 0 V 32" stroke="#1b1e26" strokeWidth="1" />
          </pattern>
        </defs>

        <rect width="640" height="400" fill={`url(#${patternId})`} />

        {isFlightController ? (
          <>
            {/* Hardware timer clock bus rail (500 Hz) */}
            <line
              x1="48"
              y1="108"
              x2="592"
              y2="108"
              stroke="#23262f"
              strokeWidth="1"
              strokeDasharray="3 5"
            />
            <text
              x="56"
              y="98"
              fill="#757c8c"
              fontSize="9"
              fontFamily="monospace"
              letterSpacing="1"
            >
              HW TIMER · 500 HZ DETERMINISTIC LOOP (NO RTOS)
            </text>

            {/* Animated signal bus path */}
            <path
              d="M 136 186 H 178 M 290 186 H 332 M 444 186 H 486"
              stroke="#225bff"
              strokeWidth="1.5"
              strokeDasharray="6 6"
              className="signal-flow-line"
            />

            {/* Feedback return loop */}
            <path
              d="M 540 218 V 286 H 234 V 218"
              stroke="#323745"
              strokeWidth="1"
              strokeDasharray="4 5"
            />
            <path
              d="M 540 218 V 286 H 234 V 218"
              stroke="#225bff"
              strokeOpacity="0.6"
              strokeWidth="1"
              strokeDasharray="5 11"
              className="signal-flow-line"
            />
            <text
              x="387"
              y="302"
              fill="#757c8c"
              fontSize="9"
              fontFamily="monospace"
              textAnchor="middle"
              letterSpacing="1"
            >
              GYRO / ACCEL FEEDBACK · α = 0.98
            </text>

            {/* Block 1: MPU6050 IMU */}
            <rect
              x="44"
              y="154"
              width="92"
              height="64"
              rx="4"
              fill="#121418"
              stroke="#323745"
              strokeWidth="1"
            />
            <text
              x="90"
              y="181"
              fill="#f2f4f8"
              fontSize="10"
              fontFamily="monospace"
              textAnchor="middle"
            >
              MPU6050
            </text>
            <text
              x="90"
              y="198"
              fill="#8a91a0"
              fontSize="8.5"
              fontFamily="monospace"
              textAnchor="middle"
            >
              I2C IMU
            </text>

            {/* Block 2: Complementary Filter */}
            <rect
              x="178"
              y="154"
              width="112"
              height="64"
              rx="4"
              fill="#121418"
              stroke="#225bff"
              strokeWidth="1.2"
            />
            <text
              x="234"
              y="181"
              fill="#f2f4f8"
              fontSize="10"
              fontFamily="monospace"
              textAnchor="middle"
            >
              COMP FILTER
            </text>
            <text
              x="234"
              y="198"
              fill="#225bff"
              fontSize="8.5"
              fontFamily="monospace"
              textAnchor="middle"
            >
              α = 0.98
            </text>

            {/* Block 3: Cascade PID */}
            <rect
              x="332"
              y="154"
              width="112"
              height="64"
              rx="4"
              fill="#121418"
              stroke="#225bff"
              strokeWidth="1.2"
            />
            <text
              x="388"
              y="181"
              fill="#f2f4f8"
              fontSize="10"
              fontFamily="monospace"
              textAnchor="middle"
            >
              CASCADE PID
            </text>
            <text
              x="388"
              y="198"
              fill="#8a91a0"
              fontSize="8.5"
              fontFamily="monospace"
              textAnchor="middle"
            >
              ANGLE-P → RATE
            </text>

            {/* Block 4: 4-in-1 ESC */}
            <rect
              x="486"
              y="154"
              width="108"
              height="64"
              rx="4"
              fill="#121418"
              stroke="#323745"
              strokeWidth="1"
            />
            <text
              x="540"
              y="181"
              fill="#f2f4f8"
              fontSize="10"
              fontFamily="monospace"
              textAnchor="middle"
            >
              BLHeli_S 4x
            </text>
            <text
              x="540"
              y="198"
              fill="#8a91a0"
              fontSize="8.5"
              fontFamily="monospace"
              textAnchor="middle"
            >
              1000–2000 µs
            </text>

            {/* Signal nodes */}
            <circle cx="136" cy="186" r="3" fill="#225bff" />
            <circle cx="178" cy="186" r="3" fill="#225bff" />
            <circle cx="290" cy="186" r="3" fill="#225bff" />
            <circle cx="332" cy="186" r="3" fill="#225bff" />
            <circle cx="444" cy="186" r="3" fill="#225bff" />
            <circle cx="486" cy="186" r="3" fill="#225bff" />

            {/* PWM square wave miniature trace at bottom right */}
            <path
              d="M 432 342 H 450 V 326 H 474 V 342 H 498 V 326 H 516 V 342 H 544 V 326 H 572 V 342 H 592"
              stroke="#225bff"
              strokeOpacity="0.8"
              strokeWidth="1.25"
            />
            <text
              x="432"
              y="318"
              fill="#757c8c"
              fontSize="8"
              fontFamily="monospace"
              letterSpacing="1"
            >
              PWM MIXER · CH1–CH4
            </text>
          </>
        ) : (
          <>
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
            <path
              d="M 308 200 H 332 M 320 188 V 212"
              stroke={accentHex}
              strokeWidth="1.25"
            />
            <circle cx="320" cy="200" r="3" fill={accentHex} />
          </>
        )}

        {/* Corner fiducials */}
        <path
          d="M 28 44 V 28 H 44 M 596 28 H 612 V 44 M 28 356 V 372 H 44 M 596 372 H 612 V 356"
          stroke="#757c8c"
          strokeOpacity="0.55"
          strokeWidth="1"
        />
      </svg>

      <div className="pointer-events-none absolute bottom-4 left-4 rounded-pill border border-hairline bg-surface/95 px-2.5 py-1 font-mono text-[10px] tracking-wider text-ink-muted">
        {telemetryLabel}
      </div>
    </div>
  );
}
