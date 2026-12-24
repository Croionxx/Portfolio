"use client";

import Image from "next/image";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { HairlineCardMedia } from "@/components/hairline-card-media";
import { HairlineHubFigure } from "@/components/hairline-hub-figure";
import { PixelTrackIcon } from "@/components/pixel-micro-ui";
import { Reveal } from "@/components/reveal";
import type {
  CardImage,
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

type WorkShowcaseProps = {
  externalOpenProjectId?: string | null;
  onExternalOpenHandled?: () => void;
};

export function WorkShowcase({
  externalOpenProjectId,
  onExternalOpenHandled,
}: WorkShowcaseProps) {
  const [filter, setFilter] = useState<FilterCategory>("ALL");
  const [selectedProject, setSelectedProject] = useState<ProjectEntry | null>(
    null,
  );
  const [activePlateIdx, setActivePlateIdx] = useState(0);
  const dialogRef = useRef<HTMLDialogElement>(null);
  const triggerRef = useRef<HTMLButtonElement | null>(null);
  const shouldScrollHeroOnCloseRef = useRef(false);

  const filterCounts = useMemo(() => {
    const counts: Record<FilterCategory, number> = {
      ALL: projects.length,
      "THERMAL / CFD": 0,
      "CHASSIS & CAD": 0,
      "EMBEDDED & CONTROL": 0,
      "SCI-COMPUTING": 0,
    };
    for (const p of projects) {
      counts[p.category] += 1;
    }
    return counts;
  }, []);

  const visibleProjects =
    filter === "ALL"
      ? projects
      : projects.filter((project) => project.category === filter);

  const modalPlates = useMemo<CardImage[]>(() => {
    if (!selectedProject) return [];
    const list: CardImage[] = [];
    if (selectedProject.cardImage) list.push(selectedProject.cardImage);
    if (selectedProject.secondaryImages) {
      list.push(...selectedProject.secondaryImages);
    }
    return list;
  }, [selectedProject]);

  const currentProjectIdx = selectedProject
    ? projects.findIndex((p) => p.id === selectedProject.id)
    : -1;

  const stepProject = useCallback(
    (delta: number) => {
      if (currentProjectIdx < 0) return;
      const nextIdx =
        (currentProjectIdx + delta + projects.length) % projects.length;
      setSelectedProject(projects[nextIdx]);
      setActivePlateIdx(0);
      if (dialogRef.current) {
        dialogRef.current.scrollTop = 0;
      }
    },
    [currentProjectIdx],
  );

  useEffect(() => {
    if (!externalOpenProjectId) return;
    const rafId = window.requestAnimationFrame(() => {
      const match = projects.find((p) => p.id === externalOpenProjectId);
      if (match) {
        const cardBtn = document.querySelector<HTMLButtonElement>(
          `[data-project-card="${match.index}"]`,
        );
        triggerRef.current = cardBtn;
        shouldScrollHeroOnCloseRef.current = false;
        setActivePlateIdx(0);
        setSelectedProject(match);
      }
      onExternalOpenHandled?.();
    });
    return () => window.cancelAnimationFrame(rafId);
  }, [externalOpenProjectId, onExternalOpenHandled]);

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
    setActivePlateIdx(0);
    setSelectedProject(project);
  }

  function handleDialogClose() {
    setSelectedProject(null);
    setActivePlateIdx(0);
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
    // Do not hijack arrows when focused inside the interactive HairlineHubFigure
    const activeEl = document.activeElement;
    if (activeEl && activeEl.getAttribute("role") === "img") return;

    if (e.key === "ArrowLeft") {
      e.preventDefault();
      stepProject(-1);
    } else if (e.key === "ArrowRight") {
      e.preventDefault();
      stepProject(1);
    }
  }

  const activePlate =
    modalPlates[Math.min(activePlateIdx, Math.max(0, modalPlates.length - 1))];

  return (
    <section
      id="work"
      aria-labelledby="work-heading"
      className="border-t border-hairline bg-canvas px-5 py-16 md:px-8 md:py-24"
    >
      <div className="mx-auto max-w-[1440px]">
        <Reveal>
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
                    className={`inline-flex items-center gap-2 rounded-pill border px-3.5 py-1.5 font-mono text-[11px] transition-colors duration-150 ease-hairline ${
                      active
                        ? "border-cobalt bg-surface text-ink-primary"
                        : "border-hairline bg-canvas text-ink-secondary hover:border-hairline-strong hover:text-ink-primary"
                    }`}
                  >
                    <span>{item}</span>
                    <span
                      className={`text-[10px] tabular-nums ${
                        active ? "text-cobalt" : "text-ink-muted"
                      }`}
                    >
                      {String(filterCounts[item]).padStart(2, "0")}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        </Reveal>

        <div className="mt-10 grid grid-cols-1 gap-6 md:grid-cols-2">
          {visibleProjects.map((project, idx) => (
            <Reveal key={project.id} delayMs={(idx % 2) * 70}>
              <button
                type="button"
                data-project-card={project.index}
                onClick={(e) => handleOpenProject(project, e.currentTarget)}
                className="group flex h-full w-full flex-col overflow-hidden rounded-card border border-hairline bg-surface text-left transition-colors duration-150 ease-hairline hover:border-hairline-strong hover:bg-surface-elevated"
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

                    <div className="mt-3 flex items-start justify-between gap-3">
                      <h3 className="text-lg font-medium tracking-tight text-ink-primary md:text-xl">
                        {project.title}
                      </h3>
                      <span
                        aria-hidden="true"
                        className="mt-1 shrink-0 font-mono text-xs text-ink-muted transition-transform duration-150 ease-hairline group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:text-cobalt"
                      >
                        ↗
                      </span>
                    </div>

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
            </Reveal>
          ))}
        </div>

        <Reveal>
          <div
            id="engineering-ledger"
            className="mt-14 border-t border-hairline pt-10"
          >
            <div className="flex flex-wrap items-baseline justify-between gap-2">
              <p className="font-mono text-[11px] tracking-wider text-ink-muted">
                ENGINEERING LEDGER · ADDITIONAL BUILDS &amp; PROPOSALS
              </p>
              <p className="font-mono text-[11px] tabular-nums text-ink-muted">
                {String(LEDGER_ITEMS.length).padStart(2, "0")} ENTRIES
              </p>
            </div>
            <ul className="mt-4 divide-y divide-hairline border-y border-hairline">
              {LEDGER_ITEMS.map((item, idx) => (
                <li
                  key={item.id}
                  className="group grid grid-cols-1 gap-2 px-2 py-3.5 transition-colors duration-150 ease-hairline hover:bg-surface/70 md:grid-cols-12 md:items-center md:gap-4 md:px-3"
                >
                  <div className="flex items-center gap-3 md:col-span-4">
                    <span className="font-mono text-[10px] tabular-nums text-ink-muted">
                      L{String(idx + 1).padStart(2, "0")}
                    </span>
                    {item.href ? (
                      <a
                        href={item.href}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1.5 text-sm font-medium text-ink-primary underline decoration-hairline underline-offset-4 transition-colors duration-150 ease-hairline hover:decoration-cobalt hover:text-ink-primary"
                      >
                        <span>{item.title}</span>
                        <span
                          aria-hidden="true"
                          className="font-mono text-[11px] text-ink-muted group-hover:text-cobalt"
                        >
                          ↗
                        </span>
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
                  <div className="text-xs leading-5 text-ink-secondary md:col-span-3">
                    {item.summary}
                  </div>
                </li>
              ))}
            </ul>
          </div>
        </Reveal>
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
        className="m-auto w-[min(calc(100vw-2rem),48rem)] max-h-[88svh] overflow-y-auto overscroll-contain rounded-card border border-hairline-strong bg-surface p-0 text-ink-primary backdrop:bg-canvas/85"
      >
        {selectedProject && (
          <div>
            {/* Sticky dossier header */}
            <div className="sticky top-0 z-10 flex items-start justify-between gap-4 border-b border-hairline bg-surface/95 px-6 py-4 backdrop-blur-sm md:px-8">
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-3 font-mono text-[11px] text-ink-secondary">
                  <span className="tabular-nums text-ink-primary">
                    DOSSIER {selectedProject.index}
                  </span>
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
                  className="mt-1.5 text-xl font-medium tracking-tight text-ink-primary md:text-2xl"
                >
                  {selectedProject.title}
                </h2>
              </div>

              <div className="flex shrink-0 items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => stepProject(-1)}
                  aria-label="Previous project dossier"
                  className="rounded-pill border border-hairline bg-canvas px-2.5 py-1.5 font-mono text-[11px] text-ink-secondary transition-colors duration-150 ease-hairline hover:border-hairline-strong hover:text-ink-primary"
                >
                  ←
                </button>
                <button
                  type="button"
                  onClick={() => stepProject(1)}
                  aria-label="Next project dossier"
                  className="rounded-pill border border-hairline bg-canvas px-2.5 py-1.5 font-mono text-[11px] text-ink-secondary transition-colors duration-150 ease-hairline hover:border-hairline-strong hover:text-ink-primary"
                >
                  →
                </button>
                <button
                  type="button"
                  onClick={() => dialogRef.current?.close()}
                  aria-label="Close project details"
                  className="rounded-pill border border-hairline bg-canvas px-3 py-1.5 font-mono text-[11px] text-ink-secondary transition-colors duration-150 ease-hairline hover:border-cobalt hover:text-ink-primary"
                >
                  Close
                </button>
              </div>
            </div>

            <div className="p-6 md:p-8">
              {/* Interactive Figure Plate Viewer */}
              {activePlate && (
                <figure>
                  <div className="relative aspect-[16/10] w-full overflow-hidden rounded-card border border-hairline bg-viewport">
                    <Image
                      key={activePlate.src}
                      src={activePlate.src}
                      alt={activePlate.alt}
                      fill
                      sizes="(max-width: 768px) 100vw, 48rem"
                      className="object-cover"
                    />
                    <div className="pointer-events-none absolute left-3 top-3 rounded-pill border border-hairline bg-surface/95 px-2.5 py-0.5 font-mono text-[10px] text-ink-secondary">
                      PLATE {String.fromCharCode(65 + activePlateIdx)} /{" "}
                      {String.fromCharCode(64 + modalPlates.length)}
                    </div>
                  </div>
                  <div className="mt-2.5 flex flex-wrap items-center justify-between gap-2">
                    {activePlate.caption && (
                      <figcaption className="font-mono text-[11px] text-ink-muted">
                        {activePlate.caption}
                      </figcaption>
                    )}
                    {modalPlates.length > 1 && (
                      <div
                        role="group"
                        aria-label="Switch project figure plates"
                        className="flex items-center gap-1.5"
                      >
                        {modalPlates.map((plate, idx) => (
                          <button
                            key={plate.src}
                            type="button"
                            aria-pressed={idx === activePlateIdx}
                            onClick={() => setActivePlateIdx(idx)}
                            className={`rounded-pill border px-2.5 py-0.5 font-mono text-[10px] transition-colors duration-150 ease-hairline ${
                              idx === activePlateIdx
                                ? "border-cobalt bg-canvas text-ink-primary"
                                : "border-hairline bg-canvas text-ink-muted hover:text-ink-primary"
                            }`}
                          >
                            PLATE {String.fromCharCode(65 + idx)}
                          </button>
                        ))}
                      </div>
                    )}
                  </div>
                </figure>
              )}

              {/* Verified Metrics Box Grid */}
              {selectedProject.metrics.length > 0 && (
                <dl className="mt-6 grid grid-cols-2 gap-px overflow-hidden rounded-card border border-hairline bg-hairline sm:grid-cols-4">
                  {selectedProject.metrics.map((metric) => (
                    <div key={metric.label} className="bg-canvas p-3.5">
                      <dt className="font-mono text-[10px] uppercase tracking-wider text-ink-muted">
                        {metric.label}
                      </dt>
                      <dd
                        className={`mt-1 font-mono text-xs tabular-nums ${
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

              {/* Structured Engineering Specification */}
              <dl className="mt-6 space-y-5 border-t border-hairline pt-6">
                <div className="grid grid-cols-1 gap-1.5 sm:grid-cols-12 sm:gap-4">
                  <dt className="font-mono text-[10px] uppercase tracking-wider text-ink-muted sm:col-span-3 sm:pt-1">
                    01 / Problem
                  </dt>
                  <dd className="text-sm leading-6 text-ink-secondary sm:col-span-9">
                    {selectedProject.problem}
                  </dd>
                </div>
                <div className="grid grid-cols-1 gap-1.5 border-t border-hairline/60 pt-4 sm:grid-cols-12 sm:gap-4">
                  <dt className="font-mono text-[10px] uppercase tracking-wider text-ink-muted sm:col-span-3 sm:pt-1">
                    02 / Architecture
                  </dt>
                  <dd className="text-sm leading-6 text-ink-secondary sm:col-span-9">
                    {selectedProject.architecture}
                  </dd>
                </div>
                <div className="grid grid-cols-1 gap-1.5 border-t border-hairline/60 pt-4 sm:grid-cols-12 sm:gap-4">
                  <dt className="font-mono text-[10px] uppercase tracking-wider text-ink-muted sm:col-span-3 sm:pt-1">
                    03 / Verification
                  </dt>
                  <dd className="text-sm leading-6 text-ink-secondary sm:col-span-9">
                    {selectedProject.verification}
                  </dd>
                </div>
              </dl>

              {selectedProject.bench.mode === "3d" && <HairlineHubFigure />}

              <ul className="mt-6 flex flex-wrap gap-2 border-t border-hairline pt-5">
                {selectedProject.stack.map((item) => (
                  <li
                    key={item}
                    className="rounded-pill border border-hairline bg-canvas px-3 py-1 font-mono text-[11px] text-ink-secondary"
                  >
                    {item}
                  </li>
                ))}
              </ul>

              {selectedProject.evidence.length > 0 && (
                <div className="mt-6 border-t border-hairline pt-5">
                  <p className="font-mono text-[11px] uppercase tracking-wider text-ink-muted">
                    Primary Evidence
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
                          className="inline-flex items-center gap-1.5 text-ink-primary underline decoration-hairline underline-offset-4 transition-colors duration-150 ease-hairline hover:decoration-cobalt"
                        >
                          <span>{link.label}</span>
                          <span aria-hidden="true" className="text-cobalt">
                            ↗
                          </span>
                        </a>
                      </li>
                    ))}
                  </ul>
                </div>
              )}

              <div className="mt-6 flex flex-wrap items-center justify-between gap-3 border-t border-hairline pt-5">
                <span className="font-mono text-[10px] text-ink-muted">
                  USE ← / → TO STEP DOSSIERS · ESC TO CLOSE
                </span>
                {selectedProject.bench.mode === "3d" && (
                  <button
                    type="button"
                    onClick={handleInspectInHero}
                    className="rounded-pill border border-cobalt bg-canvas px-4 py-2 font-mono text-xs text-ink-primary transition-colors duration-150 ease-hairline hover:bg-surface-elevated"
                  >
                    [ Inspect in 3D Hero ]
                  </button>
                )}
              </div>
            </div>
          </div>
        )}
      </dialog>
    </section>
  );
}
