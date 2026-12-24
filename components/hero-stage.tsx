"use client";

import { useRef } from "react";
import { PixelLed } from "@/components/pixel-micro-ui";
import { Viewport3D } from "@/components/viewport-3d";
import facts from "@/data/facts.json";
import type { BenchMedia } from "@/lib/projects";
import { projects } from "@/lib/projects";
import { COMPETITION_RESULTS, siteConfig } from "@/lib/site";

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
const ATVC_GLB_PATH = "/models/atvc-full-vehicle.glb";

const HERO_TELEMETRY = [
  {
    label: "CFD SURROGATE",
    value: `${facts.projects["01"].metrics.speedup}`,
    accent: "thermal" as const,
  },
  {
    label: "VEHICLE MODEL",
    value: facts.projects["02"].metrics.dof,
    accent: "default" as const,
  },
  {
    label: "CONTROL LOOP",
    value: facts.projects["03"].metrics.loopHz,
    accent: "default" as const,
  },
];

export function HeroStage() {
  const trackRef = useRef<HTMLElement>(null);
  const stickyRef = useRef<HTMLDivElement>(null);
  const { profile } = siteConfig;

  return (
    <section
      id="hero"
      ref={trackRef}
      aria-label="Flagship 3D showcase"
      className="relative w-full [@media(min-width:768px)_and_(pointer:fine)]:h-[220vh]"
    >
      <div
        ref={stickyRef}
        className="sticky top-14 h-[calc(100svh-56px)] min-h-[540px] w-full overflow-hidden bg-canvas"
      >
        <div className="absolute inset-0">
          <Viewport3D
            bench={flagshipBench}
            atvcGlbPath={ATVC_GLB_PATH}
            trackRef={trackRef}
            stickyRef={stickyRef}
            unframed
          />
        </div>

        <div
          data-hero-overlay
          className="pointer-events-none relative z-10 mx-auto flex h-full max-w-[1440px] flex-col justify-between px-5 py-8 md:px-10"
        >
          <div className="hero-stagger-1 flex flex-col items-start gap-2.5 md:mt-5">
            <p className="max-w-[calc(100%-9.5rem)] font-mono text-[11px] tracking-wider text-ink-muted md:max-w-none">
              00 / {profile.institution} · {profile.status}
            </p>
            <div className="inline-flex items-center gap-2 rounded-pill border border-hairline bg-surface/95 px-3 py-1 font-mono text-[10px] text-ink-secondary">
              <PixelLed tone="cobalt" />
              <span>{profile.heroLead}</span>
            </div>
            {COMPETITION_RESULTS && COMPETITION_RESULTS.length > 0 && (
              <div className="inline-flex items-center gap-2 rounded-pill border border-hairline bg-surface/95 px-3 py-1 font-mono text-[10px] text-ink-secondary">
                <span>
                  {COMPETITION_RESULTS.map(
                    (item) => `${item.event} · ${item.rank}`,
                  ).join(" | ")}
                </span>
              </div>
            )}
          </div>

          <div className="flex flex-col gap-5">
            <div className="hero-stagger-2">
              <h1 className="text-[clamp(2.5rem,7vw,5.5rem)] font-medium leading-[0.94] tracking-tight text-ink-primary">
                {profile.name.toUpperCase()}
              </h1>
              <p className="mt-3 text-sm text-ink-secondary md:text-base">
                {profile.tagline}
              </p>
            </div>

            <div className="hero-stagger-3 flex flex-wrap items-center gap-x-6 gap-y-3 border-t border-hairline/80 pt-4 md:max-w-xl">
              {HERO_TELEMETRY.map((item) => (
                <div key={item.label} className="flex items-baseline gap-2">
                  <span className="font-mono text-[10px] tracking-wider text-ink-muted">
                    {item.label}
                  </span>
                  <span
                    className={`font-mono text-xs tabular-nums ${
                      item.accent === "thermal"
                        ? "text-thermal"
                        : "text-ink-primary"
                    }`}
                  >
                    {item.value}
                  </span>
                </div>
              ))}

              <div className="hidden items-center gap-2 border-l border-hairline pl-5 font-mono text-[10px] tracking-wider text-ink-muted lg:inline-flex">
                <span
                  aria-hidden="true"
                  className="scroll-cue-dot inline-block h-1.5 w-1.5 rounded-full bg-cobalt"
                />
                <span>SCROLL FOR AERO &amp; CHASSIS</span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
