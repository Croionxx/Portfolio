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
const vehicleStep =
  "/Users/mac/Documents/ATVC/CAD_files/EBAJA_Full_Vehicle_Chassis2024_v4_Opt1_R1_BentUCA_CaseA_GAZ76.step";
const chassisStep =
  "/Users/mac/Documents/ATVC/CAD_files/Chassis_baja_latest_17-12-26.STEP";
const outGlb = path.join(root, "public", "models", "atvc-full-vehicle.glb");

// Studio dark-mode industrial + motorsport PBR palette (enhanced at runtime with procedural PBR maps + IBL)
const MATERIALS = {
  tireRubber: {
    baseColorFactor: [0.11, 0.12, 0.14, 1],
    metallicFactor: 0.04,
    roughnessFactor: 0.88,
  },
  rimAlloy: {
    baseColorFactor: [0.58, 0.62, 0.70, 1],
    metallicFactor: 0.92,
    roughnessFactor: 0.22,
  },
  rotorSteel: {
    baseColorFactor: [0.84, 0.87, 0.92, 1],
    metallicFactor: 0.96,
    roughnessFactor: 0.16,
  },
  chromolyFrame: {
    baseColorFactor: [0.24, 0.27, 0.33, 1],
    metallicFactor: 0.72,
    roughnessFactor: 0.34,
  },
  machinedAl: {
    baseColorFactor: [0.82, 0.86, 0.92, 1],
    metallicFactor: 0.92,
    roughnessFactor: 0.20,
  },
  controlArm: {
    baseColorFactor: [0.30, 0.33, 0.40, 1],
    metallicFactor: 0.76,
    roughnessFactor: 0.36,
  },
  coiloverAccent: {
    baseColorFactor: [0.976, 0.451, 0.086, 1],
    metallicFactor: 0.42,
    roughnessFactor: 0.28,
  },
  cobaltAccent: {
    baseColorFactor: [0.133, 0.357, 1.0, 1],
    metallicFactor: 0.58,
    roughnessFactor: 0.22,
  },
  batteryCarbon: {
    baseColorFactor: [0.16, 0.18, 0.22, 1],
    metallicFactor: 0.28,
    roughnessFactor: 0.42,
  },
  bodyLivery: {
    baseColorFactor: [0.95, 0.97, 1.0, 1],
    metallicFactor: 0.22,
    roughnessFactor: 0.26,
  },
  aeroCarbon: {
    baseColorFactor: [0.14, 0.16, 0.20, 1],
    metallicFactor: 0.30,
    roughnessFactor: 0.34,
  },
  ledHeadlight: {
    baseColorFactor: [0.86, 0.95, 1.0, 1],
    metallicFactor: 0.1,
    roughnessFactor: 0.12,
  },
};

function getBounds(pos) {
  const min = [Infinity, Infinity, Infinity];
  const max = [-Infinity, -Infinity, -Infinity];
  for (let i = 0; i < pos.length; i += 3) {
    for (let a = 0; a < 3; a += 1) {
      if (pos[i + a] < min[a]) min[a] = pos[i + a];
      if (pos[i + a] > max[a]) max[a] = pos[i + a];
    }
  }
  return {
    min,
    max,
    dims: [max[0] - min[0], max[1] - min[1], max[2] - min[2]],
    ctr: [(max[0] + min[0]) / 2, (max[1] + min[1]) / 2, (max[2] + min[2]) / 2],
  };
}

// Vehicle STEP coords (X=forward, Y=left, Z=up) -> Three.js right-handed Y-up meters (X=forward, Y=up, Z=right)
const X_CENTER_MM = -700;
const Z_GROUND_MM = -5;
const MM_TO_M = 0.001;

function vehPtToThree(x, y, z) {
  return [
    (x - X_CENTER_MM) * MM_TO_M,
    (z - Z_GROUND_MM) * MM_TO_M,
    -y * MM_TO_M,
  ];
}

function vehNormToThree(nx, ny, nz) {
  return [nx, nz, -ny];
}

function chassisPtToThree(xc, yc, zc) {
  const xv = -xc - 660;
  const yv = zc;
  const zv = yc + 245;
  return vehPtToThree(xv, yv, zv);
}

function chassisNormToThree(nx, ny, nz) {
  return vehNormToThree(-nx, nz, ny);
}

const WHEEL_CENTERS_THREE = {
  wheel_FR: vehPtToThree(0, -675, 295),
  wheel_FL: vehPtToThree(0, 675, 295),
  wheel_RR: vehPtToThree(-1400, -627, 295),
  wheel_RL: vehPtToThree(-1400, 627, 295),
};

