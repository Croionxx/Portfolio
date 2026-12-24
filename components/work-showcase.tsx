"use client";

import Image from "next/image";
import { useEffect, useRef, useState } from "react";
import { HairlineCardMedia } from "@/components/hairline-card-media";
import { HairlineHubFigure } from "@/components/hairline-hub-figure";
import { PixelTrackIcon } from "@/components/pixel-micro-ui";
import type {
  FilterCategory,
  ProjectCategory,
  ProjectEntry,
} from "@/lib/projects";
import { LEDGER_ITEMS, projects } from "@/lib/projects";

const FILTERS: FilterCategory[] = [
  "ALL",
  "THERMAL / CFD",
  "CHASSIS & CAD",
  "EMBEDDED & CONTROL",
  "SCI-COMPUTING",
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
    const dialog = dialogRef.current;
    if (selectedProject && dialog && !dialog.open) {
      dialog.showModal();
    }
    if (!selectedProject) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = prevOverflow;
    };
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
          {visibleProjects.map((project) => (
              <button
                key={project.id}
                type="button"
                data-project-card={project.index}
                onClick={(e) => handleOpenProject(project, e.currentTarget)}
                className="group flex flex-col overflow-hidden rounded-card border border-hairline bg-surface text-left transition-colors duration-150 ease-hairline hover:border-ink-secondary"
              >
                <HairlineCardMedia project={project} />

                <div className="flex flex-1 flex-col justify-between gap-4 p-5 md:p-6">
                  <div>
                    <div className="flex items-center justify-between gap-3">
                      <span className="font-mono text-[11px] tabular-nums text-ink-secondary">
                        {project.index}
                      </span>
                      <span className="inline-flex items-center gap-2 font-mono text-[11px] text-ink-secondary">
                        <PixelTrackIcon category={project.category} size={16} />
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
          ))}
        </div>

        <div className="mt-14 border-t border-hairline pt-10">
          <div className="flex flex-wrap items-baseline justify-between gap-2">
            <p className="font-mono text-[11px] tracking-wider text-ink-muted">
              ENGINEERING LEDGER · ADDITIONAL BUILDS &amp; PROPOSALS
            </p>
            <p className="font-mono text-[11px] tabular-nums text-ink-muted">
              {LEDGER_ITEMS.length} ENTRIES
            </p>
          </div>
          <ul className="mt-4 divide-y divide-hairline border-y border-hairline">
            {LEDGER_ITEMS.map((item) => (
              <li
                key={item.id}
                className="grid grid-cols-1 gap-2 py-3.5 md:grid-cols-12 md:items-center md:gap-4"
              >
                <div className="md:col-span-4">
                  {item.href ? (
                    <a
                      href={item.href}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-sm font-medium text-ink-primary underline decoration-hairline underline-offset-4 transition-colors duration-150 ease-hairline hover:text-ink-secondary"
                    >
                      {item.title}
                    </a>
                  ) : (
                    <span className="text-sm font-medium text-ink-primary">
                      {item.title}
                    </span>
                  )}
                </div>
                <div className="font-mono text-[11px] text-ink-secondary md:col-span-3">
                  {item.status}
                </div>
                <div className="font-mono text-[11px] tabular-nums text-ink-primary md:col-span-2">
                  {item.metric}
                </div>
                <div className="text-xs text-ink-secondary md:col-span-3">
                  {item.summary}
                </div>
              </li>
            ))}
          </ul>
        </div>
      </div>

      <dialog
        ref={dialogRef}
        aria-labelledby="project-dialog-title"
        onClose={handleDialogClose}
        onClick={(e) => {
          if (e.target === e.currentTarget) {
            e.currentTarget.close();
          }
        }}
        className="m-auto w-[min(calc(100vw-2rem),42rem)] max-h-[85svh] overflow-y-auto overscroll-contain rounded-card border border-hairline bg-surface p-0 text-ink-primary backdrop:bg-canvas/80"
      >
        {selectedProject && (
          <div className="p-6 md:p-8">
            <div className="flex items-start justify-between gap-4 border-b border-hairline pb-4">
              <div>
                <div className="flex items-center gap-3 font-mono text-[11px] text-ink-secondary">
                  <span className="tabular-nums">{selectedProject.index}</span>
                  <span className="inline-flex items-center gap-2">
                    <PixelTrackIcon
                      category={selectedProject.category}
                      size={16}
                    />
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

            {selectedProject.cardImage && (
              <figure className="mt-5">
                <div className="relative aspect-[16/10] w-full overflow-hidden rounded-card border border-hairline bg-viewport">
                  <Image
                    src={selectedProject.cardImage.src}
                    alt={selectedProject.cardImage.alt}
                    fill
                    sizes="(max-width: 768px) 100vw, 42rem"
                    className="object-cover"
                  />
                </div>
                {selectedProject.cardImage.caption && (
                  <figcaption className="mt-2 font-mono text-[11px] text-ink-muted">
                    {selectedProject.cardImage.caption}
                  </figcaption>
                )}
              </figure>
            )}

            <dl className="mt-6 space-y-4 border-t border-hairline pt-5">
              <div>
                <dt className="font-mono text-[10px] uppercase tracking-wider text-ink-muted">
                  Problem
                </dt>
                <dd className="mt-1 text-sm leading-6 text-ink-secondary">
                  {selectedProject.problem}
                </dd>
              </div>
              <div>
                <dt className="font-mono text-[10px] uppercase tracking-wider text-ink-muted">
                  Architecture
                </dt>
                <dd className="mt-1 text-sm leading-6 text-ink-secondary">
                  {selectedProject.architecture}
                </dd>
              </div>
              <div>
                <dt className="font-mono text-[10px] uppercase tracking-wider text-ink-muted">
                  Verification &amp; Limits
                </dt>
                <dd className="mt-1 text-sm leading-6 text-ink-secondary">
                  {selectedProject.verification}
                </dd>
              </div>
            </dl>

            {selectedProject.bench.mode === "3d" && <HairlineHubFigure />}

            {selectedProject.secondaryImages &&
              selectedProject.secondaryImages.length > 0 && (
                <div className="mt-6 space-y-4 border-t border-hairline pt-5">
                  {selectedProject.secondaryImages.map((media) => (
                    <figure key={media.src}>
                      <div className="relative aspect-[16/10] w-full overflow-hidden rounded-card border border-hairline bg-viewport">
                        <Image
                          src={media.src}
                          alt={media.alt}
                          fill
                          sizes="(max-width: 768px) 100vw, 42rem"
                          className="object-cover"
                        />
                      </div>
                      {media.caption && (
                        <figcaption className="mt-2 font-mono text-[11px] text-ink-muted">
                          {media.caption}
                        </figcaption>
                      )}
                    </figure>
                  ))}
                </div>
              )}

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
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-ink-primary underline decoration-hairline underline-offset-4 transition-colors duration-150 ease-hairline hover:text-ink-secondary"
                      >
                        {link.label}
                      </a>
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
