"use client";

import Image from "next/image";
import { useEffect, useRef, useState } from "react";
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

function DomainTechnicalVisual({ category }: { category: ProjectCategory }) {
  if (category === "THERMAL / CFD") {
    return (
      <svg
        viewBox="0 0 640 400"
        className="h-full w-full"
        aria-hidden="true"
        role="img"
      >
        <rect width="640" height="400" fill="#0e1015" />
        {/* Datum grid */}
        <g stroke="#23262f" strokeWidth="1">
          <line x1="80" y1="40" x2="80" y2="360" />
          <line x1="200" y1="40" x2="200" y2="360" />
          <line x1="320" y1="40" x2="320" y2="360" />
          <line x1="440" y1="40" x2="440" y2="360" />
          <line x1="560" y1="40" x2="560" y2="360" />
          <line x1="40" y1="100" x2="600" y2="100" />
          <line x1="40" y1="200" x2="600" y2="200" />
          <line x1="40" y1="300" x2="600" y2="300" />
        </g>
        {/* Cold plate perimeter & manifolds */}
        <rect
          x="110"
          y="78"
          width="420"
          height="244"
          rx="6"
          fill="#121418"
          stroke="#757c8c"
          strokeWidth="1.5"
        />
        <rect
          x="76"
          y="108"
          width="34"
          height="36"
          fill="#121418"
          stroke="#225bff"
          strokeWidth="1.5"
        />
        <rect
          x="530"
          y="256"
          width="34"
          height="36"
          fill="#121418"
          stroke="#f97316"
          strokeWidth="1.5"
        />
        {/* Serpentine interstitial micro-channels */}
        <path
          d="M 110 126 L 492 126 L 492 162 L 148 162 L 148 200 L 492 200 L 492 238 L 148 238 L 148 274 L 530 274"
          fill="none"
          stroke="#f97316"
          strokeWidth="3"
          strokeLinecap="square"
        />
        <path
          d="M 110 126 L 260 126"
          fill="none"
          stroke="#225bff"
          strokeWidth="3"
        />
        {/* Cylindrical cell array */}
        <g fill="#0e1015" stroke="#8a91a0" strokeWidth="1.25">
          {[175, 247, 319, 391, 463].map((cx) =>
            [108, 181, 254, 292].map((cy, idx) =>
              idx < 3 ? (
                <circle key={`${cx}-${cy}`} cx={cx} cy={cy} r="20" />
              ) : null,
            ),
          )}
        </g>
        {/* Thermal hotspot rings */}
        <circle
          cx="463"
          cy="254"
          r="26"
          fill="none"
          stroke="#f97316"
          strokeWidth="1.25"
          strokeDasharray="4 4"
        />
        <circle
          cx="391"
          cy="254"
          r="26"
          fill="none"
          stroke="#f97316"
          strokeWidth="1"
          strokeDasharray="4 4"
        />
        <text
          x="124"
          y="64"
          fill="#8a91a0"
          fontFamily="monospace"
          fontSize="11"
        >
          INLET 298 K · 2.5D CONJUGATE CHT
        </text>
        <text
          x="412"
          y="344"
          fill="#f97316"
          fontFamily="monospace"
          fontSize="11"
        >
          OUTLET ΔT BOUNDARY
        </text>
      </svg>
    );
  }

  if (category === "CHASSIS & FEA") {
    return (
      <svg
        viewBox="0 0 640 400"
        className="h-full w-full"
        aria-hidden="true"
        role="img"
      >
        <rect width="640" height="400" fill="#0e1015" />
        {/* Orthographic centerlines */}
        <g stroke="#23262f" strokeWidth="1">
          <line x1="220" y1="30" x2="220" y2="370" />
          <line x1="40" y1="200" x2="600" y2="200" />
          <line x1="450" y1="30" x2="450" y2="370" />
        </g>
        {/* Hub flange & PCD */}
        <circle
          cx="220"
          cy="200"
          r="118"
          fill="#121418"
          stroke="#8a91a0"
          strokeWidth="1.5"
        />
        <circle
          cx="220"
          cy="200"
          r="82"
          fill="none"
          stroke="#757c8c"
          strokeWidth="1"
          strokeDasharray="6 4"
        />
        <circle
          cx="220"
          cy="200"
          r="46"
          fill="#0e1015"
          stroke="#f2f4f8"
          strokeWidth="1.5"
        />
        <circle
          cx="220"
          cy="200"
          r="24"
          fill="#0b0c0e"
          stroke="#225bff"
          strokeWidth="1.5"
        />
        {/* 4x100 bolt circle */}
        {[
          [220, 118],
          [302, 200],
          [220, 282],
          [138, 200],
        ].map(([bx, by]) => (
          <g key={`${bx}-${by}`}>
            <circle
              cx={bx}
              cy={by}
              r="11"
              fill="#0e1015"
              stroke="#f2f4f8"
              strokeWidth="1.25"
            />
            <circle cx={bx} cy={by} r="3" fill="#225bff" />
          </g>
        ))}
        {/* Section view & chassis triangulation */}
        <rect
          x="388"
          y="108"
          width="174"
          height="184"
          fill="#121418"
          stroke="#8a91a0"
          strokeWidth="1.5"
        />
        <path
          d="M 388 108 L 562 200 L 388 292 M 446 108 L 446 292 M 504 108 L 504 292"
          fill="none"
          stroke="#757c8c"
          strokeWidth="1.25"
        />
        <line
          x1="388"
          y1="200"
          x2="562"
          y2="200"
          stroke="#225bff"
          strokeWidth="2"
        />
        <text
          x="388"
          y="88"
          fill="#8a91a0"
          fontFamily="monospace"
          fontSize="11"
        >
          DEAD-SPINDLE SECTION · 4×100 PCD
        </text>
        <text
          x="388"
          y="324"
          fill="#8a91a0"
          fontFamily="monospace"
          fontSize="11"
        >
          CALCULIX / ANSYS EXPLICIT
        </text>
      </svg>
    );
  }

  if (category === "EMBEDDED & CONTROL") {
    return (
      <svg
        viewBox="0 0 640 400"
        className="h-full w-full"
        aria-hidden="true"
        role="img"
      >
        <rect width="640" height="400" fill="#0e1015" />
        {/* Oscilloscope grid */}
        <g stroke="#23262f" strokeWidth="1">
          {[120, 200, 280, 360, 440, 520].map((x) => (
            <line key={x} x1={x} y1="150" x2={x} y2="330" />
          ))}
          {[180, 220, 260, 300].map((y) => (
            <line key={y} x1="80" y1={y} x2="560" y2={y} />
          ))}
        </g>
        {/* Control blocks */}
        <g fill="#121418" stroke="#8a91a0" strokeWidth="1.25">
          <rect x="80" y="64" width="112" height="46" rx="4" />
          <rect x="256" y="64" width="128" height="46" rx="4" />
          <rect x="448" y="64" width="112" height="46" rx="4" />
        </g>
        <path
          d="M 192 87 L 256 87 M 384 87 L 448 87"
          stroke="#225bff"
          strokeWidth="1.75"
        />
        <text x="104" y="91" fill="#f2f4f8" fontFamily="monospace" fontSize="11">
          STM32F411
        </text>
        <text x="278" y="91" fill="#f2f4f8" fontFamily="monospace" fontSize="11">
          TORQUE LOOP
        </text>
        <text x="472" y="91" fill="#f2f4f8" fontFamily="monospace" fontSize="11">
          UNITY HIL
        </text>
        {/* Target setpoint step */}
        <polyline
          points="80,290 190,290 190,196 560,196"
          fill="none"
          stroke="#757c8c"
          strokeWidth="1.5"
          strokeDasharray="5 4"
        />
        {/* Damped response waveform */}
        <path
          d="M 80 290 L 190 290 C 215 290, 232 176, 264 184 C 292 192, 312 204, 344 198 C 384 194, 424 196, 560 196"
          fill="none"
          stroke="#225bff"
          strokeWidth="2.5"
        />
        <text
          x="80"
          y="356"
          fill="#8a91a0"
          fontFamily="monospace"
          fontSize="11"
        >
          CLOSED-LOOP FFB TORQUE RESPONSE
        </text>
      </svg>
    );
  }

  return (
    <svg
      viewBox="0 0 640 400"
      className="h-full w-full"
      aria-hidden="true"
      role="img"
    >
      <rect width="640" height="400" fill="#0e1015" />
      <g stroke="#23262f" strokeWidth="1">
        <line x1="60" y1="310" x2="580" y2="310" />
        <line x1="120" y1="260" x2="520" y2="260" />
        <line x1="180" y1="210" x2="460" y2="210" />
        <line x1="320" y1="50" x2="320" y2="350" />
      </g>
      {/* Isometric wireframe cube */}
      <polygon
        points="320,86 440,148 440,268 320,330 200,268 200,148"
        fill="#121418"
        stroke="#8a91a0"
        strokeWidth="1.5"
      />
      <path
        d="M 200 148 L 320 210 L 440 148 M 320 210 L 320 330"
        fill="none"
        stroke="#8a91a0"
        strokeWidth="1.25"
      />
      <circle
        cx="320"
        cy="208"
        r="64"
        fill="none"
        stroke="#225bff"
        strokeWidth="2"
      />
      <circle
        cx="320"
        cy="208"
        r="4"
        fill="#225bff"
      />
      <text x="72" y="356" fill="#8a91a0" fontFamily="monospace" fontSize="11">
        DETERMINISTIC WEBGL · THREE.JS R128
      </text>
    </svg>
  );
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
                    <DomainTechnicalVisual category={project.category} />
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