function classifyVehicleMesh(idx, bounds) {
  const [dx, dy, dz] = bounds.dims;
  const [cx, cy, cz] = bounds.ctr;
  const maxDim = Math.max(dx, dy, dz);

  const isFront = cx > -500;
  const isLeft = cy > 0;
  const absY = Math.abs(cy);

  if (absY > 560 && Math.abs(cz - 295) < 60 && maxDim >= 180) {
    const group = isFront
      ? isLeft
        ? "wheel_FL"
        : "wheel_FR"
      : isLeft
        ? "wheel_RL"
        : "wheel_RR";
    if (maxDim >= 500) return { group, mat: "tireRubber" };
    if (dy <= 12) return { group, mat: "rotorSteel" };
    return { group, mat: "rimAlloy" };
  }

  if (idx === 335) return { group: "chassis_body", mat: "chromolyFrame" };
  if (idx === 336) return { group: "battery_pack", mat: "batteryCarbon" };
  if (idx === 343) return { group: "battery_pack", mat: "cobaltAccent" };
  if (idx >= 337 && idx <= 342) return { group: "powertrain", mat: "machinedAl" };
  if (idx === 334) return { group: "chassis_body", mat: "machinedAl" };

  const suspGroup = isFront
    ? isLeft
      ? "susp_FL"
      : "susp_FR"
    : isLeft
      ? "susp_RL"
      : "susp_RR";

  if (dz > 140 && cz > 360 && absY > 220 && absY < 450) {
    return { group: suspGroup, mat: "coiloverAccent" };
  }
  if (absY > 500) {
    return { group: suspGroup, mat: "machinedAl" };
  }
  if (!isFront && Math.abs(cx + 1400) < 90 && absY < 500 && cz > 290 && cz < 380) {
    return { group: suspGroup, mat: "rotorSteel" };
  }
  return { group: suspGroup, mat: "controlArm" };
}

