"use client";

import { ChevronDown } from "lucide-react";
import { useState } from "react";
import type { FilterCategory, ProjectEntry } from "@/lib/projects";
import { projects } from "@/lib/projects";

type EngineeringLedgerProps = {
  activeProjectId: string;
  onLoadInBench: (projectId: string) => void;
};

const filters: FilterCategory[] = [
  "ALL",
  "THERMAL / CFD",
  "CHASSIS & FEA",
  "EMBEDDED & CONTROL",
  "VISUALS",
];

function categoryColor(project: ProjectEntry) {
  return project.category === "THERMAL / CFD" ? "bg-thermal" : "bg-cobalt";
}

function ProjectDrawer({
  project,
  expanded,
  loaded,
  onLoadInBench,
}: {
  project: ProjectEntry;
  expanded: boolean;
  loaded: boolean;
  onLoadInBench: (projectId: string) => void;
}) {
  return (
    <div
      className={`grid transition-[grid-template-rows] duration-150 ease-hairline ${
        expanded ? "grid-rows-[1fr]" : "grid-rows-[0fr]"
      }`}
      aria-hidden={!expanded}
      inert={!expanded}
    >
      <div className="min-h-0 overflow-hidden">
        <div className="grid gap-5 border-t border-hairline py-5 pl-0 md:pl-[4.5rem] lg:grid-cols-[minmax(0,1fr)_auto] lg:items-end">
          <div>
            <p className="max-w-3xl text-sm leading-6 text-ink-secondary">
              {project.summary}
            </p>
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
            {project.evidence.length > 0 && (
              <ul className="mt-4 flex flex-wrap gap-x-5 gap-y-2">
                {project.evidence.map((link) => (
                  <li
                    key={`${project.id}-${link.label}`}
                    className="flex items-center gap-2 font-mono text-[10px]"
                  >
                    <a
                      href={link.href}
                      className="text-ink-secondary underline decoration-hairline underline-offset-4 transition-colors duration-150 hover:text-ink-primary"
                      aria-label={`${link.label}${link.verified ? "" : ", evidence pending"}`}
                    >
                      {link.label}
                    </a>
                    {!link.verified && (
                      <span className="rounded-pill border border-hairline px-2 py-0.5 text-[9px] text-ink-muted">
                        PENDING
                      </span>
                    )}
                  </li>
                ))}
              </ul>
            )}
          </div>
          <button
            type="button"
            disabled={loaded}
            onClick={() => {
              onLoadInBench(project.id);
              const prefersReducedMotion = window.matchMedia(
                "(prefers-reduced-motion: reduce)",
              ).matches;
              window.scrollTo({
                top: 0,
                behavior: prefersReducedMotion ? "auto" : "smooth",
              });
            }}
            className={`w-fit rounded-pill border px-4 py-2 font-mono text-[10px] transition-colors duration-150 ${
              loaded
                ? "border-cobalt text-ink-primary"
                : "border-hairline text-ink-secondary hover:border-cobalt hover:text-ink-primary"
            }`}
          >
            {loaded ? "[ Loaded in Bench ]" : "[ Load in Bench ]"}
          </button>
        </div>
      </div>
    </div>
  );
}

