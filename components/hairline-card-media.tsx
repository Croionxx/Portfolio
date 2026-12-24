"use client";

import Image from "next/image";
import type React from "react";
import { useEffect, useRef, useState } from "react";
import { SchematicPlate } from "@/components/schematic-plate";
import type { ProjectEntry } from "@/lib/projects";

function clamp01(value: number) {
  return Math.min(1, Math.max(0, value));
}

export function HairlineCardMedia({ project }: { project: ProjectEntry }) {
  const frameRef = useRef<HTMLDivElement>(null);
  const parallaxRef = useRef<HTMLDivElement>(null);
  const vlineRef = useRef<HTMLDivElement>(null);
  const hlineRef = useRef<HTMLDivElement>(null);
  const reticleRef = useRef<HTMLDivElement>(null);
  const overlayRef = useRef<HTMLDivElement>(null);
  const coordsRef = useRef<HTMLSpanElement>(null);

  const [interactiveEnabled, setInteractiveEnabled] = useState(false);

  useEffect(() => {
    const coarseMq = window.matchMedia("(pointer: coarse)");
    const reducedMq = window.matchMedia("(prefers-reduced-motion: reduce)");

    const updateCapability = () => {
      const enabled = !coarseMq.matches && !reducedMq.matches;
      setInteractiveEnabled(enabled);
      if (!enabled) {
        if (parallaxRef.current) {
          parallaxRef.current.style.transform = "none";
        }
        if (overlayRef.current) {
          overlayRef.current.style.opacity = "0";
        }
      }
    };

    updateCapability();
    coarseMq.addEventListener("change", updateCapability);
    reducedMq.addEventListener("change", updateCapability);

    return () => {
      coarseMq.removeEventListener("change", updateCapability);
      reducedMq.removeEventListener("change", updateCapability);
    };
  }, []);

  const thermal = project.category === "THERMAL / CFD";
  const accentLineClass = thermal ? "bg-thermal" : "bg-cobalt";
  const bracketHoverClass = thermal
    ? "group-hover:border-thermal/80"
    : "group-hover:border-cobalt/80";
  const fallbackImageSrc =
    project.bench.mode === "2d" && project.bench.imagePath
      ? project.bench.imagePath
      : null;
  const resolvedImage = project.cardImage
    ? { src: project.cardImage.src, alt: project.cardImage.alt }
    : fallbackImageSrc && project.bench.mode === "2d"
      ? { src: fallbackImageSrc, alt: project.bench.alt }
      : null;

  function handlePointerMove(event: React.PointerEvent<HTMLDivElement>) {
    if (!interactiveEnabled || event.pointerType === "touch") return;
    const frame = frameRef.current;
    if (!frame) return;

    const rect = frame.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) return;

    const localX = Math.min(rect.width, Math.max(0, event.clientX - rect.left));
    const localY = Math.min(rect.height, Math.max(0, event.clientY - rect.top));
    const nx = clamp01(localX / rect.width);
    const ny = clamp01(localY / rect.height);

    const tx = (0.5 - nx) * 12;
    const ty = (0.5 - ny) * 12;

    if (parallaxRef.current) {
      parallaxRef.current.style.transform = `translate3d(${tx.toFixed(2)}px, ${ty.toFixed(2)}px, 0)`;
    }
    if (vlineRef.current) {
      vlineRef.current.style.transform = `translate3d(${localX.toFixed(1)}px, 0, 0)`;
    }
    if (hlineRef.current) {
      hlineRef.current.style.transform = `translate3d(0, ${localY.toFixed(1)}px, 0)`;
    }
    if (reticleRef.current) {
      reticleRef.current.style.transform = `translate3d(${localX.toFixed(1)}px, ${localY.toFixed(1)}px, 0)`;
    }
    if (coordsRef.current) {
      coordsRef.current.textContent = `X ${nx.toFixed(2)} · Y ${ny.toFixed(2)}`;
    }
    if (overlayRef.current) {
      overlayRef.current.style.opacity = "1";
    }
  }

  function handlePointerLeave() {
    if (parallaxRef.current) {
      parallaxRef.current.style.transform = interactiveEnabled
        ? "translate3d(0px, 0px, 0)"
        : "none";
    }
    if (overlayRef.current) {
      overlayRef.current.style.opacity = "0";
    }
  }

  return (
    <div
      ref={frameRef}
      data-optic-frame={project.index}
      onPointerMove={handlePointerMove}
      onPointerLeave={handlePointerLeave}
      className="relative aspect-[16/10] w-full overflow-hidden border-b border-hairline bg-viewport"
    >
      <div
        ref={parallaxRef}
        data-optic-parallax={project.index}
        style={{
          transform: interactiveEnabled ? "translate3d(0px, 0px, 0)" : "none",
        }}
        className={`relative h-full w-full transition-transform duration-150 ease-hairline ${
          interactiveEnabled ? "scale-[1.03]" : "scale-100"
        }`}
      >
        {resolvedImage ? (
          <Image
            src={resolvedImage.src}
            alt={resolvedImage.alt}
            fill
            sizes="(max-width: 768px) 100vw, 50vw"
            className="object-cover"
          />
        ) : (
          <SchematicPlate
            index={project.index}
            category={project.category}
            telemetryLabel={
              project.bench.mode === "2d"
                ? project.bench.telemetryLabel
                : "3D CAD ASSEMBLY"
            }
          />
        )}
      </div>

      {/* Plate index stamp */}
      <div className="pointer-events-none absolute left-3 top-3 inline-flex items-center gap-1.5 rounded-pill border border-hairline bg-surface/95 px-2.5 py-0.5 font-mono text-[10px] tabular-nums text-ink-secondary">
        <span>FIG {project.index}</span>
        {project.bench.mode === "3d" && (
          <span className="border-l border-hairline pl-1.5 text-cobalt">
            3D
          </span>
        )}
      </div>

      {/* Hairline optical corner brackets */}
      <span
        aria-hidden="true"
        className={`pointer-events-none absolute left-2.5 top-2.5 h-2.5 w-2.5 border-l border-t border-hairline transition-colors duration-150 ${bracketHoverClass}`}
      />
      <span
        aria-hidden="true"
        className={`pointer-events-none absolute right-2.5 top-2.5 h-2.5 w-2.5 border-r border-t border-hairline transition-colors duration-150 ${bracketHoverClass}`}
      />
      <span
        aria-hidden="true"
        className={`pointer-events-none absolute bottom-2.5 left-2.5 h-2.5 w-2.5 border-b border-l border-hairline transition-colors duration-150 ${bracketHoverClass}`}
      />
      <span
        aria-hidden="true"
        className={`pointer-events-none absolute bottom-2.5 right-2.5 h-2.5 w-2.5 border-b border-r border-hairline transition-colors duration-150 ${bracketHoverClass}`}
      />

      {/* Top and left datum tick marks */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-8 top-0 flex justify-between"
      >
        <span className="h-1.5 w-px bg-hairline" />
        <span className="h-1.5 w-px bg-hairline" />
        <span className="h-1.5 w-px bg-hairline" />
      </div>
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-y-8 left-0 flex flex-col justify-between"
      >
        <span className="h-px w-1.5 bg-hairline" />
        <span className="h-px w-1.5 bg-hairline" />
        <span className="h-px w-1.5 bg-hairline" />
      </div>

      {/* Cursor-tracked hairline crosshair and telemetry badge */}
      <div
        ref={overlayRef}
        aria-hidden="true"
        style={{ opacity: 0 }}
        className="pointer-events-none absolute inset-0 transition-opacity duration-150 ease-hairline"
      >
        <div
          ref={vlineRef}
          data-optic-vline={project.index}
          className={`absolute inset-y-0 left-0 w-px ${accentLineClass} opacity-65`}
        />
        <div
          ref={hlineRef}
          data-optic-hline={project.index}
          className={`absolute inset-x-0 top-0 h-px ${accentLineClass} opacity-65`}
        />
        <div
          ref={reticleRef}
          data-optic-reticle={project.index}
          className={`absolute left-0 top-0 -ml-1 -mt-1 h-2 w-2 rounded-full ${accentLineClass}`}
        />
        <div className="absolute bottom-3 right-3 rounded-pill border border-hairline bg-surface/95 px-2.5 py-1 font-mono text-[10px] tabular-nums text-ink-primary">
          <span ref={coordsRef} data-optic-coords={project.index}>
            X 0.50 · Y 0.50
          </span>
        </div>
      </div>
    </div>
  );
}