// --- PROCEDURAL MESH BUILDER FOR BODYWORK, AERO DUCTS & 3D TIRE TREADS ---
function createMeshBuilder() {
  const pos = [];
  const norm = [];
  const uv = [];
  const idx = [];

  const addTri = (a, b, c, ua = [0, 0], ub = [1, 0], uc = [1, 1]) => {
    const abx = b[0] - a[0];
    const aby = b[1] - a[1];
    const abz = b[2] - a[2];
    const acx = c[0] - a[0];
    const acy = c[1] - a[1];
    const acz = c[2] - a[2];
    let nx = aby * acz - abz * acy;
    let ny = abz * acx - abx * acz;
    let nz = abx * acy - aby * acx;
    const len = Math.hypot(nx, ny, nz) || 1;
    nx /= len;
    ny /= len;
    nz /= len;

    const base = pos.length / 3;
    pos.push(a[0], a[1], a[2], b[0], b[1], b[2], c[0], c[1], c[2]);
    norm.push(nx, ny, nz, nx, ny, nz, nx, ny, nz);
    uv.push(ua[0], ua[1], ub[0], ub[1], uc[0], uc[1]);
    idx.push(base, base + 1, base + 2);
  };

  const addQuad = (a, b, c, d, ua = [0, 0], ub = [1, 0], uc = [1, 1], ud = [0, 1]) => {
    addTri(a, b, c, ua, ub, uc);
    addTri(a, c, d, ua, uc, ud);
  };

  // Adds a closed 6-face oriented hexahedron given 8 vertices:
  // bottom ring [b0, b1, b2, b3] (CCW when viewed from +normal) and top ring [t0, t1, t2, t3]
  const addHex = (b0, b1, b2, b3, t0, t1, t2, t3) => {
    // Top (+normal)
    addQuad(t0, t1, t2, t3);
    // Bottom (-normal)
    addQuad(b3, b2, b1, b0);
    // 4 Sides
    addQuad(b0, b1, t1, t0);
    addQuad(b1, b2, t2, t1);
    addQuad(b2, b3, t3, t2);
    addQuad(b3, b0, t0, t3);
  };

  // Adds a thick sculpted panel from a 2D grid of 3D points (rows x cols) with thickness along outward normal
  const addThickSheet = (grid, thickness = 0.012, uRange = [0, 1], vRange = [0, 1]) => {
    const rows = grid.length;
    const cols = grid[0].length;
    const inner = [];

    for (let r = 0; r < rows; r += 1) {
      const rowIn = [];
      for (let c = 0; c < cols; c += 1) {
        const p = grid[r][c];
        const pR = grid[Math.min(rows - 1, r + 1)][c];
        const pL = grid[Math.max(0, r - 1)][c];
        const pU = grid[r][Math.min(cols - 1, c + 1)];
        const pD = grid[r][Math.max(0, c - 1)];

        const dr = [pR[0] - pL[0], pR[1] - pL[1], pR[2] - pL[2]];
        const dc = [pU[0] - pD[0], pU[1] - pD[1], pU[2] - pD[2]];
        let nx = dr[1] * dc[2] - dr[2] * dc[1];
        let ny = dr[2] * dc[0] - dr[0] * dc[2];
        let nz = dr[0] * dc[1] - dr[1] * dc[0];
        const len = Math.hypot(nx, ny, nz) || 1;
        nx /= len;
        ny /= len;
        nz /= len;

        rowIn.push([
          p[0] - nx * thickness,
          p[1] - ny * thickness,
          p[2] - nz * thickness,
        ]);
      }
      inner.push(rowIn);
    }

    for (let r = 0; r < rows - 1; r += 1) {
      const u0 = uRange[0] + (uRange[1] - uRange[0]) * (r / (rows - 1));
      const u1 = uRange[0] + (uRange[1] - uRange[0]) * ((r + 1) / (rows - 1));
      for (let c = 0; c < cols - 1; c += 1) {
        const v0 = vRange[0] + (vRange[1] - vRange[0]) * (c / (cols - 1));
        const v1 = vRange[0] + (vRange[1] - vRange[0]) * ((c + 1) / (cols - 1));
        // Outer skin
        addQuad(
          grid[r][c],
          grid[r + 1][c],
          grid[r + 1][c + 1],
          grid[r][c + 1],
          [u0, v0],
          [u1, v0],
          [u1, v1],
          [u0, v1],
        );
        // Inner skin (reversed winding)
        addQuad(
          inner[r][c + 1],
          inner[r + 1][c + 1],
          inner[r + 1][c],
          inner[r][c],
          [u0, v1],
          [u1, v1],
          [u1, v0],
          [u0, v0],
        );
      }
    }

    // Stitch perimeter rim so every panel looks like real fabricated bodywork
    for (let r = 0; r < rows - 1; r += 1) {
      addQuad(grid[r][0], inner[r][0], inner[r + 1][0], grid[r + 1][0]);
      addQuad(
        grid[r + 1][cols - 1],
        inner[r + 1][cols - 1],
        inner[r][cols - 1],
        grid[r][cols - 1],
      );
    }
    for (let c = 0; c < cols - 1; c += 1) {
      addQuad(grid[0][c + 1], inner[0][c + 1], inner[0][c], grid[0][c]);
      addQuad(
        grid[rows - 1][c],
        inner[rows - 1][c],
        inner[rows - 1][c + 1],
        grid[rows - 1][c + 1],
      );
    }
  };

  // Loft a hollow or closed rectangular duct along a centerline of stations:
  // Each station: { x, y, z, w (half-width along Z), h (half-height along Y) }
  const addHollowDuct = (stations, wall = 0.012) => {
    const outerRings = [];
    const innerRings = [];
    for (const s of stations) {
      const ox = s.x;
      const oy = s.y;
      const oz = s.z;
      const w = s.w;
      const h = s.h;
      const wi = Math.max(0.008, w - wall);
      const hi = Math.max(0.008, h - wall);
      // 4 corners CCW looking from +X: top-right, top-left, bottom-left, bottom-right
      outerRings.push([
        [ox, oy + h, oz + w],
        [ox, oy + h, oz - w],
        [ox, oy - h, oz - w],
        [ox, oy - h, oz + w],
      ]);
      innerRings.push([
        [ox, oy + hi, oz + wi],
        [ox, oy + hi, oz - wi],
        [ox, oy - hi, oz - wi],
        [ox, oy - hi, oz + wi],
      ]);
    }

    for (let i = 0; i < stations.length - 1; i += 1) {
      const u0 = i / (stations.length - 1);
      const u1 = (i + 1) / (stations.length - 1);
      for (let k = 0; k < 4; k += 1) {
        const kn = (k + 1) % 4;
        // Outer shell
        addQuad(
          outerRings[i][k],
          outerRings[i][kn],
          outerRings[i + 1][kn],
          outerRings[i + 1][k],
          [u0, k * 0.25],
          [u0, (k + 1) * 0.25],
          [u1, (k + 1) * 0.25],
          [u1, k * 0.25],
        );
        // Inner throat (reversed winding)
        addQuad(
          innerRings[i + 1][k],
          innerRings[i + 1][kn],
          innerRings[i][kn],
          innerRings[i][k],
          [u1, k * 0.25],
          [u1, (k + 1) * 0.25],
          [u0, (k + 1) * 0.25],
          [u0, k * 0.25],
        );
      }
    }

    // Front intake lip bezel + rear outlet lip bezel
    for (let k = 0; k < 4; k += 1) {
      const kn = (k + 1) % 4;
      addQuad(outerRings[0][k], innerRings[0][k], innerRings[0][kn], outerRings[0][kn]);
      const last = stations.length - 1;
      addQuad(
        outerRings[last][kn],
        innerRings[last][kn],
        innerRings[last][k],
        outerRings[last][k],
      );
    }
  };

  const addBox = (cx, cy, cz, sx, sy, sz, rotZ = 0, rotY = 0) => {
    const hx = sx / 2;
    const hy = sy / 2;
    const hz = sz / 2;
    const cz0 = Math.cos(rotZ);
    const sz0 = Math.sin(rotZ);
    const cy0 = Math.cos(rotY);
    const sy0 = Math.sin(rotY);

    const xform = (lx, ly, lz) => {
      // rotZ then rotY
      const rx = lx * cz0 - ly * sz0;
      const ry = lx * sz0 + ly * cz0;
      const rz = lz;
      const fx = rx * cy0 + rz * sy0;
      const fz = -rx * sy0 + rz * cy0;
      return [cx + fx, cy + ry, cz + fz];
    };

    const b0 = xform(-hx, -hy, -hz);
    const b1 = xform(hx, -hy, -hz);
    const b2 = xform(hx, -hy, hz);
    const b3 = xform(-hx, -hy, hz);
    const t0 = xform(-hx, hy, -hz);
    const t1 = xform(hx, hy, -hz);
    const t2 = xform(hx, hy, hz);
    const t3 = xform(-hx, hy, hz);
    addHex(b0, b1, b2, b3, t0, t1, t2, t3);
  };

  const build = () => ({
    pos: new Float32Array(pos),
    norm: new Float32Array(norm),
    uv: new Float32Array(uv),
    idx: new Uint32Array(idx),
  });

  return { addTri, addQuad, addHex, addThickSheet, addHollowDuct, addBox, build };
}

