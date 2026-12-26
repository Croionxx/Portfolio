"use client";

import Image from "next/image";
import { useEffect, useRef, useState } from "react";
import { ArrowLeft, ArrowRight, ArrowUpRight, Maximize2, X } from "lucide-react";
import { HairlineCardMedia, isLightAsset } from "@/components/hairline-card-media";
import { HairlineHubFigure } from "@/components/hairline-hub-figure";
import { PixelTrackIcon } from "@/components/pixel-micro-ui";
import type {
  FilterCategory,
  ProjectCategory,
  ProjectEntry,
} from "@/lib/projects";
import { LEDGER_ITEMS, projects } from "@/lib/projects";
import { assetPath } from "@/lib/site";

const SUMMARIES: Record<string, string> = {
  "01": "Neural surrogate predicts 256×256 cold-plate fields in 35 ms vs. 15–20 min COMSOL CHT solves.",
  "02": "Dead-spindle hub, hollow axle FEA, 8 crash sims (-18% stress), and 14-DOF Baja vehicle dynamics.",
  "03": "Dependency-free C++ flight controller running a deterministic 500 Hz cascade PID loop.",
  "04": "5-domain ODE digital twin and NSGA-II optimizer cutting ignition coil mass by 40.1%.",
  "05": "Multi-threaded C + OpenMP Shack-Hartmann wavefront sensor centroiding pipeline for ISRO BAH.",
  "06": "Torque-limited BLDC knee brace with polycentric 4-bar linkage, firmware, and STEP assembly.",
};

const MATURITY: Record<string, string> = {
  "01": "PEER-REVIEWED",
  "02": "FABRICATED · 50+ PARTS",
  "03": "FIRMWARE · GITHUB",
  "04": "SIMULATION · 91 TESTS",
  "05": "PIPELINE · ISRO BAH",
  "06": "PROTOTYPE CAD · GITHUB",
};

const FILTERS: FilterCategory[] = [
  "ALL",
  "THERMAL / CFD",
  "CHASSIS & CAD",
  "EMBEDDED & CONTROL",
  "SCI-COMPUTING",
];

const TILE: Record<ProjectCategory, string> = {
  "THERMAL / CFD": "bg-[#ff7a45]",
  "CHASSIS & CAD": "bg-[#ffd23f]",
  "EMBEDDED & CONTROL": "bg-[#3fd9a4]",
  "SCI-COMPUTING": "bg-[#a9baff]",
};

function categoryDotClass(category: ProjectCategory) {
  return category === "THERMAL / CFD" ? "bg-thermal" : "bg-cobalt";
}

type LightboxMedia = {
  src: string;
  alt: string;
  caption?: string;
};

