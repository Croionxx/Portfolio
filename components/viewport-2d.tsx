"use client";

import Image from "next/image";
import type { BenchMedia } from "@/lib/projects";

type Viewport2DProps = {
  bench: Extract<BenchMedia, { mode: "2d" }>;
};

function TechnicalPlate() {
  return (
    <svg
      aria-hidden="true"
      className="absolute inset-0 h-full w-full text-ink-muted"
      viewBox="0 0 800 520"
      preserveAspectRatio="xMidYMid meet"
      fill="none"
    >
      <defs>
        <pattern id="plate-grid" width="40" height="40" patternUnits="userSpaceOnUse">
          <path d="M40 0H0V40" stroke="currentColor" strokeOpacity=".13" />
        </pattern>
      </defs>
      <rect width="800" height="520" fill="url(#plate-grid)" />
      <path d="M80 260h640M400 60v400" stroke="currentColor" strokeOpacity=".22" />
      <circle cx="400" cy="260" r="152" stroke="currentColor" strokeOpacity=".28" />
      <circle cx="400" cy="260" r="118" stroke="currentColor" strokeOpacity=".45" />
      <circle cx="400" cy="260" r="76" stroke="currentColor" strokeOpacity=".28" />
      <circle cx="400" cy="260" r="12" stroke="currentColor" strokeOpacity=".6" />
      <path
        d="M248 260h304M400 108v304M292 152l216 216m0-216L292 368"
        stroke="currentColor"
        strokeOpacity=".17"
        strokeDasharray="4 8"
      />
      <path d="M376 260h48m-24-24v48" stroke="currentColor" strokeOpacity=".65" />
      <path d="M520 144h112v-36m-352 304H168v-36" stroke="currentColor" strokeOpacity=".35" />
      <path d="M638 98h20m-20 8h12M142 408h20m-20 8h12" stroke="currentColor" strokeOpacity=".5" />
    </svg>
  );
}

export function Viewport2D({ bench }: Viewport2DProps) {
  return (
    <div className="relative h-full min-h-[360px] overflow-hidden rounded-card border border-hairline bg-viewport md:min-h-0">
      {bench.imagePath ? (
        <Image
          src={bench.imagePath}
          alt={bench.alt}
          fill
          priority
          sizes="(max-width: 1024px) 100vw, 58vw"
          className="object-contain"
        />
      ) : (
        <>
          <TechnicalPlate />
          <div className="absolute bottom-20 left-5 font-mono text-[10px] tabular-nums text-ink-muted">
            X / 00.00 &nbsp;·&nbsp; Y / 00.00
          </div>
          <p className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 font-mono text-[10px] tracking-[0.18em] text-ink-secondary">
            2D ASSET PENDING
          </p>
        </>
      )}
      <div className="absolute left-4 top-4 rounded-pill border border-hairline bg-surface px-3 py-1.5 font-mono text-[10px] text-ink-secondary">
        {bench.telemetryLabel}
      </div>
      <div className="absolute bottom-4 left-4 right-4 rounded-pill border border-hairline bg-surface px-4 py-2.5 font-mono text-[10px] text-ink-secondary">
        {bench.caption}
      </div>
    </div>
  );
}
