"use client";

import { useEffect, useState } from "react";
import { PixelLed, PixelTrackIcon } from "@/components/pixel-micro-ui";
import { Reveal } from "@/components/reveal";
import type { ProjectCategory } from "@/lib/projects";
import { COMPETITION_RESULTS, siteConfig } from "@/lib/site";

const CAPABILITIES: {
  category: ProjectCategory;
  title: string;
  tools: string[];
}[] = [
  {
    category: "THERMAL / CFD",
    title: "Thermal & Fluid Surrogates",
    tools: ["COMSOL CHT", "OpenFOAM", "Brinkman SIMP", "PyTorch FiLM U-Net"],
  },
  {
    category: "CHASSIS & CAD",
    title: "Structures & Vehicle Dynamics",
    tools: ["SolidWorks", "ANSYS Explicit", "MATLAB / Simscape", "ASTM E1049-85"],
  },
  {
    category: "EMBEDDED & CONTROL",
    title: "Deterministic Firmware",
    tools: ["Embedded C++", "ESP32-C3", "STM32", "KiCad / BLHeli_S"],
  },
  {
    category: "SCI-COMPUTING",
    title: "Solvers & Optimization",
    tools: ["Python / SciPy Radau", "NSGA-II", "C + OpenMP", "NASA CEA"],
  },
];

function formatIstClock(date: Date): string {
  try {
    return new Intl.DateTimeFormat("en-GB", {
      timeZone: "Asia/Kolkata",
      hour: "2-digit",
      minute: "2-digit",
      second: "2-digit",
      hour12: false,
    }).format(date);
  } catch {
    return "--:--:--";
  }
}

export function AboutSection() {
  const { profile } = siteConfig;
  const [istTime, setIstTime] = useState<string | null>(null);

  useEffect(() => {
    const update = () => setIstTime(formatIstClock(new Date()));
    update();
    const timer = window.setInterval(update, 1000);
    return () => window.clearInterval(timer);
  }, []);

  const credentials = COMPETITION_RESULTS
    ? [
        ...profile.credentials,
        ...COMPETITION_RESULTS.map((item) => ({
          label: item.event,
          value: item.rank,
        })),
      ]
    : profile.credentials;

  return (
    <section
      id="about"
      aria-labelledby="about-heading"
      className="border-t border-hairline bg-canvas px-5 py-16 md:px-8 md:py-24"
    >
      <div className="mx-auto max-w-[1440px]">
        <div className="grid grid-cols-1 gap-10 md:grid-cols-12 md:gap-12">
          <Reveal className="md:col-span-7">
            <p className="font-mono text-[11px] tracking-wider text-ink-muted">
              03 / ABOUT
            </p>
            <h2
              id="about-heading"
              className="mt-3 text-2xl font-medium tracking-tight text-ink-primary md:text-3xl"
            >
              {profile.institution}
            </h2>
            <p className="mt-5 max-w-2xl text-base leading-7 text-ink-secondary">
              {profile.bio}
            </p>
            <div className="mt-6 flex flex-wrap items-center gap-2.5">
              <div className="inline-flex items-center gap-2 rounded-pill border border-hairline bg-surface px-3 py-1.5 font-mono text-[11px] text-ink-secondary">
                <PixelLed tone="cobalt" />
                <span>{profile.status}</span>
              </div>
              <div className="inline-flex items-center gap-2 rounded-pill border border-hairline bg-surface px-3 py-1.5 font-mono text-[11px] tabular-nums text-ink-muted">
                <span>KOZHIKODE, IN</span>
                <span className="text-hairline-strong">·</span>
                <span className="text-ink-secondary">
                  {istTime ? `${istTime} IST` : "IST"}
                </span>
              </div>
            </div>
          </Reveal>

          <Reveal delayMs={80} className="md:col-span-5">
            <dl className="divide-y divide-hairline border-y border-hairline">
              {credentials.map((item) => (
                <div key={item.label} className="py-4">
                  <dt className="font-mono text-[11px] uppercase tracking-wider text-ink-muted">
                    {item.label}
                  </dt>
                  <dd className="mt-1.5 font-mono text-sm tabular-nums text-ink-primary">
                    {item.value}
                  </dd>
                </div>
              ))}
            </dl>
          </Reveal>
        </div>

        {/* 4-column Engineering Capability Matrix */}
        <Reveal delayMs={120}>
          <div className="mt-14">
            <p className="font-mono text-[11px] tracking-wider text-ink-muted">
              CAPABILITY MATRIX · CORE DISCIPLINES
            </p>
            <div className="mt-4 grid grid-cols-1 gap-px overflow-hidden rounded-card border border-hairline bg-hairline sm:grid-cols-2 lg:grid-cols-4">
              {CAPABILITIES.map((cap) => (
                <div
                  key={cap.category}
                  className="flex flex-col justify-between gap-4 bg-surface p-5 transition-colors duration-150 ease-hairline hover:bg-surface-elevated"
                >
                  <div>
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-mono text-[10px] tracking-wider text-ink-muted">
                        {cap.category}
                      </span>
                      <PixelTrackIcon category={cap.category} size={16} />
                    </div>
                    <h3 className="mt-2.5 text-sm font-medium text-ink-primary">
                      {cap.title}
                    </h3>
                  </div>

                  <ul className="flex flex-wrap gap-1.5 border-t border-hairline pt-3">
                    {cap.tools.map((tool) => (
                      <li
                        key={tool}
                        className="rounded border border-hairline bg-canvas px-2 py-0.5 font-mono text-[10px] text-ink-secondary"
                      >
                        {tool}
                      </li>
                    ))}
                  </ul>
                </div>
              ))}
            </div>
          </div>
        </Reveal>
      </div>
    </section>
  );
}
