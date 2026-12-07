"use client";

import { useEffect, useRef, useState } from "react";
import type { ProjectCategory } from "@/lib/projects";

// Hex-packed 4x6 cell coordinates for LPBF interstitial cold plate
const BTMS_ROWS = 4;
const BTMS_COLS = 6;
const BTMS_CELLS: { cx: number; cy: number; row: number; col: number }[] = [];
for (let r = 0; r < BTMS_ROWS; r += 1) {
  for (let c = 0; c < BTMS_COLS; c += 1) {
    BTMS_CELLS.push({
      cx: 152 + c * 62 + (r % 2 === 1 ? 31 : 0),
      cy: 114 + r * 54,
      row: r,
      col: c,
    });
  }
}

// Serpentine interstitial flow path segments
const COOLANT_WAYPOINTS: [number, number][] = [
  [84, 141],
  [504, 141],
  [504, 195],
  [124, 195],
  [124, 249],
  [556, 249],
];

function samplePolyline(
  points: [number, number][],
  t: number,
): { x: number; y: number } {
  const segLengths: number[] = [];
  let total = 0;
  for (let i = 0; i < points.length - 1; i += 1) {
    const dx = points[i + 1][0] - points[i][0];
    const dy = points[i + 1][1] - points[i][1];
    const len = Math.hypot(dx, dy);
    segLengths.push(len);
    total += len;
  }
  const target = (((t % 1) + 1) % 1) * total;
  let acc = 0;
  for (let i = 0; i < segLengths.length; i += 1) {
    const len = segLengths[i];
    if (acc + len >= target) {
      const local = (target - acc) / len;
      return {
        x: points[i][0] + (points[i + 1][0] - points[i][0]) * local,
        y: points[i][1] + (points[i + 1][1] - points[i][1]) * local,
      };
    }
    acc += len;
  }
  const last = points[points.length - 1];
  return { x: last[0], y: last[1] };
}

function buildGearToothPath(
  cx: number,
  cy: number,
  teeth: number,
  outerR: number,
  innerR: number,
  phaseDeg = 0,
): string {
  const step = (Math.PI * 2) / teeth;
  const phase = (phaseDeg * Math.PI) / 180;
  const cmds: string[] = [];
  for (let i = 0; i < teeth; i += 1) {
    const base = phase + i * step;
    const angles = [
      base - step * 0.28,
      base - step * 0.14,
      base + step * 0.14,
      base + step * 0.28,
    ];
    const radii = [innerR, outerR, outerR, innerR];
    for (let k = 0; k < 4; k += 1) {
      const x = cx + Math.cos(angles[k]) * radii[k];
      const y = cy + Math.sin(angles[k]) * radii[k];
      cmds.push(
        `${cmds.length === 0 ? "M" : "L"} ${x.toFixed(2)} ${y.toFixed(2)}`,
      );
    }
  }
  return `${cmds.join(" ")} Z`;
}

const HUB_GEAR_PATH = buildGearToothPath(168, 204, 16, 86, 76, 0);
const DRIVE_GEAR_PATH = buildGearToothPath(302, 204, 12, 65, 55, 15);

// 5-node coupled solver wireframe geometry for THE 500-GRAM BET
const SOLVER_VERTICES: [number, number, number][] = [
  [0, -1.05, 0], // top apex
  [1.0, 0, 0],
  [0, 0, 1.0],
  [-1.0, 0, 0],
  [0, 0, -1.0],
  [0, 1.05, 0], // bottom apex
  [0.58, -0.45, 0.58],
  [-0.58, 0.45, -0.58],
];

const SOLVER_EDGES: [number, number][] = [
  [0, 1],
  [0, 2],
  [0, 3],
  [0, 4],
  [5, 1],
  [5, 2],
  [5, 3],
  [5, 4],
  [1, 2],
  [2, 3],
  [3, 4],
  [4, 1],
  [0, 6],
  [1, 6],
  [2, 6],
  [5, 7],
  [3, 7],
  [4, 7],
];

