"use client";

import type React from "react";
import { useCallback, useEffect, useRef, useState } from "react";
import {
  HAIRLINE_HUB_PARTS,
  HAIRLINE_HUB_PRIMITIVES,
  HAIRLINE_HUB_VIEWBOX,
} from "@/lib/hairline-hub-data";

const STROKE_COLOR: Record<"hi" | "mid" | "accent", string> = {
  hi: "#f2f4f8",
  mid: "#8a91a0",
  accent: "#225bff",
};

function clampTilt(value: number) {
  return Math.max(-1, Math.min(1, value));
}

export function HairlineHubFigure() {
  const stageRef = useRef<HTMLDivElement>(null);
  const [tilt, setTilt] = useState({ x: 0, y: 0 });
  const [reducedMotion, setReducedMotion] = useState(false);

  useEffect(() => {
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    const sync = () => setReducedMotion(mq.matches);
    sync();
    mq.addEventListener("change", sync);
    return () => mq.removeEventListener("change", sync);
  }, []);

  const applyVars = useCallback(
    (nx: number, ny: number) => {
      const x = reducedMotion ? 0 : clampTilt(nx);
      const y = reducedMotion ? 0 : clampTilt(ny);
      setTilt({ x, y });
      if (stageRef.current) {
        stageRef.current.style.setProperty("--hx", x.toFixed(3));
        stageRef.current.style.setProperty("--hy", y.toFixed(3));
      }
    },
    [reducedMotion],
  );

  function handlePointerMove(e: React.PointerEvent<HTMLDivElement>) {
    if (reducedMotion || e.pointerType === "touch") return;
    const el = stageRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) return;
    const nx = ((e.clientX - rect.left) / rect.width) * 2 - 1;
    const ny = ((e.clientY - rect.top) / rect.height) * 2 - 1;
    applyVars(nx, ny);
  }

  function handlePointerLeave() {
    applyVars(0, 0);
  }

  function handleKeyDown(e: React.KeyboardEvent<HTMLDivElement>) {
    if (reducedMotion) return;
    const step = 0.25;
    if (e.key === "ArrowLeft") {
      e.preventDefault();
      applyVars(tilt.x - step, tilt.y);
    } else if (e.key === "ArrowRight") {
      e.preventDefault();
      applyVars(tilt.x + step, tilt.y);
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      applyVars(tilt.x, tilt.y - step);
    } else if (e.key === "ArrowDown") {
      e.preventDefault();
      applyVars(tilt.x, tilt.y + step);
    } else if (e.key === "Home" || e.key === "0") {
      e.preventDefault();
      applyVars(0, 0);
    }
  }

  return (
    <figure className="mt-5">
      <div
        ref={stageRef}
        tabIndex={0}
        role="img"
        aria-label="Exploded dead-spindle hub 2:1 dimetric B-rep hairline diagram. Hover or use arrow keys to shift depth layers; press Home to reset."
        onPointerMove={handlePointerMove}
        onPointerLeave={handlePointerLeave}
        onKeyDown={handleKeyDown}
        style={
          {
            "--hx": "0",
            "--hy": "0",
          } as React.CSSProperties
        }
        className="relative aspect-[16/10] w-full overflow-hidden rounded-card border border-hairline bg-viewport focus-visible:outline-2 focus-visible:outline-cobalt"
      >
        <svg
          aria-hidden="true"
          viewBox={HAIRLINE_HUB_VIEWBOX}
          className="h-full w-full"
          preserveAspectRatio="xMidYMid meet"
        >
          {HAIRLINE_HUB_PARTS.map((part) => {
            const shift = (part.depthNorm * 8).toFixed(2);
            const strokeColor = STROKE_COLOR[part.stroke];
            return (
              <g
                key={part.id}
                style={{
                  transform: `translate3d(calc(var(--hx, 0) * ${shift}px), calc(var(--hy, 0) * ${shift}px), 0)`,
                }}
                className="transition-transform duration-150 ease-hairline"
              >
                {part.occlusionPath && (
                  <path
                    d={part.occlusionPath}
                    fill="#121418"
                    stroke="none"
                  />
                )}
                {part.featurePath && (
                  <path
                    d={part.featurePath}
                    fill="none"
                    stroke={strokeColor}
                    strokeWidth="1.1"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                )}
                {part.ellipses.map((el, idx) => (
                  <ellipse
                    key={`${part.id}-e-${idx}`}
                    cx={el.cx}
                    cy={el.cy}
                    rx={el.rx}
                    ry={el.ry}
                    transform={`rotate(${el.rot} ${el.cx} ${el.cy})`}
                    fill="none"
                    stroke={strokeColor}
                    strokeWidth="1.1"
                  />
                ))}
              </g>
            );
          })}
        </svg>

        <div className="pointer-events-none absolute left-3 top-3 rounded-pill border border-hairline bg-surface px-2.5 py-1 font-mono text-[10px] text-ink-secondary">
          2:1 DIMETRIC B-REP · {HAIRLINE_HUB_PRIMITIVES} PATHS
        </div>

        <div className="pointer-events-none absolute bottom-3 right-3 rounded-pill border border-hairline bg-surface px-2.5 py-1 font-mono text-[10px] tabular-nums text-ink-muted">
          TILT X {tilt.x.toFixed(2)} · Y {tilt.y.toFixed(2)}
        </div>
      </div>
      <figcaption className="mt-2 font-mono text-[11px] text-ink-muted">
        Exploded dead-spindle hub B-rep hairline (45°/30° orthographic, hover or arrow keys to tilt)
      </figcaption>
    </figure>
  );
}