export function WorkShowcase() {
  const [filter, setFilter] = useState<FilterCategory>("ALL");
  const [selectedProject, setSelectedProject] = useState<ProjectEntry | null>(null);
  const [lightbox, setLightbox] = useState<LightboxMedia | null>(null);
  const dialogRef = useRef<HTMLDialogElement>(null);
  const scrollContainerRef = useRef<HTMLDivElement>(null);
  const triggerRef = useRef<HTMLButtonElement | null>(null);
  const shouldScrollHeroOnCloseRef = useRef(false);

  useEffect(() => {
    const show = () => {
      const found = projects.find((x) => window.location.hash === `#project/${x.id}`);
      if (found) setSelectedProject(found);
    };
    const timer = window.setTimeout(show, 0);
    window.addEventListener("hashchange", show);
    return () => {
      window.clearTimeout(timer);
      window.removeEventListener("hashchange", show);
    };
  }, []);

  const visibleProjects =
    filter === "ALL"
      ? projects
      : projects.filter((project) => project.category === filter);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (selectedProject && dialog && !dialog.open) {
      dialog.showModal();
    }
    if (selectedProject && scrollContainerRef.current) {
      scrollContainerRef.current.scrollTop = 0;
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
    triggerEl?: HTMLButtonElement,
  ) {
    if (triggerEl) triggerRef.current = triggerEl;
    shouldScrollHeroOnCloseRef.current = false;
    setLightbox(null);
    setSelectedProject(project);
    window.history.replaceState(null, "", `#project/${project.id}`);
  }

  function handleDialogClose() {
    setLightbox(null);
    setSelectedProject(null);
    window.history.replaceState(null, "", "#work");
    const shouldScrollHero = shouldScrollHeroOnCloseRef.current;
    shouldScrollHeroOnCloseRef.current = false;

    if (shouldScrollHero) {
      const prefersReducedMotion = window.matchMedia(
        "(prefers-reduced-motion: reduce)",
      ).matches;
      document.getElementById("hub")?.scrollIntoView({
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

  const currentIdx = selectedProject
    ? projects.findIndex((p) => p.id === selectedProject.id)
    : -1;
  const prevProject = currentIdx > 0 ? projects[currentIdx - 1] : null;
  const nextProject =
    currentIdx >= 0 && currentIdx < projects.length - 1
      ? projects[currentIdx + 1]
      : null;

  return (
    <section
      id="work"
      aria-labelledby="work-heading"
      className="sheet border-t border-hairline px-5 py-16 md:px-8 md:py-24"
    >
      <div className="mx-auto max-w-[1440px]">
        <div className="flex flex-col gap-6 md:flex-row md:items-end md:justify-between">
          <div>
            <p className="font-mono text-[11px] tracking-wider text-ink-muted">
              SHORT CARDS UPFRONT · FULL TECHNICAL BRIEFS ON CLICK
            </p>
            <h2
              id="work-heading"
              className="mt-2 text-4xl font-extrabold md:text-7xl"
            >
              Things I built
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

        {/* SHORT CARDS GRID */}
        <div className="mt-10 grid grid-cols-1 gap-6 md:grid-cols-2">
          {visibleProjects.map((project, i) => (
            <button
              key={project.id}
              type="button"
              data-project-card={project.index}
              onClick={(e) => handleOpenProject(project, e.currentTarget)}
              className={`${i === 0 ? "md:col-span-2 md:grid md:grid-cols-[1.3fr_1fr] " : "flex flex-col "}tile ${TILE[project.category]} group overflow-hidden text-left`}
            >
              <div className={i === 0 ? "md:border-r-2 md:border-[#141033] md:[&>div]:h-full md:[&>div]:border-b-0" : ""}>
                <HairlineCardMedia project={project} />
              </div>

              <div className="flex flex-1 flex-col justify-between gap-4 p-5 md:p-6">
                <div>
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <span className="font-mono text-[11px] font-medium tabular-nums text-ink-secondary">
                        {project.index}
                      </span>
                      {MATURITY[project.index] && (
                        <span className="rounded-pill border border-ink-primary/35 bg-canvas/35 px-2.5 py-0.5 font-mono text-[10px] font-medium tracking-wider text-ink-primary">
                          {MATURITY[project.index]}
                        </span>
                      )}
                    </div>
                    <span className="inline-flex items-center gap-1.5 font-mono text-[11px] text-ink-secondary">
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

                  <h3 className="mt-3 text-xl font-bold tracking-tight text-ink-primary md:text-2xl">
                    {project.title}
                  </h3>

                  <p className="mt-2 max-w-md text-sm leading-6 text-ink-secondary">
                    {SUMMARIES[project.index]}
                  </p>

                  <ul className="mt-3 flex flex-wrap gap-1.5" aria-label="Core stack">
                    {project.stack.slice(0, 3).map((tech) => (
                      <li
                        key={tech}
                        className="rounded-pill border border-ink-primary/25 bg-canvas/25 px-2.5 py-0.5 font-mono text-[10px] text-ink-primary"
                      >
                        {tech}
                      </li>
                    ))}
                  </ul>
                </div>

                <div>
                  {project.metrics.length > 0 && (
                    <dl className="flex flex-wrap gap-x-6 gap-y-2 border-t border-hairline pt-4">
                      {project.metrics.slice(0, i === 0 ? 3 : 2).map((metric) => (
                        <div key={metric.label}>
                          <dt className="font-mono text-[10px] uppercase tracking-wider text-ink-secondary">
                            {metric.label}
                          </dt>
                          <dd className="mt-0.5 font-mono text-xs font-medium tabular-nums text-ink-primary">
                            {metric.value}
                          </dd>
                        </div>
                      ))}
                    </dl>
                  )}

                  <div className="mt-4 flex items-center justify-between border-t border-hairline/70 pt-3 font-mono text-[11px] font-medium text-ink-primary">
                    <span>Read technical brief</span>
                    <ArrowRight className="h-3.5 w-3.5 transition-transform duration-150 group-hover:translate-x-1" aria-hidden="true" />
                  </div>
                </div>
              </div>
            </button>
          ))}
        </div>

        {/* ENGINEERING LEDGER */}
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

      {/* LONG TECHNICAL BRIEF — FULL-HEIGHT SLIDE-OVER DOSSIER */}
      <dialog
        ref={dialogRef}
        aria-labelledby="project-dialog-title"
        onClose={handleDialogClose}
        onClick={(e) => {
          if (e.target === e.currentTarget) {
            e.currentTarget.close();
          }
        }}
        className="ml-auto mr-0 my-0 h-[100svh] max-h-[100svh] w-[min(96vw,1120px)] max-w-none overflow-hidden border-l-2 border-ink-primary bg-canvas p-0 text-ink-primary backdrop:bg-[#0b0c0e]/75 backdrop:backdrop-blur-xs"
      >
        {selectedProject && (
          <div className="flex h-full flex-col">
            {/* Sticky Brief Top Bar */}
            <div className="flex shrink-0 items-center justify-between gap-4 border-b border-hairline bg-canvas px-5 py-3.5 md:px-8">
              <div className="flex flex-wrap items-center gap-2.5 font-mono text-[11px] text-ink-secondary">
                <span className="font-semibold tabular-nums text-ink-primary">
                  BRIEF {selectedProject.index} / 06
                </span>
                <span aria-hidden="true">·</span>
                <span>{selectedProject.category}</span>
                {MATURITY[selectedProject.index] && (
                  <>
                    <span aria-hidden="true">·</span>
                    <span className="rounded-pill border border-hairline bg-surface px-2.5 py-0.5 text-[10px] text-ink-primary">
                      {MATURITY[selectedProject.index]}
                    </span>
                  </>
                )}
              </div>

              <button
                type="button"
                onClick={() => dialogRef.current?.close()}
                aria-label="Close technical brief"
                className="inline-flex items-center gap-1.5 rounded-pill border border-hairline bg-surface px-3.5 py-1.5 font-mono text-[11px] text-ink-primary transition-colors hover:border-ink-primary"
              >
                <X className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Close</span>
              </button>
            </div>

            {/* Scrollable Editorial Body */}
            <div
              ref={scrollContainerRef}
              className="flex-1 overflow-y-auto overscroll-contain px-5 py-8 md:px-10 md:py-10"
            >
              {/* Title & Thesis */}
              <header className="max-w-3xl">
                <h2
                  id="project-dialog-title"
                  className="text-3xl font-extrabold tracking-tight text-ink-primary md:text-5xl"
                >
                  {selectedProject.title}
                </h2>
                <p className="mt-4 text-base leading-7 text-ink-secondary md:text-lg">
                  {selectedProject.summary}
                </p>
              </header>

              {/* Spec Strip */}
              <dl className="mt-7 grid grid-cols-2 gap-4 rounded-2xl border border-hairline bg-surface p-4 sm:grid-cols-4 md:p-5">
                {selectedProject.metrics.map((metric) => (
                  <div key={metric.label}>
                    <dt className="font-mono text-[10px] uppercase tracking-wider text-ink-muted">
                      {metric.label}
                    </dt>
                    <dd
                      className={`mt-1 font-mono text-sm font-medium tabular-nums ${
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

              {/* Full-Width Uncropped Hero Plate + Zoom / 3D Toolbar */}
              {selectedProject.cardImage && (
                <figure className="mt-8">
                  <div
                    className={`relative overflow-hidden rounded-2xl border border-hairline ${
                      isLightAsset(selectedProject.cardImage.src)
                        ? "bg-[#f8f8f6]"
                        : "bg-[#0e1015]"
                    }`}
                  >
                    <div className="relative aspect-[16/10] w-full p-4 md:p-6">
                      <div className="relative h-full w-full">
                        <Image
                          src={assetPath(selectedProject.cardImage.src)}
                          alt={selectedProject.cardImage.alt}
                          fill
                          sizes="(max-width: 1120px) 92vw, 1020px"
                          className="object-contain"
                        />
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center justify-between gap-2 border-t border-hairline/60 bg-surface/95 px-4 py-2.5 font-mono text-[11px] text-ink-secondary">
                      <span>
                        FIG {selectedProject.index}.1 — {selectedProject.cardImage.caption ?? selectedProject.title}
                      </span>
                      <div className="flex items-center gap-2">
                        {selectedProject.bench.mode === "3d" && (
                          <button
                            type="button"
                            onClick={handleInspectInHero}
                            className="inline-flex items-center gap-1 rounded-pill border border-cobalt bg-canvas px-3 py-1 text-[11px] font-medium text-ink-primary transition-colors hover:bg-surface"
                          >
                            <span>Inspect full vehicle in 3D</span>
                            <ArrowUpRight className="h-3 w-3" aria-hidden="true" />
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() =>
                            setLightbox({
                              src: selectedProject.cardImage!.src,
                              alt: selectedProject.cardImage!.alt,
                              caption: selectedProject.cardImage!.caption,
                            })
                          }
                          className="inline-flex items-center gap-1 rounded-pill border border-hairline bg-canvas px-3 py-1 text-[11px] text-ink-primary transition-colors hover:border-ink-primary"
                        >
                          <Maximize2 className="h-3 w-3" aria-hidden="true" />
                          <span>Zoom</span>
                        </button>
                      </div>
                    </div>
                  </div>
                </figure>
              )}

              {/* 2-Column Editorial Long Brief */}
              <div className="mt-10 grid grid-cols-1 gap-8 border-t border-hairline pt-8 lg:grid-cols-[190px_1fr]">
                {/* Left Sticky Section Rail */}
                <aside className="hidden lg:block">
                  <nav aria-label="Brief sections" className="sticky top-4 space-y-2 font-mono text-[11px] text-ink-muted">
                    <p className="uppercase tracking-wider text-ink-primary">Brief Outline</p>
                    <a href="#brief-problem" className="block hover:text-ink-primary">01 · Problem</a>
                    <a href="#brief-architecture" className="block hover:text-ink-primary">02 · Architecture</a>
                    <a href="#brief-verification" className="block hover:text-ink-primary">03 · Verification &amp; Limits</a>
                    <a href="#brief-evidence" className="block hover:text-ink-primary">04 · Stack &amp; Evidence</a>
                  </nav>
                </aside>

                {/* Right Reading Column */}
                <div className="max-w-[68ch] space-y-10">
                  <section id="brief-problem">
                    <p className="font-mono text-[11px] uppercase tracking-wider text-ink-muted">
                      01 · Problem &amp; Constraints
                    </p>
                    <p className="mt-2.5 text-[15px] leading-7 text-ink-primary">
                      {selectedProject.problem}
                    </p>
                  </section>

                  <section id="brief-architecture" className="border-t border-hairline pt-8">
                    <p className="font-mono text-[11px] uppercase tracking-wider text-ink-muted">
                      02 · Architecture &amp; Engineering Method
                    </p>
                    <p className="mt-2.5 text-[15px] leading-7 text-ink-primary">
                      {selectedProject.architecture}
                    </p>
                    {selectedProject.bench.mode === "3d" && (
                      <div className="stage mt-6 overflow-hidden rounded-2xl border border-hairline">
                        <HairlineHubFigure />
                      </div>
                    )}
                  </section>

                  <section id="brief-verification" className="border-t border-hairline pt-8">
                    <p className="font-mono text-[11px] uppercase tracking-wider text-ink-muted">
                      03 · Verification, Results &amp; Limits
                    </p>
                    <div className="mt-3 rounded-xl border border-hairline bg-surface p-5">
                      <p className="text-[15px] leading-7 text-ink-primary">
                        {selectedProject.verification}
                      </p>
                    </div>
                  </section>

                  {selectedProject.secondaryImages && selectedProject.secondaryImages.length > 0 && (
                    <section className="space-y-6 border-t border-hairline pt-8">
                      <p className="font-mono text-[11px] uppercase tracking-wider text-ink-muted">
                        Supporting Plates
                      </p>
                      {selectedProject.secondaryImages.map((media, idx) => (
                        <figure key={media.src}>
                          <div
                            className={`relative overflow-hidden rounded-2xl border border-hairline ${
                              isLightAsset(media.src) ? "bg-[#f8f8f6]" : "bg-[#0e1015]"
                            }`}
                          >
                            <div className="relative aspect-[16/10] w-full p-4">
                              <div className="relative h-full w-full">
                                <Image
                                  src={assetPath(media.src)}
                                  alt={media.alt}
                                  fill
                                  sizes="(max-width: 768px) 92vw, 720px"
                                  className="object-contain"
                                />
                              </div>
                            </div>
                            <div className="flex items-center justify-between gap-2 border-t border-hairline/60 bg-surface/95 px-4 py-2 font-mono text-[11px] text-ink-secondary">
                              <span>
                                FIG {selectedProject.index}.{idx + 2} — {media.caption ?? media.alt}
                              </span>
                              <button
                                type="button"
                                onClick={() => setLightbox(media)}
                                className="inline-flex items-center gap-1 rounded-pill border border-hairline bg-canvas px-2.5 py-0.5 text-[10px] text-ink-primary hover:border-ink-primary"
                              >
                                <Maximize2 className="h-3 w-3" aria-hidden="true" />
                                <span>Zoom</span>
                              </button>
                            </div>
                          </div>
                        </figure>
                      ))}
                    </section>
                  )}

                  <section id="brief-evidence" className="border-t border-hairline pt-8">
                    <p className="font-mono text-[11px] uppercase tracking-wider text-ink-muted">
                      04 · Core Stack &amp; Primary Evidence
                    </p>
                    <ul className="mt-3 flex flex-wrap gap-2">
                      {selectedProject.stack.map((item) => (
                        <li
                          key={item}
                          className="rounded-pill border border-hairline bg-surface px-3 py-1.5 font-mono text-xs text-ink-primary"
                        >
                          {item}
                        </li>
                      ))}
                    </ul>

                    {selectedProject.evidence.length > 0 && (
                      <ul className="mt-5 space-y-2.5">
                        {selectedProject.evidence.map((link) => (
                          <li key={`${selectedProject.id}-${link.label}`}>
                            <a
                              href={link.href}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="inline-flex items-center gap-2 rounded-xl border border-hairline bg-surface px-4 py-2.5 font-mono text-xs font-medium text-ink-primary transition-colors hover:border-cobalt"
                            >
                              <span>{link.label}</span>
                              <ArrowUpRight className="h-3.5 w-3.5 text-cobalt" aria-hidden="true" />
                            </a>
                          </li>
                        ))}
                      </ul>
                    )}
                  </section>
                </div>
              </div>
            </div>

            {/* Monograph Prev / Next Footer */}
            <div className="flex shrink-0 items-center justify-between gap-4 border-t border-hairline bg-surface px-5 py-3 md:px-8">
              {prevProject ? (
                <button
                  type="button"
                  onClick={() => handleOpenProject(prevProject)}
                  className="inline-flex items-center gap-2 font-mono text-xs text-ink-primary hover:underline"
                >
                  <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>
                    {prevProject.index} · {prevProject.title}
                  </span>
                </button>
              ) : (
                <span />
              )}

              {nextProject ? (
                <button
                  type="button"
                  onClick={() => handleOpenProject(nextProject)}
                  className="inline-flex items-center gap-2 font-mono text-xs text-ink-primary hover:underline"
                >
                  <span>
                    {nextProject.index} · {nextProject.title}
                  </span>
                  <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                </button>
              ) : (
                <span />
              )}
            </div>

            {/* Full-Resolution Lightbox Overlay */}
            {lightbox && (
              <div
                role="dialog"
                aria-label="Full resolution figure"
                onClick={() => setLightbox(null)}
                className="fixed inset-0 z-50 flex flex-col items-center justify-center bg-[#0b0c0e]/92 p-4 backdrop-blur-sm md:p-8"
              >
                <div
                  onClick={(e) => e.stopPropagation()}
                  className={`relative flex max-h-[86svh] w-full max-w-6xl flex-col overflow-hidden rounded-2xl border border-white/15 ${
                    isLightAsset(lightbox.src) ? "bg-[#f8f8f6]" : "bg-[#0e1015]"
                  }`}
                >
                  <div className="relative h-[74svh] w-full p-4 md:p-6">
                    <Image
                      src={assetPath(lightbox.src)}
                      alt={lightbox.alt}
                      fill
                      sizes="95vw"
                      className="object-contain"
                    />
                  </div>
                  <div className="flex items-center justify-between gap-4 border-t border-white/10 bg-[#0b0c0e] px-5 py-3 font-mono text-xs text-[#f2f4f8]">
                    <span>{lightbox.caption ?? lightbox.alt}</span>
                    <button
                      type="button"
                      onClick={() => setLightbox(null)}
                      className="rounded-pill border border-white/25 px-3 py-1 text-[11px] hover:border-white"
                    >
                      Close
                    </button>
                  </div>
                </div>
              </div>
            )}
          </div>
        )}
      </dialog>
    </section>
  );
}