/**
 * Generates physical 3D knobby Baja chevron tire treads + beadlock ring + bolts
 * around a wheel centered at `center` (world Three.js coords).
 */
function buildWheelOffroadUpgrades(center, isLeft) {
  const tread = createMeshBuilder();
  const beadlock = createMeshBuilder();
  const bolts = createMeshBuilder();

  const [cx, cy, cz] = center;
  const rInner = 0.289;
  const rOuter = 0.309; // +9 mm proud of 0.300 m CAD tire carcass for crisp knobby silhouette
  const pitchCount = 22;

  // 4 staggered chevron knobby lugs per pitch across the 0.184m tire width
  const lugBands = [
    { z0: -0.090, z1: -0.044, phase: 0.0, skew: 0.045, arc: 0.115 },
    { z0: -0.036, z1: -0.004, phase: 0.5, skew: -0.035, arc: 0.105 },
    { z0: 0.004, z1: 0.036, phase: 0.5, skew: 0.035, arc: 0.105 },
    { z0: 0.044, z1: 0.090, phase: 0.0, skew: -0.045, arc: 0.115 },
  ];

  for (let i = 0; i < pitchCount; i += 1) {
    const baseAngle = (i / pitchCount) * Math.PI * 2;
    for (const band of lugBands) {
      const aMid = baseAngle + (band.phase * Math.PI * 2) / pitchCount;
      const a0L = aMid - band.arc * 0.5;
      const a1L = aMid + band.arc * 0.5;
      const a0R = a0L + band.skew;
      const a1R = a1L + band.skew;

      // Slight bevel taper on outer tread face for rugged off-road block look
      const bevel = 0.014;
      const pt = (r, ang, zOff) => [
        cx + Math.cos(ang) * r,
        cy + Math.sin(ang) * r,
        cz + zOff,
      ];

      const b0 = pt(rInner, a0L, band.z0);
      const b1 = pt(rInner, a1L, band.z0);
      const b2 = pt(rInner, a1R, band.z1);
      const b3 = pt(rInner, a0R, band.z1);

      const t0 = pt(rOuter, a0L + bevel, band.z0 + 0.004);
      const t1 = pt(rOuter, a1L - bevel, band.z0 + 0.004);
      const t2 = pt(rOuter, a1R - bevel, band.z1 - 0.004);
      const t3 = pt(rOuter, a0R + bevel, band.z1 - 0.004);

      tread.addHex(b0, b1, b2, b3, t0, t1, t2, t3);
    }
  }

  // Outboard beadlock ring + 12 machined hex bolts
  const sideSign = isLeft ? -1 : 1;
  const zFace = cz + sideSign * 0.095;
  const zBack = cz + sideSign * 0.084;
  const segs = 24;
  const rRingIn = 0.148;
  const rRingOut = 0.172;

  for (let i = 0; i < segs; i += 1) {
    const a0 = (i / segs) * Math.PI * 2;
    const a1 = ((i + 1) / segs) * Math.PI * 2;
    const p = (r, a, z) => [cx + Math.cos(a) * r, cy + Math.sin(a) * r, z];

    const f0 = p(rRingIn, a0, zFace);
    const f1 = p(rRingOut, a0, zFace);
    const f2 = p(rRingOut, a1, zFace);
    const f3 = p(rRingIn, a1, zFace);
    const k0 = p(rRingIn, a0, zBack);
    const k1 = p(rRingOut, a0, zBack);
    const k2 = p(rRingOut, a1, zBack);
    const k3 = p(rRingIn, a1, zBack);

    if (sideSign > 0) {
      beadlock.addHex(k0, k1, k2, k3, f0, f1, f2, f3);
    } else {
      beadlock.addHex(f0, f1, f2, f3, k0, k1, k2, k3);
    }

    if (i % 2 === 0) {
      const rBolt = (rRingIn + rRingOut) * 0.5;
      const bx = cx + Math.cos(a0) * rBolt;
      const by = cy + Math.sin(a0) * rBolt;
      bolts.addBox(bx, by, zFace + sideSign * 0.004, 0.011, 0.011, 0.009, a0, 0);
    }
  }

  return {
    tread: tread.build(),
    beadlock: beadlock.build(),
    bolts: bolts.build(),
  };
}

