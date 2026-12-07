"use client";

import Image from "next/image";
import { useEffect, useRef, useState } from "react";
import { ProjectVisual } from "@/components/project-visuals";
import type {
  FilterCategory,
  ProjectCategory,
  ProjectEntry,
} from "@/lib/projects";
import { projects } from "@/lib/projects";

const FILTERS: FilterCategory[] = [
  "ALL",
  "THERMAL / CFD",
  "CHASSIS & FEA",
  "EMBEDDED & CONTROL",
  "VISUALS",
];

function categoryDotClass(category: ProjectCategory) {
  return category === "THERMAL / CFD" ? "bg-thermal" : "bg-cobalt";
}

export function WorkShowcase() {
  const [filter, setFilter] = useState<FilterCategory>("ALL");
  const [selectedProject, setSelectedProject] = useState<ProjectEntry | null>(
    null,
  );
  const dialogRef = useRef<HTMLDialogElement>(null);
  const triggerRef = useRef<HTMLButtonElement | null>(null);
  const shouldScrollHeroOnCloseRef = useRef(false);

  const visibleProjects =
    filter === "ALL"
      ? projects
      : projects.filter((project) => project.category === filter);

  useEffect(() => {
    if (selectedProject && dialogRef.current && !dialogRef.current.open) {
      dialogRef.current.showModal();
    }
  }, [selectedProject]);

  function handleOpenProject(
    project: ProjectEntry,
    triggerEl: HTMLButtonElement,
  ) {
    triggerRef.current = triggerEl;
    shouldScrollHeroOnCloseRef.current = false;
    setSelectedProject(project);
  }

  function handleDialogClose() {
    setSelectedProject(null);
    const shouldScrollHero = shouldScrollHeroOnCloseRef.current;
    shouldScrollHeroOnCloseRef.current = false;

    if (shouldScrollHero) {
      const prefersReducedMotion = window.matchMedia(
        "(prefers-reduced-motion: reduce)",
      ).matches;
      window.scrollTo({
        top: 0,
        behavior: prefersReducedMotion ? "auto" : "smooth",
      });
      return;
    }

    triggerRef.current?.focus({ preventScroll: true });
  }

  function handleInspectInHero() {
    shouldScrollHeroOnCloseRef.current = true;
    dialogRef.current?.close();
  }

  function handleDialogKeyDown(e: React.KeyboardEvent<HTMLDialogElement>) {
    if (e.key !== "Tab" || !dialogRef.current) return;
    const focusable = Array.from(
      dialogRef.current.querySelectorAll<HTMLElement>(
        'a[href], button:not([disabled]), [tabindex]:not([tabindex="-1"])',
      ),
    );
    if (focusable.length === 0) return;
    const first = focusable[0];
    const last = focusable[focusable.length - 1];

    if (e.shiftKey && document.activeElement === first) {
      e.preventDefault();
      last.focus();
    } else if (!e.shiftKey && document.activeElement === last) {
      e.preventDefault();
      first.focus();
    }
  }

  return (
    <section
      id="work"
      aria-labelledby="work-heading"
      className="border-t border-hairline bg-canvas px-5 py-16 md:px-8 md:py-24"
    >
      <div className="mx-auto max-w-[1440px]">
        <div className="flex flex-col gap-6 md:flex-row md:items-end md:justify-between">
          <div>
            <p className="font-mono text-[11px] tracking-wider text-ink-muted">
              01 / WORK
            </p>
            <h2
              id="work-heading"
              className="mt-2 text-2xl font-medium tracking-tight text-ink-primary md:text-3xl"
            >
              SELECTED WORK
            </h2>
          </div>

          <div
            role="group"
            aria-label="Filter projects by discipline"
            className="flex flex-wrap gap-2"
          >
            {FILTERS.map((item) => {
              const active = filter === item;
              return (
                <button
                  key={item}
                  type="button"
                  aria-pressed={active}
                  onClick={() => setFilter(item)}
                  className={`rounded-pill border px-3.5 py-1.5 font-mono text-[11px] transition-colors duration-150 ease-hairline ${
                    active
                      ? "border-cobalt bg-surface text-ink-primary"
                      : "border-hairline bg-canvas text-ink-secondary hover:text-ink-primary"
                  }`}
                >
                  {item}
                </button>
              );
            })}
          </div>
        </div>

        <div className="mt-10 grid grid-cols-1 gap-6 md:grid-cols-2">
          {visibleProjects.map((project) => {
            const has2DImage =
              project.bench.mode === "2d" && Boolean(project.bench.imagePath);

            return (
              <button
                key={project.id}
                type="button"
                data-project-card={project.index}
                onClick={(e) => handleOpenProject(project, e.currentTarget)}
                className="group flex flex-col overflow-hidden rounded-card border border-hairline bg-surface text-left transition-colors duration-150 ease-hairline hover:border-ink-secondary"
              >
                <div className="relative aspect-[16/10] w-full overflow-hidden border-b border-hairline bg-viewport">
                  {has2DImage && project.bench.mode === "2d" ? (
                    <Image
                      src={project.bench.imagePath}
                      alt={project.bench.alt}
                      fill
                      sizes="(max-width: 768px) 100vw, 50vw"
                      className="object-cover"
                    />
                  ) : (
                    <ProjectVisual category={project.category} />
                  )}
                </div>

                <div className="flex flex-1 flex-col justify-between gap-4 p-5 md:p-6">
                  <div>
                    <div className="flex items-center justify-between gap-3">
                      <span className="font-mono text-[11px] tabular-nums text-ink-secondary">
                        {project.index}
                      </span>
                      <span className="inline-flex items-center gap-2 font-mono text-[11px] text-ink-secondary">
                        <span
                          aria-hidden="true"
                          className={`h-1.5 w-1.5 shrink-0 rounded-full ${categoryDotClass(
                            project.category,
                          )}`}
                        />
                        {project.category}
                      </span>
                    </div>

                    <h3 className="mt-3 text-lg font-medium tracking-tight text-ink-primary md:text-xl">
                      {project.title}
                    </h3>

                    <p className="mt-2 font-mono text-xs text-ink-secondary">
                      {project.stack.join(" · ")}
                    </p>
                  </div>

                  {project.metrics.length > 0 && (
                    <dl className="flex flex-wrap gap-x-6 gap-y-2 border-t border-hairline pt-4">
                      {project.metrics.map((metric) => (
                        <div key={metric.label}>
                          <dt className="font-mono text-[10px] uppercase tracking-wider text-ink-secondary">
                            {metric.label}
                          </dt>
                          <dd
                            className={`mt-0.5 font-mono text-xs tabular-nums ${
                              metric.accent === "thermal"
                                ? "text-thermal"
                                : "text-ink-primary"
                            }`}
                          >
                            {metric.value}
                          </dd>
                        </div>
                      ))}
                    </dl>
                  )}
                </div>
              </button>
            );
          })}
        </div>
      </div>

      <dialog
        ref={dialogRef}
        aria-labelledby="project-dialog-title"
        onClose={handleDialogClose}
        onKeyDown={handleDialogKeyDown}
        onClick={(e) => {
          if (e.target === e.currentTarget) {
            e.currentTarget.close();
          }
        }}
        className="m-auto w-[min(calc(100vw-2rem),42rem)] max-h-[85svh] overflow-y-auto rounded-card border border-hairline bg-surface p-0 text-ink-primary backdrop:bg-canvas/80"
      >
        {selectedProject && (
          <div className="p-6 md:p-8">
            <div className="flex items-start justify-between gap-4 border-b border-hairline pb-4">
              <div>
                <div className="flex items-center gap-3 font-mono text-[11px] text-ink-secondary">
                  <span className="tabular-nums">{selectedProject.index}</span>
                  <span className="inline-flex items-center gap-2">
                    <span
                      aria-hidden="true"
                      className={`h-1.5 w-1.5 shrink-0 rounded-full ${categoryDotClass(
                        selectedProject.category,
                      )}`}
                    />
                    {selectedProject.category}
                  </span>
                </div>
                <h2
                  id="project-dialog-title"
                  className="mt-2 text-xl font-medium tracking-tight text-ink-primary md:text-2xl"
                >
                  {selectedProject.title}
                </h2>
              </div>

              <button
                type="button"
                onClick={() => dialogRef.current?.close()}
                aria-label="Close project details"
                className="shrink-0 rounded-pill border border-hairline bg-canvas px-3 py-1.5 font-mono text-[11px] text-ink-secondary transition-colors duration-150 ease-hairline hover:border-cobalt hover:text-ink-primary"
              >
                Close
              </button>
            </div>

            <p className="mt-5 text-sm leading-6 text-ink-secondary">
              {selectedProject.summary}
            </p>

            <ul className="mt-5 flex flex-wrap gap-2">
              {selectedProject.stack.map((item) => (
                <li
                  key={item}
                  className="rounded-pill border border-hairline bg-canvas px-3 py-1.5 font-mono text-[11px] text-ink-secondary"
                >
                  {item}
                </li>
              ))}
            </ul>

            {selectedProject.metrics.length > 0 && (
              <dl className="mt-6 flex flex-wrap gap-x-8 gap-y-3 border-t border-hairline pt-5">
                {selectedProject.metrics.map((metric) => (
                  <div key={metric.label}>
                    <dt className="font-mono text-[10px] uppercase tracking-wider text-ink-secondary">
                      {metric.label}
                    </dt>
                    <dd
                      className={`mt-1 font-mono text-sm tabular-nums ${
                        metric.accent === "thermal"
                          ? "text-thermal"
                          : "text-ink-primary"
                      }`}
                    >
                      {metric.value}
                    </dd>
                  </div>
                ))}
              </dl>
            )}

            {selectedProject.evidence.length > 0 && (
              <div className="mt-6 border-t border-hairline pt-5">
                <p className="font-mono text-[11px] uppercase tracking-wider text-ink-secondary">
                  Evidence
                </p>
                <ul className="mt-3 flex flex-col gap-2.5">
                  {selectedProject.evidence.map((link) => (
                    <li
                      key={`${selectedProject.id}-${link.label}`}
                      className="flex flex-wrap items-center gap-2.5 font-mono text-xs"
                    >
                      <a
                        href={link.href}
                        aria-label={`${link.label}${link.verified ? "" : ", evidence pending"}`}
                        className="text-ink-primary underline decoration-hairline underline-offset-4 transition-colors duration-150 ease-hairline hover:text-ink-secondary"
                      >
                        {link.label}
                      </a>
                      {!link.verified && (
                        <span className="rounded-pill border border-hairline bg-canvas px-2 py-0.5 text-[10px] text-ink-secondary">
                          PENDING
                        </span>
                      )}
                    </li>
                  ))}
                </ul>
              </div>
            )}

            {selectedProject.bench.mode === "3d" && (
              <div className="mt-6 flex justify-end border-t border-hairline pt-5">
                <button
                  type="button"
                  onClick={handleInspectInHero}
                  className="rounded-pill border border-cobalt bg-canvas px-4 py-2 font-mono text-xs text-ink-primary transition-colors duration-150 ease-hairline hover:bg-surface"
                >
                  [ Inspect in 3D Hero ]
                </button>
              </div>
            )}
          </div>
        )}
      </dialog>
    </section>
  );
}
