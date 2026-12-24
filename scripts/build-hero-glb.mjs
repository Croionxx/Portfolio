import fs from "node:fs";
import path from "node:path";
import { createRequire } from "node:module";
import { Document, NodeIO } from "@gltf-transform/core";
import { KHRDracoMeshCompression } from "@gltf-transform/extensions";
import { draco, weld } from "@gltf-transform/functions";

const require = createRequire(import.meta.url);
const initOcct = require("occt-import-js");
const draco3d = require("draco3dgltf");

const root = process.cwd();
const partMapPath = path.join(root, "scripts", "hub-part-map.json");
const outRuntimeGlb = path.join(root, "public", "models", "dead-spindle-hub.glb");
const outHiresGlb = path.join(root, "artifacts", "hub-hires.glb");
const outHiresMeta = path.join(root, "artifacts", "hub-hires-meta.json");

const MATERIALS = {
  steel: { baseColorFactor: [0.72, 0.75, 0.79, 1], metallicFactor: 0.85, roughnessFactor: 0.30 },
  machined: { baseColorFactor: [0.85, 0.87, 0.90, 1], metallicFactor: 0.78, roughnessFactor: 0.24 },
  polishedSteel: { baseColorFactor: [0.90, 0.92, 0.94, 1], metallicFactor: 0.92, roughnessFactor: 0.18 },
  matte: { baseColorFactor: [0.46, 0.49, 0.54, 1], metallicFactor: 0.45, roughnessFactor: 0.54 },
  darkSteel: { baseColorFactor: [0.34, 0.37, 0.42, 1], metallicFactor: 0.82, roughnessFactor: 0.38 },
};

function computeMeshStats(mesh) {
  const pos = mesh.attributes.position.array;
  const idx = mesh.index.array;
  const min = [Infinity, Infinity, Infinity];
  const max = [-Infinity, -Infinity, -Infinity];
  for (let i = 0; i < pos.length; i += 3) {
    for (let a = 0; a < 3; a += 1) {
      if (pos[i + a] < min[a]) min[a] = pos[i + a];
      if (pos[i + a] > max[a]) max[a] = pos[i + a];
    }
  }
  let signedVol = 0;
  for (let i = 0; i < idx.length; i += 3) {
    const a = idx[i] * 3;
    const b = idx[i + 1] * 3;
    const c = idx[i + 2] * 3;
    const ax = pos[a], ay = pos[a + 1], az = pos[a + 2];
    const bx = pos[b], by = pos[b + 1], bz = pos[b + 2];
    const cx = pos[c], cy = pos[c + 1], cz = pos[c + 2];
    signedVol +=
      (ax * (by * cz - bz * cy) -
        ay * (bx * cz - bz * cx) +
        az * (bx * cy - by * cx)) /
      6;
  }
  return {
    min,
    max,
    dims: [max[0] - min[0], max[1] - min[1], max[2] - min[2]],
    center: [(max[0] + min[0]) / 2, (max[1] + min[1]) / 2, (max[2] + min[2]) / 2],
    volumeMm3: Math.abs(signedVol),
    tris: idx.length / 3,
  };
}

function matchPartSignature(stats, partMap) {
  const matches = [];
  for (const spec of partMap.parts) {
    const dimsOk =
      Math.abs(stats.dims[0] - spec.dimsMm[0]) <= spec.dimsToleranceMm &&
      Math.abs(stats.dims[1] - spec.dimsMm[1]) <= spec.dimsToleranceMm &&
      Math.abs(stats.dims[2] - spec.dimsMm[2]) <= spec.dimsToleranceMm;
    const volRelDiff =
      Math.abs(stats.volumeMm3 - spec.volumeMm3) / Math.max(spec.volumeMm3, 1);
    const volOk = volRelDiff <= spec.volumeTolerancePct / 100;
    if (dimsOk && volOk) {
      matches.push({ spec, volRelDiff });
    }
  }
  if (matches.length === 0) return null;
  matches.sort((a, b) => a.volRelDiff - b.volRelDiff);
  return matches[0].spec;
}

// SolidWorks STEP (X_sw, Y_sw=up, Z_sw=axial) -> Three.js Y-up, axial along X, right-handed (det = +1)
function transformPointMmToMeters(x, y, z, assemblyCenterMm, unitScale) {
  const dx = (x - assemblyCenterMm[0]) * unitScale;
  const dy = (y - assemblyCenterMm[1]) * unitScale;
  const dz = (z - assemblyCenterMm[2]) * unitScale;
  return [dz, dy, -dx];
}

