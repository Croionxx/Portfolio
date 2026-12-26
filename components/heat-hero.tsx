"use client";

import { useEffect, useRef, useState } from "react";
import data from "@/data/voxels.json";
import { assetPath, siteConfig } from "@/lib/site";

const W = data.w, H = data.h;
const VOXELS = (data.v as [number, number, number, string][]).map(([x, y, z, c], idx) => {
  const n = parseInt(c, 16);
  // Subtle deterministic scatter angle per voxel so micro-explosion feels organic
  const seed = ((idx * 2654435761) >>> 0) % 360;
  const ang = (seed * Math.PI) / 180;
  return {
    x, y, z, i: y * W + x,
    r: n >> 16, g: (n >> 8) & 255, b: n & 255,
    X: 0, Y: 0, d: 0,
    ox: 0, oy: 0, oz: 0,
    vx: 0, vy: 0, vz: 0,
    jx: Math.cos(ang), jy: Math.sin(ang),
  };
});
const STOPS = [[25, 10, 90], [130, 20, 160], [230, 50, 70], [255, 140, 20], [255, 235, 90], [255, 255, 235]];
const thermal = (v: number) => {
  const p = Math.max(0, Math.min(v, 0.999)) * 5, k = Math.floor(p), f = p - k;
  return STOPS[k].map((a, c) => a + (STOPS[k + 1][c] - a) * f);
};