/**
 * Generates minimalist, CAD-conforming Baja bodywork positioned strictly outside
 * the measured `chassis_spaceframe` X-slice tube envelope (+14 mm clearance) and
 * completely clear of front/rear suspension arms, coilovers, and wheels.
 */
function buildConformingBajaBodywork() {
  const livery = createMeshBuilder();
  const carbon = createMeshBuilder();
  const leds = createMeshBuilder();

  // 1. FRONT CONFORMING HOOD / NOSE SKIN (X: +1.015 -> +0.28)
  // Sits strictly above measured front spaceframe (yMax 0.612) and clear of front shocks/A-arms.
  {
    const stations = [
      { x: 1.015, yEdge: 0.315, yCrown: 0.340, wEdge: 0.155 },
      { x: 0.880, yEdge: 0.628, yCrown: 0.654, wEdge: 0.218 },
      { x: 0.640, yEdge: 0.628, yCrown: 0.660, wEdge: 0.222 },
      { x: 0.460, yEdge: 0.630, yCrown: 0.668, wEdge: 0.268 },
      { x: 0.280, yEdge: 0.638, yCrown: 0.678, wEdge: 0.342 },
    ];
    const hoodGrid = stations.map((s) => [
      [s.x, s.yEdge, -s.wEdge],
      [s.x, s.yEdge + (s.yCrown - s.yEdge) * 0.65, -s.wEdge * 0.55],
      [s.x, s.yCrown, 0],
      [s.x, s.yEdge + (s.yCrown - s.yEdge) * 0.65, s.wEdge * 0.55],
      [s.x, s.yEdge, s.wEdge],
    ]);
    livery.addThickSheet(hoodGrid, 0.006, [0.05, 0.50], [0.06, 0.94]);

    // Slim recessed nose LED DRL blades tucked neatly onto the outer nose brow
    leds.addBox(0.955, 0.525, -0.115, 0.085, 0.015, 0.032, 0.58, -0.16);
    leds.addBox(0.955, 0.525, 0.115, 0.085, 0.015, 0.032, 0.58, 0.16);
  }

  // 2. FLUSH COCKPIT SIDE SKINS (X: +0.28 -> -0.34)
  // Bolted +14 mm outside the real SIM tubes, strictly between front (X>=0.40) and rear (X<=-0.40) wheels.
  for (const side of [-1, 1]) {
    const sideStations = [
      { x: 0.28, yBot: 0.255, yMid: 0.430, yTop: 0.595, zBot: side * 0.315, zMid: side * 0.365, zTop: side * 0.365 },
      { x: 0.14, yBot: 0.250, yMid: 0.435, yTop: 0.605, zBot: side * 0.335, zMid: side * 0.408, zTop: side * 0.408 },
      { x: -0.08, yBot: 0.250, yMid: 0.440, yTop: 0.615, zBot: side * 0.345, zMid: side * 0.452, zTop: side * 0.448 },
      { x: -0.34, yBot: 0.255, yMid: 0.450, yTop: 0.630, zBot: side * 0.365, zMid: side * 0.486, zTop: side * 0.486 },
    ];

    // Order columns so addThickSheet normal points strictly outward (+Z for right, -Z for left)
    const sideGrid = sideStations.map((s) =>
      side > 0
        ? [
            [s.x, s.yTop, s.zTop],
            [s.x, s.yMid, s.zMid],
            [s.x, s.yBot, s.zBot],
          ]
        : [
            [s.x, s.yBot, s.zBot],
            [s.x, s.yMid, s.zMid],
            [s.x, s.yTop, s.zTop],
          ],
    );
    livery.addThickSheet(sideGrid, 0.006, [0.52, 0.95], [0.10, 0.90]);
  }

  // 3. SLEEK CARBON SIDE BATTERY-COOLING SCOOPS (X: -0.18 -> -0.58)
  // Strictly ABOVE rear suspension envelope (Y = 0.73..0.75 > susp max 0.696),
  // curving from outside the roll hoop inward into the 48V battery flanks.
  for (const side of [-1, 1]) {
    carbon.addHollowDuct(
      [
        { x: -0.18, y: 0.74, z: side * 0.485, w: 0.042, h: 0.052 },
        { x: -0.32, y: 0.745, z: side * 0.455, w: 0.040, h: 0.050 },
        { x: -0.46, y: 0.74, z: side * 0.345, w: 0.038, h: 0.048 },
        { x: -0.58, y: 0.73, z: side * 0.225, w: 0.036, h: 0.046 },
      ],
      0.007,
    );
  }

  // 4. MINIMALIST CARBON REAR BATTERY DECK SHROUD (X: -0.42 -> -0.82)
  // Sits +16 mm above the 48V battery enclosure (yMax 0.790, |Z| <= 0.203) with 3 low-profile louvers.
  {
    const deckStations = [
      { x: -0.42, yEdge: 0.806, yCrown: 0.824, wEdge: 0.215 },
      { x: -0.62, yEdge: 0.795, yCrown: 0.812, wEdge: 0.210 },
      { x: -0.82, yEdge: 0.775, yCrown: 0.792, wEdge: 0.195 },
    ];
    const deckGrid = deckStations.map((s) => [
      [s.x, s.yEdge, -s.wEdge],
      [s.x, s.yEdge + (s.yCrown - s.yEdge) * 0.65, -s.wEdge * 0.55],
      [s.x, s.yCrown, 0],
      [s.x, s.yEdge + (s.yCrown - s.yEdge) * 0.65, s.wEdge * 0.55],
      [s.x, s.yEdge, s.wEdge],
    ]);
    carbon.addThickSheet(deckGrid, 0.006, [0.1, 0.9], [0.1, 0.9]);

    for (let i = 0; i < 3; i += 1) {
      const lx = -0.52 - i * 0.11;
      const ly = 0.822 - i * 0.011;
      carbon.addBox(lx, ly, 0, 0.042, 0.008, 0.26, -0.22, 0);
    }
  }

  return {
    livery: livery.build(),
    carbon: carbon.build(),
    leds: leds.build(),
  };
}

