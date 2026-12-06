"use client";

import { useEffect, useRef } from "react";
import type { ProjectEntry } from "@/lib/projects";
import { siteConfig } from "@/lib/site";
import { Viewport2D } from "@/components/viewport-2d";
import { Viewport3D } from "@/components/viewport-3d";

type HeroBenchProps = {
  project: ProjectEntry;
  isInspectingProject: boolean;
  onBackToProfile: () => void;
};

export function HeroBench({
  project,
  isInspectingProject,
  onBackToProfile,
}: HeroBenchProps) {
  const thermal = project.category === "THERMAL / CFD";
  const evidenceForMetric = (index: number) => project.evidence[index];
  const { profile } = siteConfig;
  const headingRef = useRef<HTMLHeadingElement>(null);
  const wasInspectingRef = useRef(false);

  useEffect(() => {
    if (isInspectingProject || wasInspectingRef.current) {
      headingRef.current?.focus({ preventScroll: true });
    }
    wasInspectingRef.current = isInspectingProject;
  }, [isInspectingProject, project.id]);

  return (
    <section
      aria-label={
        isInspectingProject
          ? "Inspection bench"
          : "Personal masthead and inspection bench"
      }
      className="flex min-h-[584px] items-center px-5 py-6 md:px-8"
    >
      <div className="mx-auto grid w-full max-w-[1440px] grid-cols-1 border-y border-hairline lg:grid-cols-12">
        <div className="flex min-h-[340px] flex-col justify-center border-b border-hairline px-5 py-6 md:min-h-[400px] md:px-7 lg:col-span-5 lg:min-h-0 lg:border-b-0 lg:border-r xl:px-8">
          {isInspectingProject ? (
            <>
              <div className="mb-4 flex items-center justify-between gap-3">
                <p className="font-mono text-[11px] tabular-nums text-ink-muted">
                  00 / INSPECTION BENCH
                </p>
                <button
                  type="button"
                  onClick={onBackToProfile}
                  className="whitespace-nowrap rounded-pill border border-hairline px-3 py-1.5 font-mono text-[10px] text-ink-secondary transition-colors duration-150 hover:border-cobalt hover:text-ink-primary"
                >
                  [ Back to Profile ]
                </button>
              </div>

              <div className="mb-3 inline-flex w-fit items-center gap-2 rounded-pill border border-hairline bg-surface px-3 py-1 font-mono text-[10px] text-ink-secondary">
                <span
                  aria-hidden="true"
                  className={`h-1.5 w-1.5 shrink-0 rounded-full ${
                    thermal ? "bg-thermal" : "bg-cobalt"
                  }`}
                />
                {project.category}
              </div>

              <h1
                ref={headingRef}
                tabIndex={-1}
                className="max-w-xl text-2xl font-medium leading-tight tracking-tight text-ink-primary focus:outline-none md:text-3xl"
              >
                {project.title}
              </h1>

              <ul className="mt-4 flex flex-wrap gap-2">
                {project.stack.map((item) => (
                  <li
                    key={item}
                    className="rounded-pill border border-hairline px-3 py-1.5 font-mono text-[10px] text-ink-secondary"
                  >
                    {item}
                  </li>
                ))}
              </ul>

              <p className="mt-4 max-w-lg text-sm leading-6 text-ink-secondary">
                {project.summary}
              </p>

              {project.metrics.length > 0 && (
                <dl className="mt-4 flex flex-wrap gap-x-6 gap-y-2.5">
                  {project.metrics.map((metric, index) => {
                    const evidence = evidenceForMetric(index);
                    return (
                      <div key={metric.label}>
                        <dt className="font-mono text-[10px] text-ink-muted">
                          {metric.label}
                        </dt>
                        <dd
                          className={`mt-1 text-sm tabular-nums ${
                            metric.accent === "thermal"
                              ? "text-thermal"
                              : "text-ink-primary"
                          }`}
                        >
                          {evidence ? (
                            <a
                              href={evidence.href}
                              title={
                                evidence.verified
                                  ? evidence.label
                                  : `${evidence.label} — evidence pending`
                              }
                              className="underline decoration-hairline underline-offset-4 transition-colors duration-150 hover:text-ink-secondary"
                            >
                              {metric.value}
                            </a>
                          ) : (
                            metric.value
                          )}
                        </dd>
                      </div>
                    );
                  })}
                </dl>
              )}
            </>
          ) : (
            <>
              <p className="mb-3 font-mono text-[11px] tabular-nums text-ink-muted">
                00 / MONOGRAPH · PUNEETH
              </p>

              <div className="mb-3 inline-flex w-fit max-w-full items-center gap-2 rounded-pill border border-hairline bg-surface px-3 py-1 font-mono text-[10px] leading-tight text-ink-secondary">
                <span
                  aria-hidden="true"
                  className="h-1.5 w-1.5 shrink-0 rounded-full bg-cobalt"
                />
                <span>{profile.status}</span>
              </div>

              <h1
                ref={headingRef}
                tabIndex={-1}
                className="max-w-xl text-2xl font-medium leading-tight tracking-tight text-ink-primary focus:outline-none md:text-3xl"
              >
                {profile.name}
              </h1>

              <p className="mt-1.5 font-mono text-xs text-ink-secondary">
                {profile.role}
              </p>

              <p className="mt-3.5 max-w-lg text-sm leading-6 text-ink-secondary">
                {profile.bio}
              </p>

              <dl className="mt-4 flex flex-wrap gap-x-5 gap-y-2.5">
                {profile.highlights.map((item) => (
                  <div key={item.label}>
                    <dt className="font-mono text-[10px] text-ink-muted">
                      {item.label}
                    </dt>
                    <dd className="mt-0.5 font-mono text-xs tabular-nums text-ink-primary">
                      {item.value}
                    </dd>
                  </div>
                ))}
              </dl>

              <p className="mt-4 border-t border-hairline pt-3 font-mono text-[10px] tabular-nums text-ink-muted">
                BENCH SPECIMEN {project.index} · {project.title}
              </p>
            </>
          )}
        </div>

        <div className="h-[360px] md:h-[440px] lg:col-span-7 lg:h-[456px]">
          {project.bench.mode === "3d" ? (
            <Viewport3D bench={project.bench} />
          ) : (
            <Viewport2D bench={project.bench} />
          )}
        </div>
      </div>
    </section>
  );
}
