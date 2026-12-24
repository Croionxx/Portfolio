import fs from "node:fs";
import path from "node:path";

/**
 * Vendored lucasmarkes/hairline SVG & component validation checks.
 * Enforces:
 * - Zero gradients, drop shadows, CSS color functions (rgba/hsla/oklch/color-mix), filters, or <style> tags
 * - Rule 10 (quiet): zero <text> / <tspan> inside figure SVG
 * - Path/primitive budget (< 120 primitives)
 * - Rule 09 (round every corner): stroke-linecap="round" and stroke-linejoin="round" on stroke paths
 * - Rule 07 (clock): zero setInterval / setTimeout / requestAnimationFrame in hairline component
 * - Occlusion fill limited to #121418 and canvas #0e1015 / #0b0c0e
 */

const root = process.cwd();
const svgPath = path.join(root, "artifacts", "hub-hairline-preview.svg");
const dataPath = path.join(root, "lib", "hairline-hub-data.ts");
const componentPath = path.join(root, "components", "hairline-hub-figure.tsx");

const FORBIDDEN_SVG = [
  ["style-tag", /<style\b/i, "Inline <style> blocks are forbidden in Hairline SVGs."],
  [
    "gradient-shadow-filter",
    /linearGradient|radialGradient|feDropShadow|feGaussianBlur|drop-shadow|box-shadow|rgba\(|hsla\(|oklch\(|oklab\(|color-mix\(/i,
    "Rule 04: gradients, shadows, filters, and non-token color functions are forbidden.",
  ],
  ["quiet-text", /<(?:text|tspan)\b/i, "Rule 10 (quiet): no words/<text> inside the figure."],
];

const FORBIDDEN_COMPONENT = [
  [
    "clock",
    /\bsetInterval\b|\bsetTimeout\b|\brequestAnimationFrame\b|\.animate\s*\(/,
    "Rule 07: hairline layer motion must be CSS-driven (--hx/--hy), not a JS clock.",
  ],
  [
    "gradient-shadow",
    /bg-gradient-|linear-gradient|radial-gradient|shadow-|box-shadow|drop-shadow/,
    "Rule 04 & Type A anti-slop: gradients and shadows are forbidden.",
  ],
];

function main() {
  const failures = [];

  if (!fs.existsSync(svgPath)) {
    failures.push(`Missing generated preview SVG: ${svgPath}`);
  } else {
    const svg = fs.readFileSync(svgPath, "utf8");
    for (const [name, rx, msg] of FORBIDDEN_SVG) {
      if (rx.test(svg)) failures.push(`svg[${name}]: ${msg}`);
    }
    const primCount = (svg.match(/<(?:path|ellipse)\b/g) ?? []).length;
    if (primCount === 0) failures.push("svg[empty]: zero path/ellipse primitives found.");
    if (primCount >= 120) {
      failures.push(`svg[budget]: ${primCount} primitives exceeds <120 limit.`);
    }

    const strokePaths = (svg.match(/<path\b[^>]*>/g) ?? []).filter(
      (p) => !/stroke="none"/.test(p),
    );
    for (const p of strokePaths) {
      if (!/stroke-linecap="round"/.test(p) || !/stroke-linejoin="round"/.test(p)) {
        failures.push(`svg[rule-09]: stroke path missing round caps/joins -> ${p.slice(0, 80)}`);
      }
    }

    const fills = Array.from(svg.matchAll(/fill="([^"]+)"/g)).map((m) => m[1]);
    const allowedFills = new Set(["none", "#121418", "#0e1015", "#0b0c0e"]);
    for (const f of fills) {
      if (!allowedFills.has(f.toLowerCase())) {
        failures.push(`svg[rule-04]: unexpected fill="${f}" (expected none or #121418)`);
      }
    }
    console.log(`validate-hairline: SVG checked (${primCount} primitives, <120 budget)`);
  }

  if (!fs.existsSync(dataPath)) {
    failures.push(`Missing data file: ${dataPath}`);
  }

  if (fs.existsSync(componentPath)) {
    const comp = fs.readFileSync(componentPath, "utf8");
    for (const [name, rx, msg] of FORBIDDEN_COMPONENT) {
      if (rx.test(comp)) failures.push(`component[${name}]: ${msg}`);
    }
    if (!comp.includes("--hx") || !comp.includes("--hy")) {
      failures.push("component[layers]: missing --hx / --hy CSS variable layer driving.");
    }
    if (!comp.includes("aria-hidden=\"true\"")) {
      failures.push("component[a11y]: decorative SVG missing aria-hidden=\"true\".");
    }
    if (!comp.includes("ArrowLeft") || !comp.includes("ArrowRight")) {
      failures.push("component[a11y]: missing keyboard tilt parity (Arrow keys).");
    }
  } else {
    failures.push(`Missing component: ${componentPath}`);
  }

  if (failures.length > 0) {
    console.error("validate-hairline: FAIL");
    for (const f of failures) console.error("  -", f);
    process.exit(1);
  }
  console.log("validate-hairline: PASS");
}

main();