function transformNormal(nx, ny, nz) {
  return [nz, ny, -nx];
}

function buildGltfDocument(meshes, partMap, { includeDropped }) {
  const doc = new Document();
  const buffer = doc.createBuffer();
  const scene = doc.createScene("DeadSpindleHubAssembly");

  const matCache = new Map();
  for (const [key, props] of Object.entries(MATERIALS)) {
    const m = doc
      .createMaterial(key)
      .setBaseColorFactor(props.baseColorFactor)
      .setMetallicFactor(props.metallicFactor)
      .setRoughnessFactor(props.roughnessFactor);
    matCache.set(key, m);
  }

  // Global assembly center in mm across retained meshes
  let gMin = [Infinity, Infinity, Infinity];
  let gMax = [-Infinity, -Infinity, -Infinity];
  const entries = [];
  for (let i = 0; i < meshes.length; i += 1) {
    const mesh = meshes[i];
    const stats = computeMeshStats(mesh);
    const spec = matchPartSignature(stats, partMap);
    if (!spec) {
      throw new Error(
        `Unmapped STEP mesh [${i}] name="${mesh.name}" dims=${JSON.stringify(
          stats.dims.map((v) => +v.toFixed(2)),
        )} volMm3=${stats.volumeMm3.toFixed(1)}`,
      );
    }
    if (!includeDropped && spec.dropInRuntime) continue;
    for (let a = 0; a < 3; a += 1) {
      if (stats.min[a] < gMin[a]) gMin[a] = stats.min[a];
      if (stats.max[a] > gMax[a]) gMax[a] = stats.max[a];
    }
    entries.push({ index: i, mesh, stats, spec });
  }

  const assemblyCenterMm = [
    (gMin[0] + gMax[0]) / 2,
    (gMin[1] + gMax[1]) / 2,
    (gMin[2] + gMax[2]) / 2,
  ];
  const unitScale = partMap.unitScaleToMeters;

  // Verify bounding-sphere radius assertion in meters
  let maxRadiusSq = 0;
  const roleCounts = new Map();
  const partMetadata = [];
  let totalTris = 0;

  for (const entry of entries) {
    const { mesh, stats, spec } = entry;
    const count = (roleCounts.get(spec.role) ?? 0) + 1;
    roleCounts.set(spec.role, count);
    const nodeName = `${spec.role}_${count}`;

    const partCenterMeters = transformPointMmToMeters(
      stats.center[0],
      stats.center[1],
      stats.center[2],
      assemblyCenterMm,
      unitScale,
    );

    const srcPos = mesh.attributes.position.array;
    const srcNorm = mesh.attributes.normal?.array ?? null;
    const srcIdx = mesh.index.array;

    const posOut = new Float32Array(srcPos.length);
    const normOut = srcNorm ? new Float32Array(srcNorm.length) : null;

    for (let k = 0; k < srcPos.length; k += 3) {
      const [wx, wy, wz] = transformPointMmToMeters(
        srcPos[k],
        srcPos[k + 1],
        srcPos[k + 2],
        assemblyCenterMm,
        unitScale,
      );
      const rSq = wx * wx + wy * wy + wz * wz;
      if (rSq > maxRadiusSq) maxRadiusSq = rSq;
      // Re-center geometry on part's own centroid for true radial scroll-explode
      posOut[k] = wx - partCenterMeters[0];
      posOut[k + 1] = wy - partCenterMeters[1];
      posOut[k + 2] = wz - partCenterMeters[2];

      if (normOut && srcNorm) {
        const [nx, ny, nz] = transformNormal(
          srcNorm[k],
          srcNorm[k + 1],
          srcNorm[k + 2],
        );
        normOut[k] = nx;
        normOut[k + 1] = ny;
        normOut[k + 2] = nz;
      }
    }

    const posAccessor = doc
      .createAccessor(`${nodeName}_pos`)
      .setType("VEC3")
      .setArray(posOut)
      .setBuffer(buffer);
    const idxAccessor = doc
      .createAccessor(`${nodeName}_idx`)
      .setType("SCALAR")
      .setArray(new Uint32Array(srcIdx))
      .setBuffer(buffer);

    const prim = doc
      .createPrimitive()
      .setAttribute("POSITION", posAccessor)
      .setIndices(idxAccessor)
      .setMaterial(matCache.get(spec.material));

    if (normOut) {
      const normAccessor = doc
        .createAccessor(`${nodeName}_norm`)
        .setType("VEC3")
        .setArray(normOut)
        .setBuffer(buffer);
      prim.setAttribute("NORMAL", normAccessor);
    }

    const gltfMesh = doc.createMesh(nodeName).addPrimitive(prim);
    const node = doc
      .createNode(nodeName)
      .setMesh(gltfMesh)
      .setTranslation(partCenterMeters);
    scene.addChild(node);

    totalTris += stats.tris;
    partMetadata.push({
      nodeName,
      role: spec.role,
      label: spec.label,
      stepName: mesh.name,
      translationMeters: partCenterMeters.map((v) => +v.toFixed(6)),
      tris: stats.tris,
      brepFaces: mesh.brep_faces ?? [],
    });
  }

  const boundingSphereRadius = Math.sqrt(maxRadiusSq);
  const { min, max } = partMap.boundingSphereRadiusMeters;
  if (boundingSphereRadius < min || boundingSphereRadius > max) {
    throw new Error(
      `Bounding sphere radius ${boundingSphereRadius.toFixed(4)} m outside asserted [${min}, ${max}] m`,
    );
  }

  return { doc, totalTris, boundingSphereRadius, partMetadata };
}