function projectSolverVertices(angleRad: number): [number, number][] {
  const cosY = Math.cos(angleRad);
  const sinY = Math.sin(angleRad);
  const tilt = 0.46;
  const cosX = Math.cos(tilt);
  const sinX = Math.sin(tilt);
  const scale = 112;
  const cx = 320;
  const cy = 196;

  return SOLVER_VERTICES.map(([vx, vy, vz]) => {
    const rx = vx * cosY - vz * sinY;
    const rz = vx * sinY + vz * cosY;
    const ry = vy * cosX - rz * sinX;
    const pz = vy * sinX + rz * cosX;
    const persp = 3.2 / (3.2 - pz * 0.45);
    return [cx + rx * scale * persp, cy + ry * scale * persp];
  });
}

function buildTorqueWaveformPath(phase: number): {
  stepPoints: string;
  wavePath: string;
  cursorX: number;
  cursorY: number;
} {
  const x0 = 68;
  const x1 = 412;
  const yBase = 288;
  const stepX = 148 + Math.sin(phase * 0.7) * 24;
  const stepY = 204 + Math.cos(phase * 0.5) * 10;
  const stepPoints = `${x0},${yBase} ${stepX.toFixed(1)},${yBase} ${stepX.toFixed(1)},${stepY.toFixed(1)} ${x1},${stepY.toFixed(1)}`;

  const segments: string[] = [];
  const samples = 48;
  let lastY = yBase;
  for (let i = 0; i <= samples; i += 1) {
    const t = i / samples;
    const x = x0 + (x1 - x0) * t;
    let y = yBase;
    if (x > stepX) {
      const u = (x - stepX) / (x1 - stepX);
      const envelope = Math.exp(-5.2 * u);
      const osc = Math.cos(14 * u) * envelope;
      y = stepY + (yBase - stepY) * osc;
    }
    lastY = y;
    segments.push(
      `${i === 0 ? "M" : "L"} ${x.toFixed(1)} ${y.toFixed(1)}`,
    );
  }

  return {
    stepPoints,
    wavePath: segments.join(" "),
    cursorX: x1,
    cursorY: lastY,
  };
}

function useVisualAnimationGate() {
  const containerRef = useRef<HTMLDivElement>(null);
  const [isVisible, setIsVisible] = useState(true);
  const [reducedMotion, setReducedMotion] = useState(false);

  useEffect(() => {
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    const updateMotion = () => setReducedMotion(mq.matches);
    updateMotion();
    mq.addEventListener("change", updateMotion);

    const el = containerRef.current;
    const observer = new IntersectionObserver(
      (entries) => {
        const entry = entries[0];
        if (entry) setIsVisible(entry.isIntersecting);
      },
      { threshold: 0.05 },
    );
    if (el) observer.observe(el);

    return () => {
      mq.removeEventListener("change", updateMotion);
      observer.disconnect();
    };
  }, []);

  const active = isVisible && !reducedMotion;
  return { containerRef, active, isVisible, reducedMotion };
}

