"use client";

import { useEffect, useRef, useState } from "react";
import { Viewport3D } from "@/components/viewport-3d";
import type { BenchMedia } from "@/lib/projects";
import { projects } from "@/lib/projects";
import { assetPath } from "@/lib/site";

function getFlagship3DBench(): Extract<BenchMedia, { mode: "3d" }> {
  const defaultHero = projects.find(
    (project) => project.isDefaultHero && project.bench.mode === "3d",
  );
  if (defaultHero && defaultHero.bench.mode === "3d") {
    return defaultHero.bench;
  }
  const fallback = projects.find((project) => project.bench.mode === "3d");
  if (fallback && fallback.bench.mode === "3d") {
    return fallback.bench;
  }
  throw new Error("No 3D bench project found");
}

const flagshipBench = getFlagship3DBench();

export function HeroStage() {
  const trackRef = useRef<HTMLElement>(null);
  const stickyRef = useRef<HTMLDivElement>(null);
  const [progress, setProgress] = useState(0);

  useEffect(() => {
    const update = () => {
      const el = trackRef.current;
      if (!el) return;
      const rect = el.getBoundingClientRect();
      const scrollable = Math.max(el.offsetHeight - window.innerHeight, 1);
      const pct = Math.min(1, Math.max(0, -rect.top / scrollable));
      setProgress(pct);
    };
    update();
    window.addEventListener("scroll", update, { passive: true });
    window.addEventListener("resize", update, { passive: true });
    return () => {
      window.removeEventListener("scroll", update);
      window.removeEventListener("resize", update);
    };
  }, []);

  return (
    <section
      ref={trackRef}
      id="hub"
      aria-label="Full Baja vehicle in 3D"
      className="stage relative w-full [@media(min-width:768px)_and_(pointer:fine)]:h-[200vh]"
    >
      <div
        ref={stickyRef}
        className="sticky top-14 h-[68svh] min-h-[480px] w-full overflow-hidden bg-canvas md:h-[calc(100svh-56px)]"
      >
        <div className="absolute inset-0">
          <Viewport3D
            bench={flagshipBench}
            atvcGlbPath={assetPath("/models/atvc-full-vehicle.glb")}
            trackRef={trackRef}
            stickyRef={stickyRef}
            unframed
          />
        </div>

        <div
          data-hero-overlay
          className="pointer-events-none relative z-10 mx-auto flex h-full max-w-[1440px] flex-col justify-between px-5 py-7 md:px-10"
        >
          <div className="md:pt-4">
            <p className="font-mono text-[11px] tracking-wider text-ink-muted">
              INTERACTIVE CAD · 12 SEMANTIC SUBSYSTEMS
            </p>
            <h2 className="mt-1.5 text-4xl font-extrabold md:text-6xl">
              The full vehicle
            </h2>
            <p className="mt-2.5 max-w-sm text-sm leading-6 text-ink-secondary md:text-base">
              Our electric Baja vehicle in 3D, built directly from production CAD. Scroll or orbit to inspect the chassis and packaging.
            </p>
          </div>

          {/* Scroll progress bar + quick skip cue so desktop visitors never feel trapped */}
          <div className="pointer-events-auto flex flex-wrap items-center justify-between gap-4">
            <div className="hidden items-center gap-3 md:flex">
              <span className="font-mono text-[10px] tracking-wider text-ink-muted">
                INSPECT
              </span>
              <div className="h-1 w-32 overflow-hidden rounded-full bg-white/15">
                <div
                  className="h-full rounded-full bg-[#f97316] transition-[width] duration-75"
                  style={{ width: `${Math.round(progress * 100)}%` }}
                />
              </div>
              <span className="font-mono text-[10px] tabular-nums text-ink-muted">
                {Math.round(progress * 100)}%
              </span>
            </div>

            <a
              href="#about"
              className="rounded-pill border border-white/20 bg-[#0b0c0e]/75 px-3.5 py-1.5 font-mono text-[11px] text-ink-secondary backdrop-blur-xs transition-colors hover:border-white/50 hover:text-white"
            >
              Skip to About ↓
            </a>
          </div>
        </div>
      </div>
    </section>
  );
}