function computeUv(lx, ly, lz, nx, ny, nz, matName) {
  if (matName === "tireRubber") {
    const angle = Math.atan2(ly, lx);
    const u = (angle / (Math.PI * 2) + 0.5) * 6.0;
    const v = lz * 4.2 + 0.5;
    return [u, v];
  }
  if (matName === "rotorSteel") {
    return [lx * 4.5 + 0.5, ly * 4.5 + 0.5];
  }
  if (matName === "coiloverAccent") {
    const angle = Math.atan2(lz, lx);
    return [angle / (Math.PI * 2) + 0.5, ly * 18.0];
  }
  const ax = Math.abs(nx);
  const ay = Math.abs(ny);
  const az = Math.abs(nz);
  const scale = matName === "batteryCarbon" || matName === "aeroCarbon" ? 5.5 : 3.2;
  if (ax >= ay && ax >= az) {
    return [lz * scale, ly * scale];
  }
  if (ay >= ax && ay >= az) {
    return [lx * scale, lz * scale];
  }
  return [lx * scale, ly * scale];
}

function mergeBucketPrimitives(entries, pivotThree, matName) {
  let totalVerts = 0;
  let totalIndices = 0;
  for (const e of entries) {
    totalVerts += e.pos.length / 3;
    totalIndices += e.idx.length;
  }
  const pos = new Float32Array(totalVerts * 3);
  const norm = new Float32Array(totalVerts * 3);
  const uv = new Float32Array(totalVerts * 2);
  const idx = new Uint32Array(totalIndices);

  let vOffset = 0;
  let iOffset = 0;
  for (const e of entries) {
    const count = e.pos.length / 3;
    const hasExplicitUv = Boolean(e.uv && e.uv.length === count * 2);
    for (let v = 0; v < count; v += 1) {
      const k = v * 3;
      const lx = e.pos[k] - pivotThree[0];
      const ly = e.pos[k + 1] - pivotThree[1];
      const lz = e.pos[k + 2] - pivotThree[2];
      const nx = e.norm[k];
      const ny = e.norm[k + 1];
      const nz = e.norm[k + 2];

      const dst3 = (vOffset + v) * 3;
      pos[dst3] = lx;
      pos[dst3 + 1] = ly;
      pos[dst3 + 2] = lz;
      norm[dst3] = nx;
      norm[dst3 + 1] = ny;
      norm[dst3 + 2] = nz;

      const dst2 = (vOffset + v) * 2;
      if (hasExplicitUv && matName === "bodyLivery") {
        uv[dst2] = e.uv[v * 2];
        uv[dst2 + 1] = e.uv[v * 2 + 1];
      } else {
        const [u, tv] = computeUv(lx, ly, lz, nx, ny, nz, matName);
        uv[dst2] = u;
        uv[dst2 + 1] = tv;
      }
    }
    for (let k = 0; k < e.idx.length; k += 1) {
      idx[iOffset + k] = e.idx[k] + vOffset;
    }
    vOffset += count;
    iOffset += e.idx.length;
  }

  return { pos, norm, uv, idx };
}