function ThermalCfdVisual() {
  const { containerRef, active, isVisible, reducedMotion } =
    useVisualAnimationGate();
  const tracer0Ref = useRef<SVGCircleElement>(null);
  const tracer1Ref = useRef<SVGCircleElement>(null);
  const tracer2Ref = useRef<SVGCircleElement>(null);

  useEffect(() => {
    if (!active) return;
    let rafId = 0;
    const start = performance.now();

    const tick = (now: number) => {
      const elapsed = (now - start) / 1000;
      const refs = [tracer0Ref.current, tracer1Ref.current, tracer2Ref.current];
      refs.forEach((el, idx) => {
        if (!el) return;
        const pos = samplePolyline(
          COOLANT_WAYPOINTS,
          elapsed * 0.24 + idx / 3,
        );
        el.setAttribute("cx", pos.x.toFixed(1));
        el.setAttribute("cy", pos.y.toFixed(1));
      });
      rafId = window.requestAnimationFrame(tick);
    };

    rafId = window.requestAnimationFrame(tick);
    return () => window.cancelAnimationFrame(rafId);
  }, [active]);

  const initialTracers = [0, 1 / 3, 2 / 3].map((t) =>
    samplePolyline(COOLANT_WAYPOINTS, t),
  );

  return (
    <div
      ref={containerRef}
      data-project-visual="thermal"
      data-visual-paused={String(!isVisible || reducedMotion)}
      className="h-full w-full"
    >
      <svg
        viewBox="0 0 640 400"
        className="h-full w-full"
        aria-hidden="true"
        role="img"
      >
        <rect width="640" height="400" fill="#0e1015" />
        <g stroke="#23262f" strokeWidth="1">
          <line x1="80" y1="40" x2="80" y2="360" />
          <line x1="200" y1="40" x2="200" y2="360" />
          <line x1="320" y1="40" x2="320" y2="360" />
          <line x1="440" y1="40" x2="440" y2="360" />
          <line x1="560" y1="40" x2="560" y2="360" />
          <line x1="40" y1="100" x2="600" y2="100" />
          <line x1="40" y1="200" x2="600" y2="200" />
          <line x1="40" y1="300" x2="600" y2="300" />
        </g>

        {/* Cold plate perimeter & manifolds */}
        <rect
          x="104"
          y="74"
          width="432"
          height="248"
          rx="6"
          fill="#121418"
          stroke="#757c8c"
          strokeWidth="1.5"
        />
        <rect
          x="72"
          y="123"
          width="32"
          height="36"
          fill="#121418"
          stroke="#225bff"
          strokeWidth="1.5"
        />
        <rect
          x="536"
          y="231"
          width="32"
          height="36"
          fill="#121418"
          stroke="#f97316"
          strokeWidth="1.5"
        />

        {/* Interstitial coolant channels */}
        <path
          d="M 84 141 L 504 141 L 504 195 L 124 195 L 124 249 L 556 249"
          fill="none"
          stroke="#23262f"
          strokeWidth="6"
          strokeLinecap="square"
        />
        <path
          d="M 84 141 L 280 141"
          fill="none"
          stroke="#225bff"
          strokeWidth="2.5"
          strokeDasharray="10 8"
          className="visual-anim animate-btms-flow"
        />
        <path
          d="M 280 141 L 504 141 L 504 195 L 124 195 L 124 249 L 556 249"
          fill="none"
          stroke="#f97316"
          strokeWidth="2.5"
          strokeDasharray="10 8"
          className="visual-anim animate-btms-flow"
        />

        {/* Hex-packed 4x6 cylindrical cell array */}
        <g fill="#0e1015" stroke="#8a91a0" strokeWidth="1.25">
          {BTMS_CELLS.map((cell) => (
            <circle
              key={`${cell.row}-${cell.col}`}
              cx={cell.cx}
              cy={cell.cy}
              r="18"
            />
          ))}
        </g>

        {/* Pulsing outlet Delta-T isotherm rings */}
        <circle
          cx="493"
          cy="276"
          r="25"
          fill="none"
          stroke="#f97316"
          strokeWidth="1.25"
          strokeDasharray="4 4"
          className="visual-anim animate-isotherm-pulse"
        />
        <circle
          cx="431"
          cy="276"
          r="25"
          fill="none"
          stroke="#f97316"
          strokeWidth="1.25"
          strokeDasharray="4 4"
          className="visual-anim animate-isotherm-pulse"
        />

        {/* Streaming coolant tracer particles */}
        <circle
          ref={tracer0Ref}
          data-anim-node="btms-tracer"
          cx={initialTracers[0].x}
          cy={initialTracers[0].y}
          r="3.5"
          fill="#225bff"
        />
        <circle
          ref={tracer1Ref}
          cx={initialTracers[1].x}
          cy={initialTracers[1].y}
          r="3.5"
          fill="#f2f4f8"
        />
        <circle
          ref={tracer2Ref}
          cx={initialTracers[2].x}
          cy={initialTracers[2].y}
          r="3.5"
          fill="#f97316"
        />

        <text
          x="108"
          y="58"
          fill="#8a91a0"
          fontFamily="monospace"
          fontSize="11"
        >
          HEX-PACKED 4×6 · ALSI10MG LPBF
        </text>
        <text
          x="336"
          y="348"
          fill="#f97316"
          fontFamily="monospace"
          fontSize="11"
        >
          OUTLET ΔT ISOTHERM BOUNDARY
        </text>
      </svg>
    </div>
  );
}