export function HeatHero() {
  const ref = useRef<HTMLCanvasElement>(null);
  const camera = useRef(true);
  const burst = useRef(false);
  const [thermalOn, setThermalOn] = useState(true);

  useEffect(() => {
    const canvas = ref.current;
    const ctx = canvas?.getContext("2d");
    if (!canvas || !ctx) return;
    const calm = matchMedia("(prefers-reduced-motion: reduce)").matches;
    let t = new Float32Array(W * H).fill(calm ? 0 : 0.75), next = new Float32Array(W * H);
    let frame = 0, tick = 0, yaw = 0, target = 0, visible = true, s = 1;
    let pointerActive = false, ptrVx = W / 2, ptrVy = H / 2;

    const heat = (cx: number, cy: number, rad: number) => {
      for (let y = -rad; y <= rad; y++) for (let x = -rad; x <= rad; x++) {
        const px = Math.round(cx) + x, py = Math.round(cy) + y;
        if (px >= 0 && px < W && py >= 0 && py < H && x * x + y * y <= rad * rad) t[py * W + px] = 1;
      }
    };
    const impulse = (cx: number, cy: number, rad: number, strength: number) => {
      if (calm) return;
      const r2 = rad * rad;
      for (const v of VOXELS) {
        const dx = v.x - cx, dy = v.y - cy;
        const d2 = dx * dx + dy * dy;
        if (d2 < r2) {
          const dist = Math.sqrt(d2) || 0.5;
          const falloff = (1 - dist / rad) ** 2;
          const nx = dx / dist, ny = dy / dist;
          v.vx += (nx * 0.78 + v.jx * 0.22) * falloff * strength;
          v.vy += (ny * 0.78 + v.jy * 0.22) * falloff * strength;
          v.vz += falloff * strength * 0.9;
        }
      }
    };
    const move = (e: PointerEvent) => {
      const r = canvas.getBoundingClientRect();
      const mx = e.clientX - r.left, my = e.clientY - r.top;
      target = calm ? 0 : (mx / r.width - 0.5) * 0.9;
      ptrVx = (mx - r.width / 2) / s + W / 2;
      ptrVy = (my - r.height / 2) / s + H / 2;
      pointerActive = true;
      heat(ptrVx, ptrVy, 3);
    };
    const leave = () => {
      pointerActive = false;
      target = 0;
    };
    canvas.addEventListener("pointermove", move);
    canvas.addEventListener("pointerdown", move);
    canvas.addEventListener("pointerleave", leave);
    const seen = new IntersectionObserver(([e]) => { visible = e.isIntersecting; });
    seen.observe(canvas);

    const draw = () => {
      frame = requestAnimationFrame(draw);
      if (!visible) return;
      tick++;
      const dpr = Math.min(devicePixelRatio, 2), w = canvas.clientWidth, h = canvas.clientHeight;
      if (canvas.width !== Math.round(w * dpr) || canvas.height !== Math.round(h * dpr)) {
        canvas.width = Math.round(w * dpr);
        canvas.height = Math.round(h * dpr);
      }
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, w, h);
      s = Math.min(w / (W + 8), h / H);
      yaw += (target - yaw) * 0.06;
      if (burst.current) {
        burst.current = false;
        const bx = W * (0.3 + Math.random() * 0.4), by = H * (0.2 + Math.random() * 0.5);
        heat(bx, by, 9);
        impulse(bx, by, 10, 1.35);
      }
      for (let i = 0; i < t.length; i++) {
        const x = i % W;
        const l = x > 0 ? t[i - 1] : t[i], r = x < W - 1 ? t[i + 1] : t[i];
        const u = i >= W ? t[i - W] : t[i], d = i < t.length - W ? t[i + W] : t[i];
        next[i] = (t[i] + 0.18 * (l + r + u + d - 4 * t[i])) * 0.982;
      }
      [t, next] = [next, t];

      const a = yaw + (calm ? 0 : Math.sin(tick / 90) * 0.12);
      const cos = Math.cos(a), sin = Math.sin(a);
      const hoverRad = 8.5, hoverRad2 = hoverRad * hoverRad;

      for (const v of VOXELS) {
        if (!calm) {
          // Subtle radial push away from cursor when hovering
          if (pointerActive) {
            const dx = v.x - ptrVx, dy = v.y - ptrVy;
            const d2 = dx * dx + dy * dy;
            if (d2 < hoverRad2) {
              const dist = Math.sqrt(d2) || 0.5;
              const falloff = (1 - dist / hoverRad) ** 2;
              const nx = dx / dist, ny = dy / dist;
              v.vx += (nx * 0.8 + v.jx * 0.2) * falloff * 0.42;
              v.vy += (ny * 0.8 + v.jy * 0.2) * falloff * 0.42;
              v.vz += falloff * 0.45;
            }
          }
          // Spring-back to resting portrait position with gentle damping
          v.vx = (v.vx - v.ox * 0.13) * 0.78;
          v.vy = (v.vy - v.oy * 0.13) * 0.78;
          v.vz = (v.vz - v.oz * 0.13) * 0.78;
          v.ox += v.vx;
          v.oy += v.vy;
          v.oz += v.vz;
        }

        const x = v.x - W / 2 + v.ox;
        const y = v.y - H / 2 + v.oy;
        const z = v.z - 7 + t[v.i] * 4 + v.oz;
        v.X = w / 2 + (x * cos + z * sin) * s;
        v.Y = h / 2 + y * s;
        v.d = z * cos - x * sin;
      }
      VOXELS.sort((p, q) => p.d - q.d);
      for (const v of VOXELS) {
        const hot = Math.min(t[v.i] * 1.8, 1);
        let base = [v.r, v.g, v.b];
        if (camera.current) base = thermal((v.r * 0.3 + v.g * 0.59 + v.b * 0.11) / 230);
        const glow = thermal(0.25 + hot * 0.75);
        const [R, G, B] = base.map((c, k) => Math.round(c + (glow[k] - c) * hot));
        ctx.fillStyle = `rgb(${R},${G},${B})`;
        ctx.fillRect(v.X - s * 0.7, v.Y - s / 2, s * 1.4, s * 1.08);
      }
    };
    draw();
    return () => {
      cancelAnimationFrame(frame);
      seen.disconnect();
      canvas.removeEventListener("pointermove", move);
      canvas.removeEventListener("pointerdown", move);
      canvas.removeEventListener("pointerleave", leave);
    };
  }, []);

  return (
    <section id="hero-section" aria-labelledby="hero-heading" className="stage relative isolate overflow-hidden">
      {/* Subtle engineering grid + thermal contour backdrop */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 -z-10"
        style={{
          backgroundImage:
            "linear-gradient(to right, rgba(242,244,248,0.04) 1px, transparent 1px), linear-gradient(to bottom, rgba(242,244,248,0.04) 1px, transparent 1px)",
          backgroundSize: "48px 48px",
          maskImage: "radial-gradient(ellipse 85% 85% at 62% 50%, #000 35%, transparent 100%)",
          WebkitMaskImage: "radial-gradient(ellipse 85% 85% at 62% 50%, #000 35%, transparent 100%)",
        }}
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 -z-10 transition-opacity duration-500"
        style={{
          opacity: thermalOn ? 1 : 0.45,
          background:
            "radial-gradient(circle 420px at 74% 48%, rgba(249,115,22,0.16), rgba(184,60,10,0.08) 45%, transparent 78%)",
        }}
      />
      <svg
        aria-hidden="true"
        viewBox="0 0 800 800"
        className="pointer-events-none absolute right-[-6%] top-1/2 -z-10 h-[760px] w-[760px] -translate-y-1/2 opacity-20 md:right-[2%]"
      >
        <g fill="none" stroke="currentColor" strokeWidth="1" className="text-ink-muted">
          <circle cx="400" cy="400" r="150" strokeDasharray="4 6" />
          <circle cx="400" cy="400" r="245" strokeOpacity="0.65" />
          <circle cx="400" cy="400" r="340" strokeDasharray="2 8" strokeOpacity="0.45" />
          <line x1="400" y1="30" x2="400" y2="770" strokeOpacity="0.22" />
          <line x1="30" y1="400" x2="770" y2="400" strokeOpacity="0.22" />
        </g>
      </svg>

      <div className="mx-auto grid min-h-[calc(100svh-56px)] max-w-[1440px] items-center gap-8 px-5 py-8 md:grid-cols-2 md:px-8">
        <div>
          <a
            href="#research"
            className="mb-4 inline-flex items-center gap-2 rounded-pill border border-hairline bg-surface/85 px-3.5 py-1.5 font-mono text-[11px] text-ink-primary transition-colors hover:border-[#f97316]"
          >
            <span className="pixel-led inline-block h-2 w-2 rounded-full bg-[#f97316]" aria-hidden="true" />
            <span>{siteConfig.profile.heroLead}</span>
            <span aria-hidden="true" className="text-[#f97316]">→</span>
          </a>

          <h1 id="hero-heading" className="text-[clamp(2.5rem,5.4vw,5.25rem)] font-extrabold leading-[0.96]">
            From simulation to race track.
          </h1>

          <p className="mt-4 max-w-lg leading-7 text-ink-secondary">
            I am Puneeth D. Shetty, a mechanical engineering undergraduate working on battery thermal modeling, electric vehicle structures, and embedded control.
          </p>

          <p className="mt-3.5 font-mono text-[11px] leading-5 tracking-wide text-ink-muted">
            MECH &apos;28 (NIT CALICUT) · B.S. ELECTRONIC SYSTEMS (IIT MADRAS) · OPEN FOR 2027 INTERNSHIPS &amp; R&amp;D
          </p>

          <div className="mt-6 flex flex-wrap items-center gap-3 font-semibold">
            <a href="#work" className="rounded-pill bg-ink-primary px-6 py-3 text-canvas transition-opacity hover:opacity-90">
              View projects
            </a>
            {siteConfig.resumePath && (
              <a
                href={assetPath(siteConfig.resumePath)}
                target="_blank"
                rel="noopener noreferrer"
                className="rounded-pill border-2 border-ink-primary px-6 py-3 text-ink-primary transition-colors hover:bg-surface"
              >
                Resume.pdf
              </a>
            )}
            <a
              href="#contact"
              className="px-2 py-2 font-mono text-xs text-ink-secondary underline decoration-hairline underline-offset-4 transition-colors hover:text-ink-primary"
            >
              Get in touch
            </a>
          </div>
        </div>

        <div className="relative flex flex-col items-center">
          <div className="pointer-events-none absolute right-2 top-2 z-10 flex items-center gap-2 rounded-md border border-hairline/70 bg-surface/75 px-2.5 py-1 font-mono text-[11px] tracking-wider text-ink-secondary backdrop-blur-xs">
            <span
              className="inline-block h-1.5 w-1.5 rounded-full"
              style={{ backgroundColor: thermalOn ? "#f97316" : "#60a5fa" }}
            />
            {thermalOn ? "IR · 295–312 K" : "RGB · VISIBLE"}
          </div>

          <div
            aria-hidden="true"
            className="pointer-events-none absolute right-2 top-1/2 z-10 hidden -translate-y-1/2 flex-col items-center gap-1.5 font-mono text-[10px] text-ink-muted transition-opacity duration-300 sm:flex"
            style={{ opacity: thermalOn ? 0.85 : 0.2 }}
          >
            <span>312K</span>
            <div
              className="h-36 w-2 rounded-full border border-white/15"
              style={{
                background:
                  "linear-gradient(to bottom, rgb(255,255,235), rgb(255,235,90), rgb(255,140,20), rgb(230,50,70), rgb(130,20,160), rgb(25,10,90))",
              }}
            />
            <span>295K</span>
          </div>

          <canvas ref={ref} role="img" aria-label="Voxel portrait of Puneeth" className="h-[52svh] w-full touch-pan-y md:h-[68svh]" />

          <div className="mt-2 flex flex-wrap items-center justify-center gap-2.5">
            <button
              type="button"
              onClick={() => { burst.current = true; }}
              className="rounded-pill border border-hairline bg-surface/80 px-3.5 py-1.5 font-mono text-xs text-ink-primary transition-colors hover:border-ink-primary"
            >
              Add heat
            </button>
            <button
              type="button"
              aria-pressed={thermalOn}
              onClick={() => { camera.current = !thermalOn; setThermalOn(!thermalOn); }}
              className="rounded-pill border border-[#f97316]/85 bg-surface/80 px-3.5 py-1.5 font-mono text-xs text-[#f97316] transition-colors hover:border-[#f97316]"
            >
              {thermalOn ? "Normal view" : "Thermal view"}
            </button>
            <span className="pointer-events-none font-mono text-[11px] text-ink-muted">
              · Move pointer to paint heat
            </span>
          </div>
        </div>
      </div>
    </section>
  );
}
