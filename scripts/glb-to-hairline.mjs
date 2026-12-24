import fs from "node:fs";
import path from "node:path";
import { NodeIO } from "@gltf-transform/core";

const root = process.cwd();
const hiresGlbPath = path.join(root, "artifacts", "hub-hires.glb");
const hiresMetaPath = path.join(root, "artifacts", "hub-hires-meta.json");
const outDataTs = path.join(root, "lib", "hairline-hub-data.ts");
const outPreviewSvg = path.join(root, "artifacts", "hub-hairline-preview.svg");

// 45 deg azimuth, 30 deg elevation -> exact 2:1 dimetric (sin 30 = 0.5)
const AZ = (45 * Math.PI) / 180;
const EL = (30 * Math.PI) / 180;
const VIEW_V = [
  Math.cos(EL) * Math.sin(AZ),
  Math.sin(EL),
  Math.cos(EL) * Math.cos(AZ),
];
const VIEW_U = [Math.cos(AZ), 0, -Math.sin(AZ)];
const VIEW_W = [
  -Math.sin(EL) * Math.sin(AZ),
  Math.cos(EL),
  -Math.sin(EL) * Math.cos(AZ),
];

function dot(a, b) {
  return a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
}

function sub(a, b) {
  return [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
}

function cross(a, b) {
  return [
    a[1] * b[2] - a[2] * b[1],
    a[2] * b[0] - a[0] * b[2],
    a[0] * b[1] - a[1] * b[0],
  ];
}

function norm(a) {
  const len = Math.hypot(a[0], a[1], a[2]) || 1;
  return [a[0] / len, a[1] / len, a[2] / len];
}

function projectOrtho(p) {
  return [dot(p, VIEW_U), -dot(p, VIEW_W)];
}

function distSq2D(a, b) {
  const dx = a[0] - b[0];
  const dy = a[1] - b[1];
  return dx * dx + dy * dy;
}

function douglasPeucker(pts, eps) {
  if (pts.length <= 2) return pts;
  const epsSq = eps * eps;
  const first = pts[0];
  const last = pts[pts.length - 1];
  const dx = last[0] - first[0];
  const dy = last[1] - first[1];
  const lenSq = dx * dx + dy * dy;

  let maxD = -1;
  let maxIdx = 0;
  for (let i = 1; i < pts.length - 1; i += 1) {
    let dSq;
    if (lenSq < 1e-12) {
      dSq = distSq2D(pts[i], first);
    } else {
      const t = Math.max(
        0,
        Math.min(
          1,
          ((pts[i][0] - first[0]) * dx + (pts[i][1] - first[1]) * dy) / lenSq,
        ),
      );
      const px = first[0] + t * dx;
      const py = first[1] + t * dy;
      dSq = (pts[i][0] - px) ** 2 + (pts[i][1] - py) ** 2;
    }
    if (dSq > maxD) {
      maxD = dSq;
      maxIdx = i;
    }
  }

  if (maxD > epsSq) {
    const left = douglasPeucker(pts.slice(0, maxIdx + 1), eps);
    const right = douglasPeucker(pts.slice(maxIdx), eps);
    return left.slice(0, -1).concat(right);
  }
  return [first, last];
}

// Selected right-hand Dead-Spindle Hub Stack in exploded pose (zero interpenetration)
const EXPLODED_HUB_PARTS = {
  axle_shaft_1: { offset: [-0.26, 0, 0], stroke: "mid", cropMinX: 0.08 },
  brake_hub_1: { offset: [0.02, 0, 0], stroke: "mid" },
  bearing_flange_1: { offset: [0.14, 0, 0], stroke: "mid" },
  insert_bearing_1: { offset: [0.25, 0, 0], stroke: "hi" },
  bearing_housing_1: { offset: [0.36, 0, 0], stroke: "mid" },
  machine_key_4: { offset: [0.47, 0.055, 0], stroke: "accent" },
  wheel_hub_2: { offset: [0.53, 0, 0], stroke: "hi" },
};

function buildBrepFaceLookup(trisCount, brepFaces) {
  const triFace = new Int32Array(trisCount).fill(-1);
  for (let f = 0; f < brepFaces.length; f += 1) {
    const { first, last } = brepFaces[f];
    for (let t = first; t <= last && t < trisCount; t += 1) {
      triFace[t] = f;
    }
  }
  return triFace;
}

function chainSegments(edges) {
  // edges: Array<{ u: number, v: number }>
  const adj = new Map();
  for (let i = 0; i < edges.length; i += 1) {
    const { u, v } = edges[i];
    if (!adj.has(u)) adj.set(u, []);
    if (!adj.has(v)) adj.set(v, []);
    adj.get(u).push({ to: v, id: i });
    adj.get(v).push({ to: u, id: i });
  }
  const used = new Uint8Array(edges.length);
  const chains = [];

  // Prefer starting from degree !== 2 nodes so open chains trace end-to-end
  const nodes = Array.from(adj.keys()).sort(
    (a, b) => (adj.get(a).length === 2 ? 1 : 0) - (adj.get(b).length === 2 ? 1 : 0),
  );

  for (const start of nodes) {
    for (const step of adj.get(start)) {
      if (used[step.id]) continue;
      const chain = [start];
      let curr = start;
      let nextStep = step;
      while (nextStep && !used[nextStep.id]) {
        used[nextStep.id] = 1;
        curr = nextStep.to;
        chain.push(curr);
        const candidates = (adj.get(curr) ?? []).filter((e) => !used[e.id]);
        if (candidates.length === 0) break;
        // Stop at branch points except if closing back to start
        nextStep = candidates[0];
      }
      if (chain.length >= 2) chains.push(chain);
    }
  }
  return chains;
}

function tryFitCircle3D(points3D) {
  if (points3D.length < 8) return null;
  const closed =
    Math.hypot(
      points3D[0][0] - points3D[points3D.length - 1][0],
      points3D[0][1] - points3D[points3D.length - 1][1],
      points3D[0][2] - points3D[points3D.length - 1][2],
    ) < 1e-4;
  const pts = closed ? points3D.slice(0, -1) : points3D;
  if (!closed || pts.length < 7) return null;

  const c = [0, 0, 0];
  for (const p of pts) {
    c[0] += p[0];
    c[1] += p[1];
    c[2] += p[2];
  }
  c[0] /= pts.length;
  c[1] /= pts.length;
  c[2] /= pts.length;

  // Estimate plane normal from first quarter cross product
  const q = Math.max(1, Math.floor(pts.length / 4));
  const v1 = sub(pts[0], c);
  const v2 = sub(pts[q], c);
  const planeN = norm(cross(v1, v2));
  if (Math.hypot(planeN[0], planeN[1], planeN[2]) < 0.9) return null;

  let rSum = 0;
  const radii = [];
  for (const p of pts) {
    const d = sub(p, c);
    if (Math.abs(dot(d, planeN)) > 0.0005) return null;
    const r = Math.hypot(d[0], d[1], d[2]);
    radii.push(r);
    rSum += r;
  }
  const R = rSum / pts.length;
  if (R < 0.002) return null;
  for (const r of radii) {
    if (Math.abs(r - R) / R > 0.02) return null;
  }

  // Orthogonal basis (e1, e2) in circle plane
  const e1 = norm(sub(pts[0], c));
  const e2 = norm(cross(planeN, e1));

  // Project circle p(t) = c + R(cos t * e1 + sin t * e2) into 2D orthographic view
  const p1 = projectOrtho(e1);
  const p2 = projectOrtho(e2);
  const ax = R * p1[0];
  const ay = R * p1[1];
  const bx = R * p2[0];
  const by = R * p2[1];

  // 2x2 symmetric matrix M = A * A^T where columns of A are [ax, ay] and [bx, by]
  const m00 = ax * ax + bx * bx;
  const m01 = ax * ay + bx * by;
  const m11 = ay * ay + by * by;
  const trace = m00 + m11;
  const diff = m00 - m11;
  const disc = Math.sqrt(diff * diff + 4 * m01 * m01);
  const l1 = Math.max(0, (trace + disc) / 2);
  const l2 = Math.max(0, (trace - disc) / 2);
  const rx = Math.sqrt(l1);
  const ry = Math.sqrt(l2);
  const rotRad = 0.5 * Math.atan2(2 * m01, m00 - m11);
  const center2D = projectOrtho(c);

  return {
    cx: center2D[0],
    cy: center2D[1],
    rx,
    ry,
    rotDeg: (rotRad * 180) / Math.PI,
  };
}

async function main() {
  if (!fs.existsSync(hiresGlbPath) || !fs.existsSync(hiresMetaPath)) {
    throw new Error("Run scripts/build-hero-glb.mjs first to generate artifacts/hub-hires.glb");
  }

  const meta = JSON.parse(fs.readFileSync(hiresMetaPath, "utf8"));
  const io = new NodeIO();
  const doc = await io.read(hiresGlbPath);
  const nodeByName = new Map();
  for (const node of doc.getRoot().listNodes()) {
    nodeByName.set(node.getName(), node);
  }

  const partWorldData = [];

  for (const partMeta of meta.parts) {
    const spec = EXPLODED_HUB_PARTS[partMeta.nodeName];
    if (!spec) continue;
    const node = nodeByName.get(partMeta.nodeName);
    if (!node || !node.getMesh()) continue;

    const prim = node.getMesh().listPrimitives()[0];
    const pos = prim.getAttribute("POSITION").getArray();
    const idx = prim.getIndices().getArray();
    const tBase = node.getTranslation();

    // Transform local vertices to exploded pose world coordinates
    const worldVerts = [];
    for (let k = 0; k < pos.length; k += 3) {
      let wx = pos[k] + tBase[0];
      const wy = pos[k + 1] + tBase[1] + spec.offset[1];
      const wz = pos[k + 2] + tBase[2] + spec.offset[2];
      // For the shaft, crop smoothly to the right-side hub section so the hub assembly fills the frame
      if (spec.cropMinX !== undefined && wx < spec.cropMinX) {
        wx = spec.cropMinX;
      }
      wx += spec.offset[0];
      worldVerts.push([wx, wy, wz]);
    }

    // Weld vertices by 0.05 mm quantized coordinates to match shared edges across B-rep faces
    const weldMap = new Map();
    const weldedVerts = [];
    const oldToWeld = new Int32Array(worldVerts.length);
    for (let i = 0; i < worldVerts.length; i += 1) {
      const [x, y, z] = worldVerts[i];
      const key = `${Math.round(x * 20000)}_${Math.round(y * 20000)}_${Math.round(z * 20000)}`;
      let wid = weldMap.get(key);
      if (wid === undefined) {
        wid = weldedVerts.length;
        weldMap.set(key, wid);
        weldedVerts.push([x, y, z]);
      }
      oldToWeld[i] = wid;
    }

    const trisCount = idx.length / 3;
    const triFace = buildBrepFaceLookup(trisCount, partMeta.brepFaces);
    const edgeMap = new Map();
    const triFront = new Uint8Array(trisCount);

    for (let t = 0; t < trisCount; t += 1) {
      const a = oldToWeld[idx[t * 3]];
      const b = oldToWeld[idx[t * 3 + 1]];
      const c = oldToWeld[idx[t * 3 + 2]];
      if (a === b || b === c || c === a) continue;
      const n = cross(sub(weldedVerts[b], weldedVerts[a]), sub(weldedVerts[c], weldedVerts[a]));
      const area = Math.hypot(n[0], n[1], n[2]);
      if (area < 1e-12) continue;
      const front = dot(n, VIEW_V) > 0 ? 1 : 0;
      triFront[t] = front;

      const pairs = [
        [a, b],
        [b, c],
        [c, a],
      ];
      for (const [u0, v0] of pairs) {
        const u = Math.min(u0, v0);
        const v = Math.max(u0, v0);
        const eKey = `${u}_${v}`;
        let list = edgeMap.get(eKey);
        if (!list) {
          list = [];
          edgeMap.set(eKey, list);
        }
        list.push({ tri: t, face: triFace[t], front });
      }
    }

    const featureGroups = new Map();
    const silhouetteEdges = [];

    for (const [eKey, inc] of edgeMap.entries()) {
      const [uStr, vStr] = eKey.split("_");
      const u = Number(uStr);
      const v = Number(vStr);

      const hasFront = inc.some((x) => x.front === 1);
      if (!hasFront) continue;

      const hasBackOrBoundary = inc.length === 1 || inc.some((x) => x.front === 0);
      if (hasBackOrBoundary) {
        silhouetteEdges.push({ u, v });
      }

      const faces = new Set(inc.map((x) => x.face));
      if (faces.size > 1 || hasBackOrBoundary) {
        const faceArr = Array.from(faces).sort((a, b) => a - b);
        const groupKey = hasBackOrBoundary && faces.size === 1
          ? `sil_${faceArr[0]}`
          : `${faceArr[0]}_${faceArr[1] ?? faceArr[0]}`;
        let g = featureGroups.get(groupKey);
        if (!g) {
          g = [];
          featureGroups.set(groupKey, g);
        }
        g.push({ u, v });
      }
    }

    // Center in 3D for back-to-front painter sort
    let cx = 0, cy = 0, cz = 0;
    for (const [x, y, z] of weldedVerts) {
      cx += x;
      cy += y;
      cz += z;
    }
    const center3D = [
      cx / weldedVerts.length,
      cy / weldedVerts.length,
      cz / weldedVerts.length,
    ];

    partWorldData.push({
      nodeName: partMeta.nodeName,
      role: partMeta.role,
      stroke: spec.stroke,
      depth: dot(center3D, VIEW_V),
      weldedVerts,
      featureGroups,
      silhouetteEdges,
    });
  }

  // Sort back-to-front (smaller dot(center, V) is farther from camera along +V)
  partWorldData.sort((a, b) => a.depth - b.depth);

  // Compute global 2D bounding box across all projected vertices to fit viewBox 640x400
  let minX = Infinity, maxX = -Infinity, minY = Infinity, maxY = -Infinity;
  for (const part of partWorldData) {
    for (const v of part.weldedVerts) {
      const [sx, sy] = projectOrtho(v);
      if (sx < minX) minX = sx;
      if (sx > maxX) maxX = sx;
      if (sy < minY) minY = sy;
      if (sy > maxY) maxY = sy;
    }
  }

  const VB_W = 640;
  const VB_H = 400;
  const PAD = 52;
  const scale = Math.min(
    (VB_W - PAD * 2) / Math.max(maxX - minX, 1e-4),
    (VB_H - PAD * 2) / Math.max(maxY - minY, 1e-4),
  );
  const offsetX = VB_W / 2 - ((minX + maxX) / 2) * scale;
  const offsetY = VB_H / 2 - ((minY + maxY) / 2) * scale;
  const toSvg = ([sx, sy]) => [sx * scale + offsetX, sy * scale + offsetY];

  // Build simplified paths and ellipses per part
  const outputParts = [];
  let totalPrimitives = 0;

  for (let pIdx = 0; pIdx < partWorldData.length; pIdx += 1) {
    const part = partWorldData[pIdx];
    const partMinDepth = partWorldData[0].depth;
    const partMaxDepth = partWorldData[partWorldData.length - 1].depth;
    const depthNorm =
      partMaxDepth > partMinDepth
        ? ((part.depth - partMinDepth) / (partMaxDepth - partMinDepth)) * 2 - 1
        : 0;

    // Occlusion mask from silhouette loops
    const silChains = chainSegments(part.silhouetteEdges);
    const silDParts = [];
    for (const chain of silChains) {
      const pts2d = chain.map((vid) => toSvg(projectOrtho(part.weldedVerts[vid])));
      const simp = douglasPeucker(pts2d, 0.75);
      if (simp.length < 3) continue;
      const cmds = simp.map(
        ([x, y], i) => `${i === 0 ? "M" : "L"}${x.toFixed(1)} ${y.toFixed(1)}`,
      );
      silDParts.push(`${cmds.join(" ")} Z`);
    }

    const ellipses = [];
    const rawPolylines = [];

    for (const edges of part.featureGroups.values()) {
      const chains = chainSegments(edges);
      for (const chain of chains) {
        const pts3d = chain.map((vid) => part.weldedVerts[vid]);
        const circle = tryFitCircle3D(pts3d);
        if (circle && circle.rx * scale >= 3 && circle.ry * scale >= 1.2) {
          const [cxSvg, cySvg] = toSvg([circle.cx, circle.cy]);
          ellipses.push({
            cx: +cxSvg.toFixed(1),
            cy: +cySvg.toFixed(1),
            rx: +(circle.rx * scale).toFixed(1),
            ry: +(circle.ry * scale).toFixed(1),
            rot: +circle.rotDeg.toFixed(1),
          });
          continue;
        }
        const pts2d = pts3d.map((p) => toSvg(projectOrtho(p)));
        const simp = douglasPeucker(pts2d, 0.9);
        if (simp.length >= 2) {
          // Drop tiny noise fragments < 3.5px total span
          let len = 0;
          for (let i = 1; i < simp.length; i += 1) {
            len += Math.hypot(simp[i][0] - simp[i - 1][0], simp[i][1] - simp[i - 1][1]);
          }
          if (len >= 3.5) {
            rawPolylines.push(simp);
          }
        }
      }
    }

    // Merge all non-circular polylines into at most 2 compound <path> strings per part to stay well under <120 paths
    const strokePathCmds = rawPolylines.map((poly) =>
      poly
        .map(([x, y], i) => `${i === 0 ? "M" : "L"}${x.toFixed(1)} ${y.toFixed(1)}`)
        .join(" "),
    );

    const occlusionPath = silDParts.length > 0 ? silDParts.join(" ") : null;
    const featurePath = strokePathCmds.length > 0 ? strokePathCmds.join(" ") : null;

    if (occlusionPath) totalPrimitives += 1;
    if (featurePath) totalPrimitives += 1;
    totalPrimitives += ellipses.length;

    outputParts.push({
      id: part.nodeName,
      role: part.role,
      stroke: part.stroke,
      depthNorm: +depthNorm.toFixed(3),
      occlusionPath,
      featurePath,
      ellipses,
    });
  }

  if (totalPrimitives >= 120) {
    throw new Error(`Hairline primitive count ${totalPrimitives} exceeds <120 path budget`);
  }

  // Write typed module consumed by components/hairline-hub-figure.tsx
  const tsContent = `// Auto-generated from artifacts/hub-hires.glb by scripts/glb-to-hairline.mjs
export type HairlineEllipse = {
  cx: number;
  cy: number;
  rx: number;
  ry: number;
  rot: number;
};

export type HairlinePart = {
  id: string;
  role: string;
  stroke: "hi" | "mid" | "accent";
  depthNorm: number;
  occlusionPath: string | null;
  featurePath: string | null;
  ellipses: HairlineEllipse[];
};

export const HAIRLINE_HUB_VIEWBOX = "0 0 640 400";
export const HAIRLINE_HUB_PRIMITIVES = ${totalPrimitives};
export const HAIRLINE_HUB_PARTS: HairlinePart[] = ${JSON.stringify(outputParts, null, 2)};
`;
  fs.writeFileSync(outDataTs, tsContent);

  // Also emit a standalone preview SVG for visual + validate-hairline inspection
  const strokeHex = (kind) =>
    kind === "hi" ? "#f2f4f8" : kind === "accent" ? "#225bff" : "#8a91a0";

  const svgGroups = outputParts
    .map((p) => {
      const els = [];
      if (p.occlusionPath) {
        els.push(`<path d="${p.occlusionPath}" fill="#121418" stroke="none" />`);
      }
      if (p.featurePath) {
        els.push(
          `<path d="${p.featurePath}" fill="none" stroke="${strokeHex(p.stroke)}" stroke-width="1.1" stroke-linecap="round" stroke-linejoin="round" />`,
        );
      }
      for (const e of p.ellipses) {
        els.push(
          `<ellipse cx="${e.cx}" cy="${e.cy}" rx="${e.rx}" ry="${e.ry}" transform="rotate(${e.rot} ${e.cx} ${e.cy})" fill="none" stroke="${strokeHex(p.stroke)}" stroke-width="1.1" />`,
        );
      }
      return `  <g data-part="${p.id}" data-depth="${p.depthNorm}">\n    ${els.join("\n    ")}\n  </g>`;
    })
    .join("\n");

  const svgContent = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 640 400" width="640" height="400" aria-hidden="true">
  <rect width="640" height="400" fill="#0e1015" />
${svgGroups}
</svg>
`;
  fs.mkdirSync(path.dirname(outPreviewSvg), { recursive: true });
  fs.writeFileSync(outPreviewSvg, svgContent);

  console.log(
    `glb-to-hairline: generated ${outputParts.length} exploded hub parts, ${totalPrimitives} SVG primitives (<120 budget)`,
  );
}

main().catch((err) => {
  console.error("glb-to-hairline FAILED:", err);
  process.exit(1);
});