async function main() {
  const partMap = JSON.parse(fs.readFileSync(partMapPath, "utf8"));
  if (!fs.existsSync(partMap.stepFile)) {
    throw new Error(`STEP file not found: ${partMap.stepFile}`);
  }

  const occt = await initOcct();
  const stepBuf = new Uint8Array(fs.readFileSync(partMap.stepFile));

  // 1. Un-decimated high-res intermediate + B-rep face groupings for Tier C
  const hiresRes = occt.ReadStepFile(stepBuf, {
    linearDeflection: 0.025,
    angularDeflection: 0.15,
  });
  if (!hiresRes.success) throw new Error("Failed to parse STEP for hi-res");

  const hiresBuild = buildGltfDocument(hiresRes.meshes, partMap, {
    includeDropped: true,
  });

  const io = new NodeIO().registerExtensions([KHRDracoMeshCompression]).registerDependencies({
    "draco3d.decoder": await draco3d.createDecoderModule(),
    "draco3d.encoder": await draco3d.createEncoderModule(),
  });

  fs.mkdirSync(path.dirname(outHiresGlb), { recursive: true });
  await io.write(outHiresGlb, hiresBuild.doc);
  fs.writeFileSync(
    outHiresMeta,
    JSON.stringify(
      {
        stepFile: partMap.stepFile,
        boundingSphereRadiusMeters: +hiresBuild.boundingSphereRadius.toFixed(6),
        totalTris: hiresBuild.totalTris,
        parts: hiresBuild.partMetadata,
      },
      null,
      2,
    ),
  );
  console.log(
    `build-hero-glb: saved hi-res ${path.relative(root, outHiresGlb)} (${hiresBuild.totalTris} tris, r=${hiresBuild.boundingSphereRadius.toFixed(4)} m, ${hiresBuild.partMetadata.length} parts)`,
  );

  // 2. Runtime Draco-compressed GLB (<50k tris, <3 MB)
  const runtimeRes = occt.ReadStepFile(stepBuf, {
    linearDeflection: 0.04,
    angularDeflection: 0.2,
  });
  if (!runtimeRes.success) throw new Error("Failed to parse STEP for runtime");

  const runtimeBuild = buildGltfDocument(runtimeRes.meshes, partMap, {
    includeDropped: false,
  });

  if (runtimeBuild.totalTris >= 50_000) {
    throw new Error(
      `Runtime triangle count ${runtimeBuild.totalTris} exceeds 50,000 budget`,
    );
  }

  await runtimeBuild.doc.transform(
    weld({ tolerance: 0.0001 }),
    draco({
      method: "edgebreaker",
      quantizePosition: 15,
      quantizeNormal: 10,
      quantizeGeneric: 12,
    }),
  );

  fs.mkdirSync(path.dirname(outRuntimeGlb), { recursive: true });
  await io.write(outRuntimeGlb, runtimeBuild.doc);

  const glbBytes = fs.statSync(outRuntimeGlb).size;
  if (glbBytes >= 3 * 1024 * 1024) {
    throw new Error(`Runtime GLB size ${glbBytes} bytes exceeds 3 MB budget`);
  }

  console.log(
    `build-hero-glb: saved runtime ${path.relative(root, outRuntimeGlb)} (${runtimeBuild.totalTris} tris, ${(glbBytes / 1024).toFixed(1)} KB, ${runtimeBuild.partMetadata.length} parts, r=${runtimeBuild.boundingSphereRadius.toFixed(4)} m)`,
  );
}

main().catch((err) => {
  console.error("build-hero-glb FAILED:", err);
  process.exit(1);
});