function ChassisFeaVisual() {
  const { containerRef, active, isVisible, reducedMotion } =
    useVisualAnimationGate();
  const hubGroupRef = useRef<SVGGElement>(null);
  const pinionGroupRef = useRef<SVGGElement>(null);

  useEffect(() => {
    if (!active) return;
    let rafId = 0;
    const start = performance.now();

    const tick = (now: number) => {
      const deg = ((now - start) / 1000) * 28;
      if (hubGroupRef.current) {
        hubGroupRef.current.setAttribute(
          "transform",
          `rotate(${deg.toFixed(2)} 168 204)`,
        );
      }
      if (pinionGroupRef.current) {
        pinionGroupRef.current.setAttribute(
          "transform",
          `rotate(${(-deg * (16 / 12)).toFixed(2)} 302 204)`,
        );
      }
      rafId = window.requestAnimationFrame(tick);
    };

    rafId = window.requestAnimationFrame(tick);
    return () => window.cancelAnimationFrame(rafId);
  }, [active]);

  return (
    <div
      ref={containerRef}
      data-project-visual="chassis"
      data-visual-paused={String(!isVisible || reducedMotion)}
      className="h-full w-full"
    >
      <svg
        viewBox="0 0 640 400"
        className="h-full w-full"
        aria-hidden="true"
        role="img"
      >
        <rect width="640" height="400" fill="#0e1015" />
        <g stroke="#23262f" strokeWidth="1">
          <line x1="168" y1="36" x2="168" y2="364" />
          <line x1="40" y1="204" x2="600" y2="204" />
          <line x1="302" y1="84" x2="302" y2="324" />
        </g>

        {/* Rotating 40mm dead-spindle hub + 4x100 PCD + meshed ring gear */}
        <g
          ref={hubGroupRef}
          data-anim-node="chassis-hub"
          transform="rotate(0.00 168 204)"
        >
          <path
            d={HUB_GEAR_PATH}
            fill="#121418"
            stroke="#8a91a0"
            strokeWidth="1.25"
            strokeLinejoin="round"
          />
          <circle
            cx="168"
            cy="204"
            r="60"
            fill="none"
            stroke="#757c8c"
            strokeWidth="1"
            strokeDasharray="5 4"
          />
          <circle
            cx="168"
            cy="204"
            r="34"
            fill="#0e1015"
            stroke="#f2f4f8"
            strokeWidth="1.25"
          />
          <circle
            cx="168"
            cy="204"
            r="16"
            fill="#0b0c0e"
            stroke="#225bff"
            strokeWidth="1.5"
          />
          {[
            [168, 144],
            [228, 204],
            [168, 264],
            [108, 204],
          ].map(([bx, by]) => (
            <g key={`${bx}-${by}`}>
              <circle
                cx={bx}
                cy={by}
                r="8"
                fill="#0e1015"
                stroke="#f2f4f8"
                strokeWidth="1.2"
              />
              <circle cx={bx} cy={by} r="2.5" fill="#225bff" />
            </g>
          ))}
        </g>

        {/* Meshed secondary drive pinion */}
        <g
          ref={pinionGroupRef}
          data-anim-node="chassis-pinion"
          transform="rotate(0.00 302 204)"
        >
          <path
            d={DRIVE_GEAR_PATH}
            fill="#121418"
            stroke="#8a91a0"
            strokeWidth="1.25"
            strokeLinejoin="round"
          />
          <circle
            cx="302"
            cy="204"
            r="16"
            fill="#0e1015"
            stroke="#8a91a0"
            strokeWidth="1.25"
          />
          <line
            x1="302"
            y1="154"
            x2="302"
            y2="188"
            stroke="#225bff"
            strokeWidth="1.5"
          />
        </g>

        {/* Chassis truss with pulsing principal load-path vectors */}
        <rect
          x="402"
          y="108"
          width="174"
          height="192"
          fill="#121418"
          stroke="#757c8c"
          strokeWidth="1.25"
        />
        <path
          d="M 402 108 L 576 204 L 402 300 M 460 108 L 460 300 M 518 108 L 518 300"
          fill="none"
          stroke="#757c8c"
          strokeWidth="1.25"
        />
        <path
          d="M 402 108 L 576 204 L 402 300"
          fill="none"
          stroke="#225bff"
          strokeWidth="2.25"
          strokeDasharray="10 6"
          className="visual-anim animate-btms-flow"
        />
        <line
          x1="402"
          y1="204"
          x2="576"
          y2="204"
          stroke="#f2f4f8"
          strokeWidth="1.5"
          strokeDasharray="8 6"
          className="visual-anim animate-isotherm-pulse"
        />

        <text
          x="402"
          y="88"
          fill="#8a91a0"
          fontFamily="monospace"
          fontSize="11"
        >
          DEAD-SPINDLE · 4×100 PCD
        </text>
        <text
          x="402"
          y="330"
          fill="#8a91a0"
          fontFamily="monospace"
          fontSize="11"
        >
          TRUSS LOAD PATHS · FEA
        </text>
      </svg>
    </div>
  );
}

