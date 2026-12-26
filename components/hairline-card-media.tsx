"use client";

import Image from "next/image";
import { SchematicPlate } from "@/components/schematic-plate";
import type { ProjectEntry } from "@/lib/projects";
import { assetPath } from "@/lib/site";

const LIGHT_ASSETS = new Set([
  "/projects/01-btms-comsol.webp",
  "/projects/01-btms-surrogate.webp",
  "/projects/01-btms-validation.webp",
  "/projects/02-ebaja-chassis-cad.webp",
  "/projects/02-chassis-fea-torsion.webp",
  "/projects/02-axle-fea.webp",
  "/projects/05-shwfs-centroid.webp",
  "/projects/06-knee-brace-kinematics.webp",
]);

export function isLightAsset(src?: string | null): boolean {
  if (!src) return false;
  return LIGHT_ASSETS.has(src);
}

export function HairlineCardMedia({ project }: { project: ProjectEntry }) {
  const fallbackImageSrc =
    project.bench.mode === "2d" && project.bench.imagePath
      ? project.bench.imagePath
      : null;
  const resolvedImage = project.cardImage
    ? { src: project.cardImage.src, alt: project.cardImage.alt }
    : fallbackImageSrc && project.bench.mode === "2d"
      ? { src: fallbackImageSrc, alt: project.bench.alt }
      : null;

  const lightMat = isLightAsset(resolvedImage?.src);

  return (
    <div
      data-optic-frame={project.index}
      className={`relative aspect-[16/10] w-full overflow-hidden border-b-2 border-[#141033] ${
        lightMat ? "bg-[#f8f8f6]" : "bg-[#0e1015]"
      }`}
    >
      {resolvedImage ? (
        <div className="relative h-full w-full p-3 sm:p-4">
          <div className="relative h-full w-full">
            <Image
              src={assetPath(resolvedImage.src)}
              alt={resolvedImage.alt}
              fill
              sizes="(max-width: 768px) 100vw, 55vw"
              className="object-contain"
            />
          </div>
        </div>
      ) : (
        <div className="h-full w-full">
          <SchematicPlate
            index={project.index}
            category={project.category}
            telemetryLabel={
              project.bench.mode === "2d"
                ? project.bench.telemetryLabel
                : "3D CAD ASSEMBLY"
            }
          />
        </div>
      )}

      {/* Clean single plate stamp — no crosshair or HUD clutter */}
      <div
        className={`pointer-events-none absolute bottom-2.5 left-3 inline-flex items-center gap-1.5 rounded-pill border px-2.5 py-0.5 font-mono text-[10px] tabular-nums ${
          lightMat
            ? "border-[#141033]/20 bg-white/90 text-[#141033]"
            : "border-white/15 bg-[#0e1015]/85 text-[#f2f4f8]"
        }`}
      >
        <span>FIG {project.index}</span>
        {project.bench.mode === "3d" && (
          <span
            className={`border-l pl-1.5 ${
              lightMat
                ? "border-[#141033]/20 text-[#225bff]"
                : "border-white/20 text-[#ffd23f]"
            }`}
          >
            3D
          </span>
        )}
      </div>
    </div>
  );
}