async function main() {
  const occt = await initOcct();

  console.log("Reading ATVC full vehicle STEP...");
  const vehRes = occt.ReadStepFile(new Uint8Array(fs.readFileSync(vehicleStep)), {
    linearDeflection: 2.0,
    angularDeflection: 0.28,
  });
  if (!vehRes.success) throw new Error("Failed to read vehicle STEP");

  console.log("Reading ATVC tubular chassis STEP...");
  const chRes = occt.ReadStepFile(new Uint8Array(fs.readFileSync(chassisStep)), {
    linearDeflection: 2.0,
    angularDeflection: 0.28,
  });
  if (!chRes.success) throw new Error("Failed to read chassis STEP");

  const groups = new Map();
  const addToGroup = (groupName, matName, pos, norm, idx, uv = null) => {
    if (!groups.has(groupName)) groups.set(groupName, new Map());
    const matMap = groups.get(groupName);
    if (!matMap.has(matName)) matMap.set(matName, []);
    matMap.get(matName).push({ pos, norm, idx, uv });
  };

  let totalTris = 0;

  vehRes.meshes.forEach((m, i) => {
    const srcPos = m.attributes.position.array;
    const srcNorm = m.attributes.normal?.array;
    const srcIdx = m.index.array;
    const bounds = getBounds(srcPos);
    const { group, mat } = classifyVehicleMesh(i, bounds);

    const posOut = new Float32Array(srcPos.length);
    const normOut = new Float32Array(srcPos.length);
    for (let k = 0; k < srcPos.length; k += 3) {
      const [tx, ty, tz] = vehPtToThree(srcPos[k], srcPos[k + 1], srcPos[k + 2]);
      posOut[k] = tx;
      posOut[k + 1] = ty;
      posOut[k + 2] = tz;
      if (srcNorm) {
        const [nx, ny, nz] = vehNormToThree(
          srcNorm[k],
          srcNorm[k + 1],
          srcNorm[k + 2],
        );
        normOut[k] = nx;
        normOut[k + 1] = ny;
        normOut[k + 2] = nz;
      } else {
        normOut[k + 1] = 1;
      }
    }
    totalTris += srcIdx.length / 3;
    addToGroup(group, mat, posOut, normOut, srcIdx);
  });

  chRes.meshes.forEach((m) => {
    const srcPos = m.attributes.position.array;
    const srcNorm = m.attributes.normal?.array;
    const srcIdx = m.index.array;
    const posOut = new Float32Array(srcPos.length);
    const normOut = new Float32Array(srcPos.length);
    for (let k = 0; k < srcPos.length; k += 3) {
      const [tx, ty, tz] = chassisPtToThree(
        srcPos[k],
        srcPos[k + 1],
        srcPos[k + 2],
      );
      posOut[k] = tx;
      posOut[k + 1] = ty;
      posOut[k + 2] = tz;
      if (srcNorm) {
        const [nx, ny, nz] = chassisNormToThree(
          srcNorm[k],
          srcNorm[k + 1],
          srcNorm[k + 2],
        );
        normOut[k] = nx;
        normOut[k + 1] = ny;
        normOut[k + 2] = nz;
      } else {
        normOut[k + 1] = 1;
      }
    }
    totalTris += srcIdx.length / 3;
    addToGroup("chassis_spaceframe", "chromolyFrame", posOut, normOut, srcIdx);
  });

  // Add physical 3D knobby Baja tire treads + beadlock rings + bolts to all 4 wheels
  for (const [wheelName, center] of Object.entries(WHEEL_CENTERS_THREE)) {
    const isLeft = wheelName.endsWith("L");
    const up = buildWheelOffroadUpgrades(center, isLeft);
    addToGroup(wheelName, "tireRubber", up.tread.pos, up.tread.norm, up.tread.idx);
    addToGroup(wheelName, "rimAlloy", up.beadlock.pos, up.beadlock.norm, up.beadlock.idx);
    addToGroup(wheelName, "machinedAl", up.bolts.pos, up.bolts.norm, up.bolts.idx);
    totalTris +=
      up.tread.idx.length / 3 +
      up.beadlock.idx.length / 3 +
      up.bolts.idx.length / 3;
  }

  // Add CAD-conforming Baja bodywork + sleek carbon battery cooling ducts
  const aero = buildConformingBajaBodywork();
  addToGroup(
    "aero_bodywork",
    "bodyLivery",
    aero.livery.pos,
    aero.livery.norm,
    aero.livery.idx,
    aero.livery.uv,
  );
  addToGroup(
    "aero_bodywork",
    "ledHeadlight",
    aero.leds.pos,
    aero.leds.norm,
    aero.leds.idx,
  );
  addToGroup(
    "aero_ducts",
    "aeroCarbon",
    aero.carbon.pos,
    aero.carbon.norm,
    aero.carbon.idx,
  );
  totalTris +=
    aero.livery.idx.length / 3 +
    aero.leds.idx.length / 3 +
    aero.carbon.idx.length / 3;

  const doc = new Document();
  const buffer = doc.createBuffer();
  const scene = doc.createScene("ATVC_Full_Vehicle");

  const matCache = new Map();
  for (const [key, props] of Object.entries(MATERIALS)) {
    matCache.set(
      key,
      doc
        .createMaterial(key)
        .setBaseColorFactor(props.baseColorFactor)
        .setMetallicFactor(props.metallicFactor)
        .setRoughnessFactor(props.roughnessFactor),
    );
  }

  for (const [groupName, matMap] of groups.entries()) {
    let pivot = WHEEL_CENTERS_THREE[groupName];
    if (!pivot) {
      const min = [Infinity, Infinity, Infinity];
      const max = [-Infinity, -Infinity, -Infinity];
      for (const entries of matMap.values()) {
        for (const e of entries) {
          for (let k = 0; k < e.pos.length; k += 3) {
            for (let a = 0; a < 3; a += 1) {
              if (e.pos[k + a] < min[a]) min[a] = e.pos[k + a];
              if (e.pos[k + a] > max[a]) max[a] = e.pos[k + a];
            }
          }
        }
      }
      pivot = [
        (min[0] + max[0]) / 2,
        (min[1] + max[1]) / 2,
        (min[2] + max[2]) / 2,
      ];
    }

    const gltfMesh = doc.createMesh(groupName);
    for (const [matName, entries] of matMap.entries()) {
      const merged = mergeBucketPrimitives(entries, pivot, matName);
      const posAcc = doc
        .createAccessor(`${groupName}_${matName}_pos`)
        .setType("VEC3")
        .setArray(merged.pos)
        .setBuffer(buffer);
      const normAcc = doc
        .createAccessor(`${groupName}_${matName}_norm`)
        .setType("VEC3")
        .setArray(merged.norm)
        .setBuffer(buffer);
      const uvAcc = doc
        .createAccessor(`${groupName}_${matName}_uv`)
        .setType("VEC2")
        .setArray(merged.uv)
        .setBuffer(buffer);
      const idxAcc = doc
        .createAccessor(`${groupName}_${matName}_idx`)
        .setType("SCALAR")
        .setArray(merged.idx)
        .setBuffer(buffer);

      const prim = doc
        .createPrimitive()
        .setAttribute("POSITION", posAcc)
        .setAttribute("NORMAL", normAcc)
        .setAttribute("TEXCOORD_0", uvAcc)
        .setIndices(idxAcc)
        .setMaterial(matCache.get(matName));
      gltfMesh.addPrimitive(prim);
    }

    const node = doc
      .createNode(groupName)
      .setMesh(gltfMesh)
      .setTranslation(pivot);
    scene.addChild(node);
  }

  await doc.transform(
    weld({ tolerance: 0.0005 }),
    draco({
      method: "edgebreaker",
      quantizePosition: 14,
      quantizeNormal: 10,
      quantizeTexcoord: 12,
      quantizeGeneric: 12,
    }),
  );

  const io = new NodeIO()
    .registerExtensions([KHRDracoMeshCompression])
    .registerDependencies({
      "draco3d.decoder": await draco3d.createDecoderModule(),
      "draco3d.encoder": await draco3d.createEncoderModule(),
    });

  fs.mkdirSync(path.dirname(outGlb), { recursive: true });
  await io.write(outGlb, doc);
  const sizeKb = (fs.statSync(outGlb).size / 1024).toFixed(1);
  console.log(
    `build-atvc-glb: SUCCESS -> ${path.relative(root, outGlb)} (${Math.round(totalTris)} tris, ${sizeKb} KB, bodywork + aero ducts + 3D knobby treads)`,
  );
}

main().catch((err) => {
  console.error("build-atvc-glb FAILED:", err);
  process.exit(1);
});