function EmbeddedControlVisual() {
  const { containerRef, active, isVisible, reducedMotion } =
    useVisualAnimationGate();
  const stepLineRef = useRef<SVGPolylineElement>(null);
  const wavePathRef = useRef<SVGPathElement>(null);
  const cursorDotRef = useRef<SVGCircleElement>(null);
  const dialNeedleRef = useRef<SVGLineElement>(null);

  useEffect(() => {
    if (!active) return;
    let rafId = 0;
    const start = performance.now();

    const tick = (now: number) => {
      const elapsed = (now - start) / 1000;
      const wave = buildTorqueWaveformPath(elapsed * 2.2);
      if (stepLineRef.current) {
        stepLineRef.current.setAttribute("points", wave.stepPoints);
      }
      if (wavePathRef.current) {
        wavePathRef.current.setAttribute("d", wave.wavePath);
      }
      if (cursorDotRef.current) {
        cursorDotRef.current.setAttribute("cx", wave.cursorX.toFixed(1));
        cursorDotRef.current.setAttribute("cy", wave.cursorY.toFixed(1));
      }
      if (dialNeedleRef.current) {
        const dialDeg = Math.sin(elapsed * 2.6) * 42;
        dialNeedleRef.current.setAttribute(
          "transform",
          `rotate(${dialDeg.toFixed(2)} 504 238)`,
        );
      }
      rafId = window.requestAnimationFrame(tick);
    };

    rafId = window.requestAnimationFrame(tick);
    return () => window.cancelAnimationFrame(rafId);
  }, [active]);

  const initialWave = buildTorqueWaveformPath(0);

  return (
    <div
      ref={containerRef}
      data-project-visual="embedded"
      data-visual-paused={String(!isVisible || reducedMotion)}
      className="h-full w-full"
    >
      <svg
        viewBox="0 0 640 400"
        className="h-full w-full"
        aria-hidden="true"
        role="img"
      >
        <rect width="640" height="400" fill="#0e1015" />
        <g stroke="#23262f" strokeWidth="1">
          {[110, 185, 260, 335, 410].map((x) => (
            <line key={x} x1={x} y1="150" x2={x} y2="326" />
          ))}
          {[186, 222, 258, 294].map((y) => (
            <line key={y} x1="68" y1={y} x2="412" y2={y} />
          ))}
        </g>

        {/* Control architecture blocks */}
        <g fill="#121418" stroke="#8a91a0" strokeWidth="1.25">
          <rect x="68" y="62" width="118" height="44" rx="4" />
          <rect x="242" y="62" width="132" height="44" rx="4" />
          <rect x="430" y="62" width="142" height="44" rx="4" />
        </g>
        <path
          d="M 186 84 L 242 84 M 374 84 L 430 84"
          stroke="#225bff"
          strokeWidth="1.75"
        />
        <text x="94" y="88" fill="#f2f4f8" fontFamily="monospace" fontSize="11">
          STM32F411
        </text>
        <text x="266" y="88" fill="#f2f4f8" fontFamily="monospace" fontSize="11">
          TORQUE LOOP
        </text>
        <text x="466" y="88" fill="#f2f4f8" fontFamily="monospace" fontSize="11">
          UNITY HIL
        </text>

        {/* Scrolling torque-response waveform */}
        <polyline
          ref={stepLineRef}
          points={initialWave.stepPoints}
          fill="none"
          stroke="#757c8c"
          strokeWidth="1.25"
          strokeDasharray="5 4"
        />
        <path
          ref={wavePathRef}
          data-anim-node="embedded-wave"
          d={initialWave.wavePath}
          fill="none"
          stroke="#225bff"
          strokeWidth="2.25"
        />
        <circle
          ref={cursorDotRef}
          cx={initialWave.cursorX}
          cy={initialWave.cursorY}
          r="3.5"
          fill="#f2f4f8"
        />

        {/* Motor / steering encoder dial */}
        <circle
          cx="504"
          cy="238"
          r="56"
          fill="#121418"
          stroke="#8a91a0"
          strokeWidth="1.25"
        />
        <circle
          cx="504"
          cy="238"
          r="42"
          fill="none"
          stroke="#23262f"
          strokeWidth="1"
          strokeDasharray="3 5"
        />
        <line
          ref={dialNeedleRef}
          data-anim-node="embedded-dial"
          x1="504"
          y1="238"
          x2="504"
          y2="188"
          stroke="#225bff"
          strokeWidth="2"
          strokeLinecap="round"
          transform="rotate(0.00 504 238)"
        />
        <circle cx="504" cy="238" r="4" fill="#f2f4f8" />

        <text
          x="68"
          y="356"
          fill="#8a91a0"
          fontFamily="monospace"
          fontSize="11"
        >
          CLOSED-LOOP FFB TORQUE · 2–8 HZ BDFT
        </text>
      </svg>
    </div>
  );
}