export function EngineeringLedger({
  activeProjectId,
  onLoadInBench,
}: EngineeringLedgerProps) {
  const [filter, setFilter] = useState<FilterCategory>("ALL");
  const [expandedProjectId, setExpandedProjectId] = useState<string | null>(
    null,
  );
  const visibleProjects =
    filter === "ALL"
      ? projects
      : projects.filter((project) => project.category === filter);

  return (
    <section
      id="ledger"
      aria-labelledby="ledger-heading"
      className="border-t border-hairline"
    >
      <div className="mx-auto max-w-[1440px] px-5 py-8 md:px-8 md:py-10">
        <div className="mb-5 flex flex-col gap-4 xl:flex-row xl:items-center xl:justify-between">
          <h2
            id="ledger-heading"
            className="font-mono text-[11px] tabular-nums text-ink-muted"
          >
            01 / ENGINEERING LEDGER
          </h2>
          <div
            role="group"
            className="flex flex-wrap gap-2"
            aria-label="Filter projects by category"
          >
            {filters.map((item) => {
              const selected = filter === item;
              return (
                <button
                  key={item}
                  type="button"
                  aria-pressed={selected}
                  onClick={() => setFilter(item)}
                  className={`rounded-pill border px-3 py-2 font-mono text-[10px] transition-colors duration-150 ${
                    selected
                      ? "border-cobalt bg-surface text-ink-primary"
                      : "border-hairline text-ink-secondary hover:text-ink-primary"
                  }`}
                >
                  {item}
                </button>
              );
            })}
          </div>
        </div>

        <div className="divide-y divide-hairline border-y border-hairline">
          {visibleProjects.map((project) => {
            const expanded = expandedProjectId === project.id;
            const loaded = activeProjectId === project.id;
            const metric = project.metrics[0];
            const metricEvidence = project.evidence[0];
            return (
              <article key={project.id} className="py-4 md:py-0">
                <div className="grid w-full grid-cols-1 gap-3 text-left md:grid-cols-[3.5rem_minmax(12rem,1.35fr)_minmax(13rem,1.2fr)_minmax(10rem,0.9fr)_auto] md:items-center md:gap-4 md:py-5">
                  <span className="font-mono text-xs tabular-nums text-ink-muted">
                    {project.index}
                  </span>
                  <span className="flex min-w-0 flex-wrap items-center gap-x-3 gap-y-2">
                    <button
                      type="button"
                      aria-expanded={expanded}
                      aria-controls={`project-drawer-${project.id}`}
                      onClick={() =>
                        setExpandedProjectId(expanded ? null : project.id)
                      }
                      className="text-left font-medium text-sm text-ink-primary transition-colors duration-150 hover:text-ink-secondary"
                    >
                      {project.title}
                    </button>
                    <span className="inline-flex items-center gap-1.5 rounded-pill border border-hairline px-2.5 py-1 font-mono text-[9px] text-ink-secondary">
                      <span
                        aria-hidden="true"
                        className={`h-1.5 w-1.5 rounded-full ${categoryColor(project)}`}
                      />
                      {project.category}
                    </span>
                  </span>
                  <span className="min-w-0 break-words font-mono text-[10px] text-ink-muted">
                    {project.stack.join(" · ")}
                  </span>
                  <span
                    className={`font-mono text-xs tabular-nums ${
                      metric?.accent === "thermal"
                        ? "text-thermal"
                        : "text-ink-secondary"
                    }`}
                  >
                    {metric ? (
                      <>
                        {metric.label}:{" "}
                        {metricEvidence ? (
                          <a
                            href={metricEvidence.href}
                            title={
                              metricEvidence.verified
                                ? metricEvidence.label
                                : `${metricEvidence.label} — evidence pending`
                            }
                            className="underline decoration-hairline underline-offset-4 transition-colors duration-150 hover:text-ink-primary"
                          >
                            {metric.value}
                          </a>
                        ) : (
                          metric.value
                        )}
                      </>
                    ) : (
                      "—"
                    )}
                  </span>
                  <span className="flex items-center gap-3 md:justify-end">
                    {loaded && (
                      <span className="inline-flex items-center gap-1.5 whitespace-nowrap font-mono text-[9px] text-ink-secondary">
                        <span
                          aria-hidden="true"
                          className="h-1.5 w-1.5 rounded-full bg-cobalt"
                        />
                        IN BENCH
                      </span>
                    )}
                    <button
                      type="button"
                      aria-expanded={expanded}
                      aria-controls={`project-drawer-${project.id}`}
                      aria-label={`${expanded ? "Collapse" : "Expand"} ${project.title} details`}
                      onClick={() =>
                        setExpandedProjectId(expanded ? null : project.id)
                      }
                      className="rounded-pill p-1 transition-colors duration-150 hover:text-ink-primary"
                    >
                      <ChevronDown
                        aria-hidden="true"
                        className={`h-4 w-4 shrink-0 text-ink-muted transition-transform duration-150 ease-hairline ${
                          expanded ? "rotate-180" : ""
                        }`}
                      />
                    </button>
                  </span>
                </div>
                <div id={`project-drawer-${project.id}`}>
                  <ProjectDrawer
                    project={project}
                    expanded={expanded}
                    loaded={loaded}
                    onLoadInBench={onLoadInBench}
                  />
                </div>
              </article>
            );
          })}
        </div>
      </div>
    </section>
  );
}
