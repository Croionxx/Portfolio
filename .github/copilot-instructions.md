# Interactive Engineering Portfolio — Type A (Full-Bleed Hardware Launch) Instructions

## Stack & Runtime Constraints
- **Framework:** Next.js `16.5.0` (App Router, TypeScript `5`, React `19.3.1`) configured for **Static Export** (`output: "export"`, `images: { unoptimized: true }`).
  - Build uses `next build --webpack` with `@tailwindcss/postcss` (`postcss.config.mjs`).
  - Never use Server Actions, dynamic API routes, `next/headers`, `cookies()`, or runtime SSR features that break static export.
- **Styling:** Tailwind CSS `4.3.3` with a single-source-of-truth `@theme inline` block in `app/globals.css`.
- **3D Engine:** Three.js (`GLTFLoader`, `DRACOLoader`, `OrbitControls`). Self-host Draco decoders under `public/draco/`. Dispose all GPU resources and listeners strictly on unmount or model change.
- **Fonts:** Self-hosted via `next/font/google` in `app/layout.tsx` — `Space Grotesk` (`--font-space-grotesk`, display/body) and `JetBrains Mono` (`--font-jetbrains-mono`, telemetry, labels, `tabular-nums`).

## Design Language — Type A (Full-Bleed Hardware Launch)
- **Visual-First Restraint:** Familiar, immediately scannable engineering portfolio (inspired by Polestar / Teenage Engineering / Lusion hardware showcases). Keep main-page copy concise (~70% visual, ~30% text); move deep technical summaries and evidence links into on-click project drawers/modals.
- **CSS & UI Anti-Slop Rules (applies to CSS/UI only; 3D WebGL lighting is exempt):**
  - **STRICTLY FORBIDDEN in CSS/UI:** CSS gradients (`bg-gradient-*`, `linear-gradient`, `radial-gradient`), CSS drop shadows (`shadow-*`, `box-shadow`, `drop-shadow-*`), `backdrop-blur` over WebGL, generic icon-on-top skill cards, and marketing fluff.
  - Use `1px` hairline borders (`#23262f`), `8px` card radii (`rounded-card`), `9999px` pills (`rounded-pill`), and `150ms cubic-bezier(0.2, 0, 0, 1)` UI transitions.
  - Every quantitative metric must link to verifiable evidence (marked `PENDING` if not yet supplied).

## Color & Contrast Tokens (`app/globals.css`)
- **Surfaces:** Canvas `#0b0c0e`, Surface `#121418`, Viewport `#0e1015`, Hairline `#23262f`.
- **Text (WCAG AA >= 4.5:1):** Primary `#f2f4f8`, Secondary `#8a91a0`, Muted `#727989`.
- **Accents:**
  - Signal Cobalt `#225bff` — `2px` focus rings, status dots, active borders, and 3D X-ray rim **only** (never small text).
  - Thermal Orange `#f97316` — thermal UI/metrics and CFD visual accents **only**.

## WebGL & Mobile Hygiene
- Never apply `backdrop-blur` over WebGL; use solid `#121418` pills with `1px solid #23262f`.
- `OrbitControls`: set `enableZoom = false` so page scrolling is never hijacked.
- Mobile (`< 768px` or `(pointer: coarse)`): default to a static poster with `[ Tap to Inspect 3D ]`. On tap, mount WebGL with two-finger orbit only (`ONE: null, TWO: THREE.TOUCH.DOLLY_ROTATE`) + `[ Close 3D ]`.
- `.glb` budget: Draco-compressed, `< 50k` triangles, `< 3 MB`.

## v1 Page Architecture (Type A)
1. **Slim Top Nav (`56px`):** `PUNEETH` | `Work` (`#work`), `About` (`#about`), `Resume.pdf`, `GitHub`.
2. **Hero — Full-Bleed Sticky 3D Stage (`~220vh` scroll track on `md+`, sticky `calc(100svh - 56px)` viewport):**
   - Unboxed full-bleed Three.js canvas (`#0b0c0e`) with studio rim lighting, subtle floor grid, scroll-choreographed rotation + explosion (`0 → 1` in place), and cursor-tracked spherical X-ray wireframe lens. `Viewport3D` owns the bottom-right read-only telemetry pill (`EXPLODE 0.00 · SCROLL · HOVER X-RAY · DRAG ORBIT`).
   - Minimal `pointer-events-none` typography overlay reading all copy from `siteConfig.profile`: top-left institution/status, bottom-left oversized `<h1>PUNEETH</h1>` + single-line tagline.
3. **Selected Work (`#work`):** Pill-filterable **2×2 visual project grid** (16:10 domain-specific technical visual plate + concise title, stack, and existing metrics only—zero invented metrics). Clicking any card opens a native `<dialog>` (`showModal()`) with full summary, verifiable evidence links, and `[ Inspect in 3D Hero ]` for 3D projects.
4. **About (`#about`):** Airy 2-column bio + scannable credentials strip (NIT Calicut '28, IIT Madras B.S., Team Unwired, 13th GKDC).
5. **Minimal Footer:** `1px` top border, direct links (`GitHub`, `LinkedIn`, `Resume.pdf`), and one-click `Copy Email` pill.