function VisualsPipelineVisual() {
  const { containerRef, active, isVisible, reducedMotion } =
    useVisualAnimationGate();
  const edgeGroupRef = useRef<SVGGElement>(null);
  const nodeGroupRef = useRef<SVGGElement>(null);
  const scanlineRef = useRef<SVGLineElement>(null);
  const frameTextRef = useRef<SVGTextElement>(null);

  useEffect(() => {
    if (!active) return;
    let rafId = 0;
    const start = performance.now();

    const tick = (now: number) => {
      const elapsed = (now - start) / 1000;
      const pts = projectSolverVertices(elapsed * 0.75);

      if (edgeGroupRef.current) {
        const lines = edgeGroupRef.current.children;
        for (let i = 0; i < SOLVER_EDGES.length; i += 1) {
          const line = lines[i] as SVGLineElement | undefined;
          if (!line) break;
          const [a, b] = SOLVER_EDGES[i];
          line.setAttribute("x1", pts[a][0].toFixed(1));
          line.setAttribute("y1", pts[a][1].toFixed(1));
          line.setAttribute("x2", pts[b][0].toFixed(1));
          line.setAttribute("y2", pts[b][1].toFixed(1));
        }
      }

      if (nodeGroupRef.current) {
        const circles = nodeGroupRef.current.children;
        for (let i = 0; i < pts.length; i += 1) {
          const circle = circles[i] as SVGCircleElement | undefined;
          if (!circle) break;
          circle.setAttribute("cx", pts[i][0].toFixed(1));
          circle.setAttribute("cy", pts[i][1].toFixed(1));
        }
      }

      if (scanlineRef.current) {
        const scanY = 74 + ((elapsed * 72) % 244);
        scanlineRef.current.setAttribute("y1", scanY.toFixed(1));
        scanlineRef.current.setAttribute("y2", scanY.toFixed(1));
      }

      if (frameTextRef.current) {
        const frameNum = (Math.floor(elapsed * 24) % 240) + 1;
        frameTextRef.current.textContent = `FRAME ${String(frameNum).padStart(4, "0")}`;
      }

      rafId = window.requestAnimationFrame(tick);
    };

    rafId = window.requestAnimationFrame(tick);
    return () => window.cancelAnimationFrame(rafId);
  }, [active]);

  const initialPts = projectSolverVertices(0);

  return (
    <div
      ref={containerRef}
      data-project-visual="visuals"
      data-visual-paused={String(!isVisible || reducedMotion)}
      className="h-full w-full"
    >
      <svg
        viewBox="0 0 640 400"
        className="h-full w-full"
        aria-hidden="true"
        role="img"
      >
        <rect width="640" height="400" fill="#0e1015" />
        <g stroke="#23262f" strokeWidth="1">
          <line x1="60" y1="312" x2="580" y2="312" />
          <line x1="120" y1="262" x2="520" y2="262" />
          <line x1="180" y1="212" x2="460" y2="212" />
          <line x1="320" y1="54" x2="320" y2="340" />
        </g>

        {/* Rotating 3D wireframe projection */}
        <g
          ref={edgeGroupRef}
          data-anim-node="visuals-wireframe"
          stroke="#8a91a0"
          strokeWidth="1.25"
        >
          {SOLVER_EDGES.map(([a, b]) => (
            <line
              key={`${a}-${b}`}
              x1={initialPts[a][0].toFixed(1)}
              y1={initialPts[a][1].toFixed(1)}
              x2={initialPts[b][0].toFixed(1)}
              y2={initialPts[b][1].toFixed(1)}
            />
          ))}
        </g>

        <g ref={nodeGroupRef}>
          {initialPts.map(([px, py], idx) => (
            <circle
              key={idx}
              cx={px.toFixed(1)}
              cy={py.toFixed(1)}
              r={idx < 6 ? "3" : "4"}
              fill={idx < 6 ? "#f2f4f8" : "#225bff"}
            />
          ))}
        </g>

        {/* Sweeping deterministic scanline */}
        <line
          ref={scanlineRef}
          data-anim-node="visuals-scanline"
          x1="150"
          y1="74"
          x2="490"
          y2="74"
          stroke="#225bff"
          strokeWidth="1.5"
          strokeDasharray="6 4"
        />

        <text
          x="68"
          y="356"
          fill="#8a91a0"
          fontFamily="monospace"
          fontSize="11"
        >
          DETERMINISTIC WEBGL · THREE.JS R128
        </text>
        <text
          ref={frameTextRef}
          data-anim-node="visuals-frame"
          x="496"
          y="356"
          fill="#f2f4f8"
          fontFamily="monospace"
          fontSize="11"
        >
          FRAME 0001
        </text>
      </svg>
    </div>
  );
}

export function ProjectVisual({ category }: { category: ProjectCategory }) {
  if (category === "THERMAL / CFD") return <ThermalCfdVisual />;
  if (category === "CHASSIS & FEA") return <ChassisFeaVisual />;
  if (category === "EMBEDDED & CONTROL") return <EmbeddedControlVisual />;
  return <VisualsPipelineVisual />;
}
