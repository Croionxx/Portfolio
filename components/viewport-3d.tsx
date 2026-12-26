"use client";

import type React from "react";
import * as THREE from "three";
import { useEffect, useId, useRef, useState } from "react";
import { DRACOLoader } from "three/examples/jsm/loaders/DRACOLoader.js";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import { OrbitControls } from "three/examples/jsm/controls/OrbitControls.js";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";
import { createAutomotivePbrBundle } from "@/lib/pbr-textures";
import type { BenchMedia } from "@/lib/projects";
import { assetPath } from "@/lib/site";

type Viewport3DProps = {
  bench: Extract<BenchMedia, { mode: "3d" }>;
  atvcGlbPath?: string;
  trackRef?: React.RefObject<HTMLElement | null>;
  stickyRef?: React.RefObject<HTMLElement | null>;
  unframed?: boolean;
};

type SemanticRole =
  | "wheel_FL"
  | "wheel_FR"
  | "wheel_RL"
  | "wheel_RR"
  | "susp_FL"
  | "susp_FR"
  | "susp_RL"
  | "susp_RR"
  | "chassis_spaceframe"
  | "chassis_body"
  | "battery_pack"
  | "powertrain"
  | "aero_bodywork"
  | "aero_ducts"
  | "generic";

type ExplodableNode = {
  object: THREE.Object3D;
  assembledPos: THREE.Vector3;
  explodedPos: THREE.Vector3;
  baseScale: THREE.Vector3;
  role: SemanticRole;
  label: string;
};

const CANVAS_BG = "#0b0c0e";

const HERO_CAM_DIR = new THREE.Vector3(2.75, 1.32, 3.55).normalize();
const AERO_CAM_DIR = new THREE.Vector3(1.15, 0.72, 3.85).normalize();
const REVEAL_CAM_DIR = new THREE.Vector3(-2.1, 1.55, 3.15).normalize();

const ROLE_LABELS: Record<SemanticRole, string> = {
  wheel_FL: "FL KNOBBY BAJA TIRE & BEADLOCK",
  wheel_FR: "FR KNOBBY BAJA TIRE & BEADLOCK",
  wheel_RL: "RL KNOBBY BAJA TIRE & BEADLOCK",
  wheel_RR: "RR KNOBBY BAJA TIRE & BEADLOCK",
  susp_FL: "FL DOUBLE-WISHBONE & COILOVER",
  susp_FR: "FR DOUBLE-WISHBONE & COILOVER",
  susp_RL: "RL BENT-UCA & COILOVER",
  susp_RR: "RR BENT-UCA & COILOVER",
  chassis_spaceframe: "CHROMOLY SPACEFRAME ROLLCAGE",
  chassis_body: "FIREWALL & STEERING RACK",
  battery_pack: "48V 120AH NMC BATTERY PACK",
  powertrain: "5 KW PMSM & 1:8 GEARBOX",
  aero_bodywork: "STEALTH GRAPHITE BODY PANELS",
  aero_ducts: "CARBON BATTERY COOLING DUCTS",
  generic: "ASSEMBLY COMPONENT",
};

function detectRole(name: string): SemanticRole {
  const n = name.toLowerCase();
  if (n.includes("wheel_fl")) return "wheel_FL";
  if (n.includes("wheel_fr")) return "wheel_FR";
  if (n.includes("wheel_rl")) return "wheel_RL";
  if (n.includes("wheel_rr")) return "wheel_RR";
  if (n.includes("susp_fl")) return "susp_FL";
  if (n.includes("susp_fr")) return "susp_FR";
  if (n.includes("susp_rl")) return "susp_RL";
  if (n.includes("susp_rr")) return "susp_RR";
  if (n.includes("chassis_spaceframe")) return "chassis_spaceframe";
  if (n.includes("chassis_body")) return "chassis_body";
  if (n.includes("battery_pack")) return "battery_pack";
  if (n.includes("powertrain")) return "powertrain";
  if (n.includes("aero_bodywork")) return "aero_bodywork";
  if (n.includes("aero_ducts")) return "aero_ducts";
  return "generic";
}

function semanticExplodeOffset(role: SemanticRole): THREE.Vector3 | null {
  switch (role) {
    case "aero_bodywork":
      return new THREE.Vector3(0.06, 0.72, 0);
    case "aero_ducts":
      return new THREE.Vector3(-0.18, 0.92, 0);
    case "chassis_spaceframe":
      return new THREE.Vector3(0, 0.36, 0);
    case "chassis_body":
      return new THREE.Vector3(0.06, 0.14, 0);
    case "battery_pack":
      return new THREE.Vector3(-0.24, 0.24, 0);
    case "powertrain":
      return new THREE.Vector3(-0.34, -0.02, 0);
    case "wheel_FL":
      return new THREE.Vector3(0.12, 0.02, -0.34);
    case "wheel_FR":
      return new THREE.Vector3(0.12, 0.02, 0.34);
    case "wheel_RL":
      return new THREE.Vector3(-0.12, 0.02, -0.34);
    case "wheel_RR":
      return new THREE.Vector3(-0.12, 0.02, 0.34);
    case "susp_FL":
      return new THREE.Vector3(0.08, 0.01, -0.16);
    case "susp_FR":
      return new THREE.Vector3(0.08, 0.01, 0.16);
    case "susp_RL":
      return new THREE.Vector3(-0.08, 0.01, -0.16);
    case "susp_RR":
      return new THREE.Vector3(-0.08, 0.01, 0.16);
    default:
      return null;
  }
}

function smoothstep(edge0: number, edge1: number, x: number): number {
  const t = Math.min(1, Math.max(0, (x - edge0) / (edge1 - edge0)));
  return t * t * (3 - 2 * t);
}

/**
 * Atmospheric dark automotive wind-tunnel cyclorama dome so the dark vehicle
 * sits inside a subtle studio environment instead of a pitch-black void.
 */
function createStudioBackdrop(): THREE.Mesh {
  const geo = new THREE.SphereGeometry(24, 32, 24);
  const mat = new THREE.ShaderMaterial({
    side: THREE.BackSide,
    depthWrite: false,
    uniforms: {
      uZenith: { value: new THREE.Color("#080a0f") },
      uHorizon: { value: new THREE.Color("#182236") },
      uFloor: { value: new THREE.Color("#0b0c0e") },
    },
    vertexShader: `
      varying vec3 vWorldPos;
      void main() {
        vec4 wp = modelMatrix * vec4(position, 1.0);
        vWorldPos = wp.xyz;
        gl_Position = projectionMatrix * viewMatrix * wp;
      }
    `,
    fragmentShader: `
      varying vec3 vWorldPos;
      uniform vec3 uZenith;
      uniform vec3 uHorizon;
      uniform vec3 uFloor;
      void main() {
        float h = normalize(vWorldPos).y;
        float glow = exp(-pow((h - 0.07) * 5.2, 2.0));
        vec3 base = h >= 0.0
          ? mix(uFloor, uZenith, smoothstep(0.0, 0.65, h))
          : uFloor;
        vec3 col = mix(base, uHorizon, glow * 0.85);
        gl_FragColor = vec4(col, 1.0);
      }
    `,
  });
  const mesh = new THREE.Mesh(geo, mat);
  mesh.raycast = () => {};
  return mesh;
}

/**
 * Overhead automotive studio softbox light strips for crisp reflections and depth.
 */
function createStudioSoftboxes(): THREE.Group {
  const group = new THREE.Group();
  const barGeo = new THREE.PlaneGeometry(3.8, 0.24);
  barGeo.rotateX(Math.PI / 2);

  const configs = [
    { x: 0, y: 3.4, z: -1.1, color: "#dce8ff", opacity: 0.55 },
    { x: 0, y: 3.55, z: 0, color: "#ffffff", opacity: 0.72 },
    { x: 0, y: 3.4, z: 1.1, color: "#cfe0ff", opacity: 0.55 },
  ];

  for (const cfg of configs) {
    const mat = new THREE.MeshBasicMaterial({
      color: cfg.color,
      transparent: true,
      opacity: cfg.opacity,
      depthWrite: false,
    });
    const m = new THREE.Mesh(barGeo, mat);
    m.position.set(cfg.x, cfg.y, cfg.z);
    m.raycast = () => {};
    group.add(m);
  }
  return group;
}

/**
 * Real-time 3D Wind Tunnel CFD Airflow Streamlines routed physically over the nose,
 * into the sidepod battery cooling scoops & roof scoop, through the 48V battery bay
 * (shifting from cool laminar cyan/cobalt to heated thermal orange), and out the diffuser.
 */
function createWindTunnelSystem() {
  const group = new THREE.Group();
  const uniforms = {
    uTime: { value: 0 },
    uOpacity: { value: 0 },
  };

  type StreamDef = {
    points: [number, number, number][];
    thermalBattery: boolean;
    radius: number;
    phase: number;
  };

  const defs: StreamDef[] = [
    // 1–2. CENTER HOOD -> ROLLCAGE OVERWASH -> REAR LOUVERED BATTERY DECK
    {
      points: [
        [2.35, 0.44, -0.07],
        [1.35, 0.52, -0.07],
        [0.68, 0.71, -0.07], // skims conforming hood crown (Y=0.66)
        [0.08, 1.48, -0.08], // clears chromoly rollcage crown
        [-0.44, 1.46, -0.08],
        [-0.74, 0.96, -0.08], // downwash behind main hoop over battery louvers
        [-1.25, 0.84, -0.09],
        [-1.95, 0.88, -0.10],
      ],
      thermalBattery: false,
      radius: 0.007,
      phase: 0.0,
    },
    {
      points: [
        [2.35, 0.44, 0.07],
        [1.35, 0.52, 0.07],
        [0.68, 0.71, 0.07],
        [0.08, 1.48, 0.08],
        [-0.44, 1.46, 0.08],
        [-0.74, 0.96, 0.08],
        [-1.25, 0.84, 0.09],
        [-1.95, 0.88, 0.10],
      ],
      thermalBattery: false,
      radius: 0.007,
      phase: 0.45,
    },
    // 3–6. LEFT & RIGHT CARBON SHOULDER SCOOPS -> 48V BATTERY FLANKS -> LOUVER EXHAUST
    ...([-1, 1] as const).flatMap((side, sIdx) => [
      {
        points: [
          [2.35, 0.50, side * 0.24],
          [1.35, 0.58, side * 0.30],
          [0.45, 0.68, side * 0.40],
          [-0.18, 0.74, side * 0.485], // enters side shoulder cooling scoop
          [-0.42, 0.74, side * 0.375],
          [-0.58, 0.73, side * 0.225], // enters 48V battery flank (heats up!)
          [-0.92, 0.76, side * 0.18],  // hot thermal extraction
          [-1.85, 0.78, side * 0.24],
        ] as [number, number, number][],
        thermalBattery: true,
        radius: 0.0085,
        phase: 0.18 + sIdx * 0.32,
      },
      {
        points: [
          [2.35, 0.44, side * 0.28],
          [1.32, 0.54, side * 0.35],
          [0.40, 0.66, side * 0.44],
          [-0.20, 0.72, side * 0.48],
          [-0.45, 0.72, side * 0.35],
          [-0.62, 0.71, side * 0.215],
          [-0.98, 0.74, side * 0.19],
          [-1.90, 0.75, side * 0.28],
        ] as [number, number, number][],
        thermalBattery: true,
        radius: 0.007,
        phase: 0.62 + sIdx * 0.25,
      },
    ]),
    // 7–10. COCKPIT FLANK & KNOBBY TIRE OVERWASH STREAMLINES
    ...([-1, 1] as const).flatMap((side, sIdx) => [
      {
        points: [
          [2.35, 0.46, side * 0.42],
          [1.30, 0.48, side * 0.44],
          [0.24, 0.47, side * 0.42], // sweeps flush cockpit side skin
          [-0.30, 0.48, side * 0.52],
          [-0.86, 0.56, side * 0.46],
          [-1.40, 0.60, side * 0.44],
          [-2.05, 0.62, side * 0.46],
        ] as [number, number, number][],
        thermalBattery: false,
        radius: 0.006,
        phase: 0.12 + sIdx * 0.4,
      },
      {
        points: [
          [2.35, 0.52, side * 0.64],
          [1.32, 0.58, side * 0.72],
          [0.62, 0.72, side * 0.80], // sweeps over front knobby tire
          [-0.08, 0.64, side * 0.74],
          [-0.78, 0.72, side * 0.78], // sweeps over rear tire
          [-1.42, 0.68, side * 0.76],
          [-2.05, 0.64, side * 0.80],
        ] as [number, number, number][],
        thermalBattery: false,
        radius: 0.006,
        phase: 0.33 + sIdx * 0.38,
      },
    ]),
    // 11–14. UNDERBODY FLOOR & REAR WAKE STREAMLINES
    ...([-0.18, -0.06, 0.06, 0.18] as const).map((zPos, i) => ({
      points: [
        [2.25, 0.17, zPos],
        [1.10, 0.19, zPos],
        [0.10, 0.18, zPos],
        [-0.65, 0.19, zPos],
        [-1.02, 0.27, zPos * 1.15],
        [-1.55, 0.36, zPos * 1.32],
        [-2.05, 0.40, zPos * 1.40],
      ] as [number, number, number][],
      thermalBattery: false,
      radius: 0.0055,
      phase: 0.15 * i,
    })),
  ];

  const materials: THREE.ShaderMaterial[] = [];

  for (const def of defs) {
    const curve = new THREE.CatmullRomCurve3(
      def.points.map(([x, y, z]) => new THREE.Vector3(x, y, z)),
    );
    const geo = new THREE.TubeGeometry(curve, 64, def.radius, 6, false);
    const mat = new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      uniforms: {
        uTime: uniforms.uTime,
        uOpacity: uniforms.uOpacity,
        uPhase: { value: def.phase },
        uThermal: { value: def.thermalBattery ? 1.0 : 0.0 },
      },
      vertexShader: `
        varying vec2 vUv;
        void main() {
          vUv = uv;
          gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
        }
      `,
      fragmentShader: `
        varying vec2 vUv;
        uniform float uTime;
        uniform float uOpacity;
        uniform float uPhase;
        uniform float uThermal;
        void main() {
          float s = vUv.x;
          float edgeFade = smoothstep(0.0, 0.12, s) * smoothstep(1.0, 0.84, s);

          // Traveling aerodynamic velocity streaks
          float flow1 = fract(s * 2.4 - uTime * 0.95 + uPhase);
          float pulse1 = smoothstep(0.0, 0.18, flow1) * smoothstep(0.55, 0.18, flow1);
          float flow2 = fract(s * 2.4 - uTime * 0.95 + uPhase + 0.5);
          float pulse2 = smoothstep(0.0, 0.14, flow2) * smoothstep(0.45, 0.14, flow2);
          float pulse = max(pulse1, pulse2 * 0.7);

          vec3 coolCyan = vec3(0.22, 0.74, 0.98);
          vec3 cobalt = vec3(0.16, 0.40, 1.0);
          vec3 hotOrange = vec3(0.98, 0.45, 0.09);

          vec3 col = mix(coolCyan, cobalt, smoothstep(0.15, 0.52, s));
          if (uThermal > 0.5) {
            // Heat pickup as airflow passes through the 48V battery bay
            col = mix(col, hotOrange, smoothstep(0.54, 0.80, s));
          }

          float alpha = edgeFade * (0.14 + pulse * 0.78) * uOpacity;
          if (alpha < 0.005) discard;
          gl_FragColor = vec4(col * (0.85 + pulse * 0.65), alpha);
        }
      `,
    });
    materials.push(mat);
    const mesh = new THREE.Mesh(geo, mat);
    mesh.raycast = () => {};
    group.add(mesh);
  }

  return {
    group,
    uniforms,
    dispose: () => {
      for (const m of materials) m.dispose();
      disposeObject(group);
    },
  };
}

function createImpactRing(): {
  mesh: THREE.Mesh;
  material: THREE.MeshBasicMaterial;
} {
  const geo = new THREE.RingGeometry(0.95, 1.0, 64);
  geo.rotateX(-Math.PI / 2);
  const mat = new THREE.MeshBasicMaterial({
    color: "#38bdf8",
    transparent: true,
    opacity: 0,
    depthWrite: false,
    side: THREE.DoubleSide,
  });
  const mesh = new THREE.Mesh(geo, mat);
  mesh.position.y = 0.006;
  mesh.raycast = () => {};
  return { mesh, material: mat };
}

function createSkidTrail(maxPoints: number, colorHex: string) {
  const positions = new Float32Array(maxPoints * 3);
  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.BufferAttribute(positions, 3));
  geo.setDrawRange(0, 0);
  const mat = new THREE.LineBasicMaterial({
    color: colorHex,
    transparent: true,
    opacity: 0,
    depthWrite: false,
  });
  const line = new THREE.Line(geo, mat);
  line.frustumCulled = false;
  line.raycast = () => {};
  return { line, geo, mat, positions, count: 0, maxPoints };
}

function createDustSystem(count: number) {
  const positions = new Float32Array(count * 3);
  const velocities = new Float32Array(count * 3);
  const ages = new Float32Array(count);
  const lifetimes = new Float32Array(count);
  ages.fill(99);
  lifetimes.fill(1);

  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.BufferAttribute(positions, 3));

  const spriteCanvas = document.createElement("canvas");
  spriteCanvas.width = 64;
  spriteCanvas.height = 64;
  const ctx = spriteCanvas.getContext("2d");
  if (ctx) {
    const g = ctx.createRadialGradient(32, 32, 2, 32, 32, 30);
    g.addColorStop(0, "rgba(205, 218, 238, 0.45)");
    g.addColorStop(0.5, "rgba(120, 136, 164, 0.18)");
    g.addColorStop(1, "rgba(11, 12, 14, 0)");
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 64, 64);
  }
  const spriteTex = new THREE.CanvasTexture(spriteCanvas);

  const mat = new THREE.PointsMaterial({
    map: spriteTex,
    size: 0.34,
    transparent: true,
    opacity: 0.55,
    depthWrite: false,
    blending: THREE.NormalBlending,
  });

  const points = new THREE.Points(geo, mat);
  points.frustumCulled = false;
  points.raycast = () => {};

  let cursor = 0;

  const spawn = (wx: number, wy: number, wz: number, vx: number, vz: number) => {
    const i = cursor;
    cursor = (cursor + 1) % count;
    positions[i * 3] = wx + (Math.random() - 0.5) * 0.08;
    positions[i * 3 + 1] = wy + 0.04;
    positions[i * 3 + 2] = wz + (Math.random() - 0.5) * 0.08;
    velocities[i * 3] = vx + (Math.random() - 0.5) * 0.4;
    velocities[i * 3 + 1] = 0.24 + Math.random() * 0.3;
    velocities[i * 3 + 2] = vz + (Math.random() - 0.5) * 0.4;
    ages[i] = 0;
    lifetimes[i] = 0.55 + Math.random() * 0.45;
  };

  const update = (dt: number) => {
    let alive = 0;
    for (let i = 0; i < count; i += 1) {
      if (ages[i] < lifetimes[i]) {
        ages[i] += dt;
        positions[i * 3] += velocities[i * 3] * dt;
        positions[i * 3 + 1] += velocities[i * 3 + 1] * dt;
        positions[i * 3 + 2] += velocities[i * 3 + 2] * dt;
        velocities[i * 3] *= 1 - dt * 2.2;
        velocities[i * 3 + 2] *= 1 - dt * 2.2;
        alive += 1;
      } else {
        positions[i * 3 + 1] = -20;
      }
    }
    mat.opacity = alive > 0 ? 0.52 : 0;
    geo.attributes.position.needsUpdate = true;
  };

  const dispose = () => {
    geo.dispose();
    mat.dispose();
    spriteTex.dispose();
  };

  return { points, spawn, update, dispose };
}

function disposeObject(root: THREE.Object3D) {
  const geometries = new Set<THREE.BufferGeometry>();
  const materials = new Set<THREE.Material>();
  const textures = new Set<THREE.Texture>();

  root.traverse((object) => {
    if (
      !(object instanceof THREE.Mesh) &&
      !(object instanceof THREE.Line) &&
      !(object instanceof THREE.Points)
    ) {
      return;
    }
    if (object.geometry) {
      geometries.add(object.geometry);
    }
    const mats = Array.isArray(object.material)
      ? object.material
      : [object.material];
    for (const material of mats) {
      if (!material) continue;
      materials.add(material);
      for (const value of Object.values(material)) {
        if (value instanceof THREE.Texture) textures.add(value);
      }
    }
  });

  for (const texture of textures) texture.dispose();
  for (const material of materials) material.dispose();
  for (const geometry of geometries) geometry.dispose();
}

function TechnicalPoster() {
  return (
    <svg
      aria-hidden="true"
      className="absolute inset-0 h-full w-full text-ink-muted"
      viewBox="0 0 800 520"
      preserveAspectRatio="xMidYMid meet"
      fill="none"
    >
      <defs>
        <pattern
          id="poster-grid"
          width="40"
          height="40"
          patternUnits="userSpaceOnUse"
        >
          <path d="M40 0H0V40" stroke="currentColor" strokeOpacity=".12" />
        </pattern>
      </defs>
      <rect width="800" height="520" fill="url(#poster-grid)" />
      <ellipse
        cx="400"
        cy="260"
        rx="182"
        ry="116"
        stroke="currentColor"
        strokeOpacity=".35"
      />
      <ellipse
        cx="400"
        cy="260"
        rx="151"
        ry="94"
        stroke="currentColor"
        strokeOpacity=".6"
      />
      <ellipse
        cx="400"
        cy="260"
        rx="122"
        ry="72"
        stroke="currentColor"
        strokeOpacity=".35"
      />
    </svg>
  );
}

export function Viewport3D({
  bench,
  atvcGlbPath,
  trackRef,
  stickyRef,
  unframed = false,
}: Viewport3DProps) {
  const descriptionId = useId();
  const canvasHostRef = useRef<HTMLDivElement>(null);
  const scrollTargetRef = useRef(0);
  const statusPillRef = useRef<HTMLDivElement>(null);
  const statusLabelRef = useRef<HTMLSpanElement>(null);
  const statusMetricRef = useRef<HTMLSpanElement>(null);
  const partBadgeRef = useRef<HTMLDivElement>(null);
  const partNameRef = useRef<HTMLSpanElement>(null);

  const windTunnelManualRef = useRef(false);
  const replayCounterRef = useRef(0);

  const [windTunnelOn, setWindTunnelOn] = useState(false);
  const [glbUnavailable, setGlbUnavailable] = useState(false);
  const [webglError, setWebglError] = useState(false);
  const [firstFrameReady, setFirstFrameReady] = useState(false);
  const [deviceMode, setDeviceMode] = useState<"pending" | "mobile" | "desktop">(
    "pending",
  );
  const [saveDataMode, setSaveDataMode] = useState(false);
  const [userActivated3D, setUserActivated3D] = useState(false);
  const [posterFailed, setPosterFailed] = useState(false);

  const currentGlbPath = assetPath(atvcGlbPath ?? bench.glbPath);
  const isAtvcModel = Boolean(atvcGlbPath);

  useEffect(() => {
    windTunnelManualRef.current = windTunnelOn;
  }, [windTunnelOn]);

  useEffect(() => {
    const media = window.matchMedia("(pointer: coarse)");
    const navConn = (
      navigator as Navigator & { connection?: { saveData?: boolean } }
    ).connection;
    const updateDevice = () => {
      setDeviceMode(
        window.innerWidth < 768 || media.matches ? "mobile" : "desktop",
      );
      setSaveDataMode(Boolean(navConn?.saveData));
    };
    updateDevice();
    window.addEventListener("resize", updateDevice);
    media.addEventListener("change", updateDevice);
    return () => {
      window.removeEventListener("resize", updateDevice);
      media.removeEventListener("change", updateDevice);
    };
  }, []);

  const isMobile = deviceMode === "mobile";
  const posterFirst = isMobile || (deviceMode === "desktop" && saveDataMode);
  const shouldMountWebGL =
    !glbUnavailable &&
    !webglError &&
    ((deviceMode === "desktop" && !saveDataMode) ||
      (posterFirst && userActivated3D));

  function handleReplay() {
    replayCounterRef.current += 1;
  }

  useEffect(() => {
    if (!shouldMountWebGL || !canvasHostRef.current) return;

    const host = canvasHostRef.current;
    let active = true;
    let isVisible = true;
    let frameId = 0;

    const parts: ExplodableNode[] = [];
    const solidMeshes: THREE.Mesh[] = [];
    const meshLabelMap = new WeakMap<THREE.Object3D, string>();
    const assemblyCenter = new THREE.Vector3();
    let fitCameraDist = 3.2;
    let userDraggingCamera = false;
    let userHasManuallyOrbited = false;

    const reducedMotionQuery = window.matchMedia(
      "(prefers-reduced-motion: reduce)",
    );

    const syncScrollTarget = () => {
      const track = trackRef?.current;
      const sticky = stickyRef?.current;
      if (!track || !sticky) {
        scrollTargetRef.current = 0;
        return;
      }
      const stickyTop = parseFloat(getComputedStyle(sticky).top) || 0;
      const range = track.offsetHeight - sticky.offsetHeight;
      const target =
        range > 1
          ? Math.min(
              1,
              Math.max(
                0,
                (stickyTop - track.getBoundingClientRect().top) / range,
              ),
            )
          : 0;
      if (Math.abs(target - scrollTargetRef.current) > 0.002) {
        userHasManuallyOrbited = false; // re-engage silky scroll camera on active scroll
      }
      scrollTargetRef.current = target;
    };
    syncScrollTarget();
    let smoothScroll = scrollTargetRef.current;

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(CANVAS_BG);

    const width = Math.max(host.clientWidth, 1);
    const height = Math.max(host.clientHeight, 1);
    const camera = new THREE.PerspectiveCamera(34, width / height, 0.02, 60);
    camera.position.set(2.8, 1.35, 3.6);

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({ antialias: true, alpha: false });
    } catch {
      disposeObject(scene);
      window.setTimeout(() => setWebglError(true), 0);
      return;
    }
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.setClearColor(CANVAS_BG, 1);
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.32;
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.setSize(width, height);
    host.appendChild(renderer.domElement);

    // Rich Studio IBL Environment Map
    const pmremGenerator = new THREE.PMREMGenerator(renderer);
    const roomEnv = new RoomEnvironment();
    const envRT = pmremGenerator.fromScene(roomEnv, 0.035);
    scene.environment = envRT.texture;
    roomEnv.dispose();
    pmremGenerator.dispose();

    const pbrBundle = createAutomotivePbrBundle(
      renderer.capabilities.getMaxAnisotropy(),
    );

    // Atmospheric Studio Cyclorama Backdrop + Overhead Softboxes
    const backdrop = createStudioBackdrop();
    const softboxes = createStudioSoftboxes();
    scene.add(backdrop);
    scene.add(softboxes);

    // Dramatic 3-Point Automotive Wind-Tunnel Lighting Rig
    scene.add(new THREE.HemisphereLight("#e6eefc", "#182030", 1.05));

    const keyLight = new THREE.DirectionalLight("#fffbf5", 3.1);
    keyLight.position.set(4.2, 7.6, 4.4);
    keyLight.castShadow = true;
    keyLight.shadow.mapSize.set(1024, 1024);
    keyLight.shadow.camera.near = 1;
    keyLight.shadow.camera.far = 20;
    const d = 3.2;
    keyLight.shadow.camera.left = -d;
    keyLight.shadow.camera.right = d;
    keyLight.shadow.camera.top = d;
    keyLight.shadow.camera.bottom = -d;
    keyLight.shadow.bias = -0.0005;
    scene.add(keyLight);

    const cobaltRim = new THREE.DirectionalLight("#7cb3ff", 2.3);
    cobaltRim.position.set(-5.8, 3.8, -5.2);
    scene.add(cobaltRim);

    const sideFill = new THREE.DirectionalLight("#a8bddb", 1.15);
    sideFill.position.set(-4.2, 2.2, 5.4);
    scene.add(sideFill);

    const thermalBounce = new THREE.PointLight("#f97316", 1.4, 5.5);
    thermalBounce.position.set(-1.6, 0.65, -0.8);
    scene.add(thermalBounce);

    // Reflective Wind-Tunnel Studio Floor (receives soft shadows + turntable markings)
    const floorTex = pbrBundle.createWindTunnelFloorTexture();
    const studioFloorGeo = new THREE.PlaneGeometry(11, 11);
    studioFloorGeo.rotateX(-Math.PI / 2);
    const studioFloorMat = new THREE.MeshStandardMaterial({
      map: floorTex,
      roughness: 0.36,
      metalness: 0.44,
      envMapIntensity: 0.9,
    });
    const studioFloor = new THREE.Mesh(studioFloorGeo, studioFloorMat);
    studioFloor.position.y = -0.002;
    studioFloor.receiveShadow = true;
    studioFloor.raycast = () => {};
    scene.add(studioFloor);

    const impactRingA = createImpactRing();
    const impactRingB = createImpactRing();
    const skidRL = createSkidTrail(240, "#38bdf8");
    const skidRR = createSkidTrail(240, "#475569");
    const dustSystem = createDustSystem(140);
    const windTunnel = createWindTunnelSystem();

    if (isAtvcModel) {
      scene.add(impactRingA.mesh);
      scene.add(impactRingB.mesh);
      scene.add(skidRL.line);
      scene.add(skidRR.line);
      scene.add(dustSystem.points);
    }

    const assemblyGroup = new THREE.Group();
    scene.add(assemblyGroup);
    if (isAtvcModel) {
      assemblyGroup.add(windTunnel.group);
    }

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableZoom = false;
    controls.enableDamping = true;
    controls.dampingFactor = 0.06;
    controls.maxPolarAngle = Math.PI * 0.485;
    controls.target.set(0, 0.55, 0);
    if (isMobile) {
      controls.touches = {
        ONE: null,
        TWO: THREE.TOUCH.DOLLY_ROTATE,
      };
    }
    const handleControlsStart = () => {
      userDraggingCamera = true;
      userHasManuallyOrbited = true;
    };
    const handleControlsEnd = () => {
      userDraggingCamera = false;
    };
    controls.addEventListener("start", handleControlsStart);
    controls.addEventListener("end", handleControlsEnd);
    controls.update();

    const frameCameraToSphere = (sphere: THREE.Sphere) => {
      const vFov = THREE.MathUtils.degToRad(camera.fov);
      const hFov = 2 * Math.atan(Math.tan(vFov / 2) * camera.aspect);
      const limitingHalfFov = Math.min(vFov / 2, hFov / 2);
      const radius = Math.max(sphere.radius, 0.25);
      fitCameraDist = (radius * 1.54) / Math.tan(limitingHalfFov);
      assemblyCenter.copy(sphere.center);
      assemblyCenter.y = Math.max(0.52, sphere.center.y * 0.92);
      camera.position
        .copy(assemblyCenter)
        .addScaledVector(HERO_CAM_DIR, fitCameraDist);
      controls.target.copy(assemblyCenter);
      controls.update();
    };

    const upgradeAllMaterials = (meshes: THREE.Mesh[]) => {
      const upgraded = new Map<THREE.Material, THREE.Material>();
      const convert = (source: THREE.Material) => {
        let mat = upgraded.get(source);
        if (!mat) {
          mat = isAtvcModel ? pbrBundle.upgradeMaterial(source) : source.clone();
          upgraded.set(source, mat);
        }
        return mat;
      };

      for (const mesh of meshes) {
        mesh.castShadow = isAtvcModel;
        mesh.receiveShadow = isAtvcModel;
        if (Array.isArray(mesh.material)) {
          mesh.material = mesh.material.map(convert);
        } else {
          mesh.material = convert(mesh.material);
        }
        solidMeshes.push(mesh);
      }

      for (const original of upgraded.keys()) {
        original.dispose();
      }
    };

    let modelLoaded = false;
    let firstFrameNotified = false;

    // "Smooth Operator" Rolling Drop -> Plush Landing -> 360° Donut -> Settle
    let seenReplayCounter = replayCounterRef.current;
    let seqActive = false;
    let seqElapsed = 0;
    let impactTriggered = false;
    let impactRingProgress = 1;
    let skidFade = 0;
    let frontWheelSpin = 0;
    let rearWheelSpin = 0;
    let windOpacity = 0;

    const resetSkidTrails = () => {
      skidRL.count = 0;
      skidRR.count = 0;
      skidRL.geo.setDrawRange(0, 0);
      skidRR.geo.setDrawRange(0, 0);
      skidRL.mat.opacity = 0;
      skidRR.mat.opacity = 0;
      skidFade = 0;
    };

    const startRollingDropDonut = () => {
      seqActive = true;
      seqElapsed = 0;
      impactTriggered = false;
      impactRingProgress = 1;
      resetSkidTrails();
    };

    const registerModelNodes = (model: THREE.Object3D) => {
      model.updateMatrixWorld(true);
      const bounds = new THREE.Box3().setFromObject(model);
      const sphere = bounds.getBoundingSphere(new THREE.Sphere());
      const center = sphere.center.clone();
      const radius = Math.max(sphere.radius, 0.25);

      const allMeshes: THREE.Mesh[] = [];
      const topNodes: THREE.Object3D[] = isAtvcModel
        ? [...model.children]
        : [];
      if (!isAtvcModel) {
        model.traverse((obj) => {
          if (obj instanceof THREE.Mesh) topNodes.push(obj);
        });
      }

      const partBounds = new THREE.Box3();
      const partCenter = new THREE.Vector3();

      topNodes.forEach((nodeObj) => {
        const role = detectRole(nodeObj.name || "");
        const label = ROLE_LABELS[role];
        assemblyGroup.attach(nodeObj);

        const assembledPos = nodeObj.position.clone();
        const baseScale = nodeObj.scale.clone();

        const semanticOffset = semanticExplodeOffset(role);
        let explodedPos: THREE.Vector3;
        if (semanticOffset) {
          explodedPos = assembledPos.clone().add(semanticOffset);
        } else {
          partCenter.copy(
            partBounds.setFromObject(nodeObj).getCenter(partCenter),
          );
          const radial = partCenter.clone().sub(center);
          const direction =
            radial.lengthSq() > 1e-6
              ? radial.normalize().multiplyScalar(radius * 0.28)
              : new THREE.Vector3(0, radius * 0.22, 0);
          explodedPos = assembledPos.clone().add(direction);
        }

        nodeObj.traverse((sub) => {
          if (sub instanceof THREE.Mesh) {
            meshLabelMap.set(sub, label);
            allMeshes.push(sub);
          }
        });

        parts.push({
          object: nodeObj,
          assembledPos,
          explodedPos,
          baseScale,
          role,
          label,
        });
      });

      frameCameraToSphere(sphere);
      upgradeAllMaterials(allMeshes);
      modelLoaded = true;

      // Launch smooth Rolling Drop -> 360° Donut on desktop load!
      if (isAtvcModel && !reducedMotionQuery.matches) {
        startRollingDropDonut();
      }
    };

    const dracoLoader = new DRACOLoader();
    dracoLoader.setDecoderPath(assetPath("/draco/"));
    const gltfLoader = new GLTFLoader();
    gltfLoader.setDRACOLoader(dracoLoader);
    gltfLoader.load(
      currentGlbPath,
      (gltf) => {
        dracoLoader.dispose();
        if (!active) {
          disposeObject(gltf.scene);
          return;
        }
        assemblyGroup.add(gltf.scene);
        registerModelNodes(gltf.scene);
      },
      undefined,
      () => {
        dracoLoader.dispose();
        if (!active) return;
        setGlbUnavailable(true);
      },
    );

    let pointerInside = false;
    const pointerNdc = new THREE.Vector2();
    const raycaster = new THREE.Raycaster();
    const rearLeftWorld = new THREE.Vector3();
    const rearRightWorld = new THREE.Vector3();
    const desiredCamDir = new THREE.Vector3();
    const desiredCamPos = new THREE.Vector3();

    const handlePointerMove = (event: PointerEvent) => {
      const rect = renderer.domElement.getBoundingClientRect();
      if (rect.width <= 0 || rect.height <= 0) return;
      pointerNdc.set(
        ((event.clientX - rect.left) / rect.width) * 2 - 1,
        -((event.clientY - rect.top) / rect.height) * 2 + 1,
      );
      pointerInside = true;
    };

    const handlePointerLeave = () => {
      pointerInside = false;
      if (partBadgeRef.current) {
        partBadgeRef.current.style.opacity = "0";
      }
    };

    renderer.domElement.addEventListener("pointermove", handlePointerMove);
    renderer.domElement.addEventListener("pointerleave", handlePointerLeave);
    renderer.domElement.addEventListener("pointercancel", handlePointerLeave);

    const handleResize = () => {
      syncScrollTarget();
      if (!host.clientWidth || !host.clientHeight) return;
      camera.aspect = host.clientWidth / host.clientHeight;
      camera.updateProjectionMatrix();
      renderer.setSize(host.clientWidth, host.clientHeight);
      renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    };

    window.addEventListener("scroll", syncScrollTarget, { passive: true });
    window.addEventListener("resize", handleResize);

    const resizeObserver = new ResizeObserver(handleResize);
    resizeObserver.observe(host);

    let prev = performance.now();
    const animate = (now: number) => {
      if (!active || !isVisible) {
        frameId = 0;
        return;
      }
      frameId = window.requestAnimationFrame(animate);

      const dt = Math.min(Math.max((now - prev) / 1000, 0), 0.05);
      prev = now;
      const reduced = reducedMotionQuery.matches;

      if (replayCounterRef.current !== seenReplayCounter) {
        seenReplayCounter = replayCounterRef.current;
        if (!reduced && isAtvcModel) {
          userHasManuallyOrbited = false;
          startRollingDropDonut();
        }
      }

      // Silky-smooth low-pass scroll interpolation ("Smooth Operator")
      const scrollTarget = scrollTargetRef.current;
      if (reduced) {
        smoothScroll = scrollTarget;
      } else {
        const sk = 1 - Math.exp(-dt * 5.4);
        smoothScroll += (scrollTarget - smoothScroll) * sk;
        if (Math.abs(scrollTarget - smoothScroll) < 0.0004) {
          smoothScroll = scrollTarget;
        }
      }

      // Scroll Stage 1 (0.08 -> 0.50): Wind Tunnel CFD Aero Flow activates
      // Scroll Stage 2 (0.46 -> 1.00): Smooth Aero Bodywork & Chassis Explode Reveal
      const scrollAeroBlend = smoothstep(0.06, 0.34, smoothScroll);
      const explodeFactor = smoothstep(0.46, 0.98, smoothScroll);

      const kineticBlend =
        isAtvcModel && !reduced ? Math.max(0, 1 - smoothScroll * 4.5) : 0;

      let vehicleX = 0;
      let vehicleY = 0;
      let vehicleZ = 0;
      let vehicleYaw = 0;
      let chassisJounce = 0;
      let chassisPitch = 0;
      let chassisRoll = 0;
      let frontSteerAngle = 0;
      let tireSquash = 1;
      let isDrifting = false;
      let statusLabel = "";
      let statusMetric = "";

      if (kineticBlend > 0.001 && seqActive) {
        seqElapsed += dt;
        const tDrop = 0.52;
        const tLand = 1.04;
        const tDonutEnd = 3.44;
        const tSettleEnd = 4.30;

        if (seqElapsed < tDrop) {
          // PHASE 1: FORWARD-ROLLING JUMP DROP (+X forward, +Z rotation = nose up)
          statusLabel = "ROLLING DROP";
          statusMetric = "AIRBORNE";
          const p = seqElapsed / tDrop;
          const easeOut = 1 - (1 - p) * (1 - p);
          vehicleX = -0.78 * (1 - easeOut);
          vehicleY = 0.62 * (1 - p * p);
          chassisPitch = 0.11 * (1 - p * 0.55);
          chassisJounce = 0.065; // full rebound droop
          frontWheelSpin += dt * 10.0;
          rearWheelSpin += dt * 10.5;
        } else if (seqElapsed < tLand) {
          // PHASE 2: DAMPED TOUCHDOWN + LEFT TURN-IN INITIATION
          statusLabel = "TOUCHDOWN";
          if (!impactTriggered) {
            impactTriggered = true;
            impactRingProgress = 0;
          }
          const tPost = seqElapsed - tDrop;
          const landFrac = tPost / (tLand - tDrop);
          const env = Math.exp(-4.4 * tPost);
          const jounce = -0.11 * env * Math.sin(11.5 * tPost + 0.12);
          chassisJounce = jounce;
          // Slight nose-dive (-Z rotation) on landing impact, then level
          chassisPitch = -0.065 * Math.exp(-4.8 * tPost) * Math.sin(9.5 * tPost + 0.15);
          tireSquash = 1 - Math.max(0, -jounce) * 0.38;
          // Driver begins turning front wheels LEFT (+Y) to initiate the left-hand donut
          frontSteerAngle = 0.42 * smoothstep(0.55, 1.0, landFrac);
          frontWheelSpin += dt * 8.5;
          rearWheelSpin += dt * 9.5;
          statusMetric = `${Math.round(-jounce * 1000)} mm`;
        } else if (seqElapsed < tDonutEnd) {
          // PHASE 3: PHYSICALLY CONSISTENT LEFT-HAND POWER-SLIDE DONUT
          // Vehicle forward is +X, right is +Z; CCW yaw (+phi) turns +X toward -Z (left).
          // CG orbits inside-left ICR (0, -R) with R = 0.54 m so nose hugs inner circle
          // and rear axle (-X) swings wide at ~1.06 m radius.
          statusLabel = "DONUT DRIFT";
          isDrifting = true;
          const u = (seqElapsed - tLand) / (tDonutEnd - tLand);
          const easeU = 0.5 - 0.5 * Math.cos(Math.PI * u);
          const slipEnv = Math.sin(Math.PI * u);
          const phi = easeU * Math.PI * 2;
          const R = 0.54;

          vehicleX = R * Math.sin(phi);
          vehicleZ = -R * (1 - Math.cos(phi));
          // Nose-in power-oversteer slip angle (~26 deg): heading leads orbit tangent
          const betaSlip = 0.46 * slipEnv;
          vehicleYaw = phi + betaSlip;

          // Realistic turn-in (+left) -> counter-steer (-right) -> straighten
          const turnIn = 0.42 * (1 - smoothstep(0.0, 0.18, u));
          const counterSteer =
            -0.34 * smoothstep(0.12, 0.28, u) * (1 - smoothstep(0.76, 0.96, u));
          frontSteerAngle = turnIn + counterSteer;

          // Centrifugal outward roll toward +Z (+X rotation) & rear throttle squat (+Z rotation)
          chassisRoll = 0.095 * slipEnv;
          chassisPitch = 0.042 * slipEnv;
          chassisJounce = -0.024 * slipEnv;

          // Rear driven wheels break traction (~2.4x front rolling speed)
          frontWheelSpin += dt * (4.5 + 4.8 * slipEnv);
          rearWheelSpin += dt * (4.5 + 16.5 * slipEnv);
          statusMetric = `${Math.round(phi * (180 / Math.PI))}°`;
        } else if (seqElapsed < tSettleEnd) {
          // PHASE 4: DAMPED RETURN TO HERO POSE AT (0, 0)
          statusLabel = "SETTLING";
          const s = (seqElapsed - tDonutEnd) / (tSettleEnd - tDonutEnd);
          const env = Math.exp(-5.4 * s);
          vehicleYaw = Math.PI * 2 + 0.035 * env * Math.sin(10 * s);
          chassisRoll = -0.035 * env * Math.sin(9 * s);
          chassisJounce = -0.018 * env * Math.sin(10 * s);
          frontSteerAngle = -0.08 * env * Math.cos(7 * s);
          frontWheelSpin += dt * 2.4 * env;
          rearWheelSpin += dt * 2.4 * env;
          statusMetric = "READY";
        } else {
          seqActive = false;
        }
      } else if (smoothScroll > 0.08) {
        if (smoothScroll < 0.48) {
          statusLabel = "WIND TUNNEL CFD";
          statusMetric = "BATT DUCT FLOW";
        } else {
          statusLabel = "AERO & CHASSIS";
          statusMetric = `${Math.round(explodeFactor * 100)}%`;
        }
      } else if (windTunnelManualRef.current) {
        statusLabel = "WIND TUNNEL CFD";
        statusMetric = "24 m/s";
      }

      // Wind tunnel streamlines fade & animation (active when toggled OR when scrolling!)
      const targetWindOpacity =
        isAtvcModel && !reduced
          ? Math.max(
              windTunnelManualRef.current ? 1.0 : 0.0,
              scrollAeroBlend * (1 - smoothstep(0.86, 1.0, smoothScroll) * 0.45),
            )
          : 0;
      const wk = 1 - Math.exp(-dt * 4.5);
      windOpacity += (targetWindOpacity - windOpacity) * wk;
      windTunnel.uniforms.uOpacity.value = windOpacity;
      if (windOpacity > 0.01) {
        windTunnel.uniforms.uTime.value += dt * (0.95 + smoothScroll * 0.45);
      }

      // Impact rings, skid trails, and dust wisps
      if (isAtvcModel) {
        if (impactRingProgress < 1) {
          impactRingProgress = Math.min(1, impactRingProgress + dt * 1.35);
          const s1 = 0.65 + impactRingProgress * 2.0;
          impactRingA.mesh.scale.set(s1, 1, s1);
          impactRingA.material.opacity = (1 - impactRingProgress) * 0.55;

          const p2 = Math.max(0, impactRingProgress - 0.15) / 0.85;
          const s2 = 0.55 + p2 * 1.65;
          impactRingB.mesh.scale.set(s2, 1, s2);
          impactRingB.material.opacity = p2 > 0 ? (1 - p2) * 0.32 : 0;
        } else {
          impactRingA.material.opacity = 0;
          impactRingB.material.opacity = 0;
        }

        if (isDrifting) {
          skidFade = Math.min(1, skidFade + dt * 3.5);
        } else if (skidFade > 0) {
          skidFade = Math.max(0, skidFade - dt * 0.25);
        }
        skidRL.mat.opacity = skidFade * 0.55;
        skidRR.mat.opacity = skidFade * 0.42;

        dustSystem.update(dt);
      }

      // Update quiet status badge
      if (statusPillRef.current) {
        statusPillRef.current.style.opacity = statusLabel ? "1" : "0";
        if (statusLabel) {
          if (statusLabelRef.current) statusLabelRef.current.textContent = statusLabel;
          if (statusMetricRef.current) statusMetricRef.current.textContent = statusMetric;
        }
      }

      // Apply per-part smooth explode + suspension/wheel physics
      for (const part of parts) {
        part.object.position.lerpVectors(
          part.assembledPos,
          part.explodedPos,
          explodeFactor,
        );
        part.object.rotation.order = "YXZ";
        part.object.rotation.set(0, 0, 0);
        part.object.scale.copy(part.baseScale);

        if (kineticBlend > 0.001) {
          const r = part.role;
          if (
            r === "wheel_FL" ||
            r === "wheel_FR" ||
            r === "wheel_RL" ||
            r === "wheel_RR"
          ) {
            const isFrontWheel = r === "wheel_FL" || r === "wheel_FR";
            const spinAngle = isFrontWheel ? frontWheelSpin : rearWheelSpin;
            part.object.position.y += Math.max(0, vehicleY) * kineticBlend;
            part.object.rotation.y = isFrontWheel
              ? frontSteerAngle * kineticBlend
              : 0;
            part.object.rotation.z = -spinAngle * kineticBlend;
            part.object.scale.y =
              part.baseScale.y * (1 - (1 - tireSquash) * kineticBlend);
          } else if (
            r === "susp_FL" ||
            r === "susp_FR" ||
            r === "susp_RL" ||
            r === "susp_RR"
          ) {
            part.object.position.y +=
              (vehicleY + chassisJounce * 0.55) * kineticBlend;
            const signZ = r.endsWith("L") ? -1 : 1;
            part.object.rotation.x = chassisJounce * 0.45 * signZ * kineticBlend;
          } else {
            part.object.position.y += (vehicleY + chassisJounce) * kineticBlend;
            part.object.rotation.z = chassisPitch * kineticBlend;
            part.object.rotation.x = chassisRoll * kineticBlend;
          }
        }
      }

      assemblyGroup.position.set(
        vehicleX * kineticBlend,
        0,
        vehicleZ * kineticBlend,
      );
      assemblyGroup.rotation.y =
        smoothScroll * 0.42 + vehicleYaw * kineticBlend;
      assemblyGroup.updateMatrixWorld(true);

      // Rear-tire skid trails & soft smoke during Donut Drift
      if (isAtvcModel && isDrifting && kineticBlend > 0.5) {
        rearLeftWorld
          .set(-0.70, 0.008, -0.627)
          .applyMatrix4(assemblyGroup.matrixWorld);
        rearRightWorld
          .set(-0.70, 0.008, 0.627)
          .applyMatrix4(assemblyGroup.matrixWorld);

        const pushPoint = (
          trail: ReturnType<typeof createSkidTrail>,
          pt: THREE.Vector3,
        ) => {
          if (trail.count < trail.maxPoints) {
            const idx = trail.count * 3;
            trail.positions[idx] = pt.x;
            trail.positions[idx + 1] = 0.006;
            trail.positions[idx + 2] = pt.z;
            trail.count += 1;
            trail.geo.setDrawRange(0, trail.count);
            trail.geo.attributes.position.needsUpdate = true;
          }
        };
        pushPoint(skidRL, rearLeftWorld);
        pushPoint(skidRR, rearRightWorld);

        dustSystem.spawn(
          rearLeftWorld.x,
          0.02,
          rearLeftWorld.z,
          -Math.cos(assemblyGroup.rotation.y) * 0.45,
          Math.sin(assemblyGroup.rotation.y) * 0.45,
        );
        dustSystem.spawn(
          rearRightWorld.x,
          0.02,
          rearRightWorld.z,
          -Math.cos(assemblyGroup.rotation.y) * 0.45,
          Math.sin(assemblyGroup.rotation.y) * 0.45,
        );
      }

      // Smooth scroll-linked camera choreography (yields cleanly if user drags!)
      if (modelLoaded && !userDraggingCamera && !userHasManuallyOrbited && !reduced) {
        const s1 = smoothstep(0.0, 0.5, smoothScroll);
        const s2 = smoothstep(0.5, 1.0, smoothScroll);
        desiredCamDir.copy(HERO_CAM_DIR).lerp(AERO_CAM_DIR, s1).lerp(REVEAL_CAM_DIR, s2).normalize();
        const distMult = 1.0 - s1 * 0.08 + s2 * 0.14;
        desiredCamPos
          .copy(assemblyCenter)
          .addScaledVector(desiredCamDir, fitCameraDist * distMult);

        const ck = 1 - Math.exp(-dt * 4.2);
        camera.position.lerp(desiredCamPos, ck);
        controls.target.lerp(assemblyCenter, ck);
      }

      // Quiet hover part-name inspection
      if (partBadgeRef.current) {
        let hitLabel: string | null = null;
        if (pointerInside && solidMeshes.length > 0 && !seqActive) {
          raycaster.setFromCamera(pointerNdc, camera);
          const hits = raycaster.intersectObjects(solidMeshes, false);
          if (hits.length > 0) {
            hitLabel = meshLabelMap.get(hits[0].object) ?? null;
          }
        }
        partBadgeRef.current.style.opacity = hitLabel ? "1" : "0";
        if (hitLabel && partNameRef.current) {
          partNameRef.current.textContent = hitLabel;
        }
      }

      controls.update();

      if (modelLoaded) {
        renderer.render(scene, camera);
        if (!firstFrameNotified) {
          firstFrameNotified = true;
          setFirstFrameReady(true);
        }
      }
    };

    const startLoop = () => {
      if (!active || !isVisible || frameId !== 0) return;
      prev = performance.now();
      frameId = window.requestAnimationFrame(animate);
    };

    const stopLoop = () => {
      if (frameId !== 0) {
        window.cancelAnimationFrame(frameId);
        frameId = 0;
      }
    };

    const intersectionObserver = new IntersectionObserver(
      (entries) => {
        const entry = entries[0];
        if (!entry) return;
        isVisible = entry.isIntersecting;
        if (isVisible) {
          startLoop();
        } else {
          stopLoop();
        }
      },
      { threshold: 0 },
    );
    intersectionObserver.observe(host);
    startLoop();

    return () => {
      active = false;
      stopLoop();
      window.removeEventListener("scroll", syncScrollTarget);
      window.removeEventListener("resize", handleResize);
      controls.removeEventListener("start", handleControlsStart);
      controls.removeEventListener("end", handleControlsEnd);
      renderer.domElement.removeEventListener("pointermove", handlePointerMove);
      renderer.domElement.removeEventListener(
        "pointerleave",
        handlePointerLeave,
      );
      renderer.domElement.removeEventListener(
        "pointercancel",
        handlePointerLeave,
      );
      resizeObserver.disconnect();
      intersectionObserver.disconnect();
      controls.dispose();
      dracoLoader.dispose();
      studioFloorGeo.dispose();
      studioFloorMat.dispose();
      skidRL.geo.dispose();
      skidRL.mat.dispose();
      skidRR.geo.dispose();
      skidRR.mat.dispose();
      dustSystem.dispose();
      windTunnel.dispose();
      pbrBundle.dispose();
      envRT.dispose();
      disposeObject(backdrop);
      disposeObject(softboxes);
      disposeObject(scene);
      renderer.dispose();
      renderer.forceContextLoss();
      renderer.domElement.remove();
    };
  }, [currentGlbPath, isAtvcModel, isMobile, shouldMountWebGL, stickyRef, trackRef]);

  const regionAriaLabel = glbUnavailable
    ? "ATVC Baja vehicle technical grid"
    : "Interactive 3D ATVC electric Baja vehicle wind tunnel showcase";

  return (
    <div
      role="region"
      aria-label={regionAriaLabel}
      aria-describedby={descriptionId}
      className={
        unframed
          ? "relative h-full w-full overflow-hidden bg-canvas"
          : "relative h-full min-h-[360px] overflow-hidden rounded-card border border-hairline bg-viewport md:min-h-0"
      }
    >
      <p id={descriptionId} className="sr-only">
        Interactive 3D wind-tunnel showcase of the Team Unwired ATVC electric
        Baja vehicle with sculpted racing bodywork, battery cooling ducts, and
        knobby off-road tires. Performs a rolling jump drop and 360-degree donut
        on load, with scroll-driven aerodynamic streamline visualization and
        chassis reveal.
      </p>

      {!posterFailed && bench.posterPath ? (
        <picture className="pointer-events-none absolute inset-0 block h-full w-full">
          {bench.mobilePosterPath && (
            <source media="(max-width: 767px)" srcSet={assetPath(bench.mobilePosterPath)} />
          )}
          <img
            src={assetPath(bench.posterPath)}
            alt="ATVC electric Baja vehicle CAD poster"
            fetchPriority="high"
            decoding="sync"
            onError={() => setPosterFailed(true)}
            className="h-full w-full object-cover"
          />
        </picture>
      ) : (
        <div className="pointer-events-none absolute inset-0">
          <TechnicalPoster />
        </div>
      )}

      {shouldMountWebGL && (
        <div
          ref={canvasHostRef}
          className={`absolute inset-0 cursor-grab active:cursor-grabbing transition-opacity duration-200 ease-hairline ${
            firstFrameReady ? "opacity-100" : "opacity-0"
          }`}
        />
      )}

      {posterFirst && !glbUnavailable && (
        <button
          type="button"
          data-inspect-3d-btn
          onClick={() => {
            setFirstFrameReady(false);
            setUserActivated3D((prev) => !prev);
          }}
          className="absolute right-4 top-4 z-20 rounded-pill border border-hairline bg-surface px-3 py-2 font-mono text-[10px] text-ink-primary transition-colors duration-150 ease-hairline hover:border-cobalt"
        >
          {userActivated3D
            ? "Close 3D"
            : isMobile
              ? "Tap to Inspect 3D"
              : "Click to Inspect 3D"}
        </button>
      )}

      {/* Quiet Live Phase Pill (top-right, only visible during motion/wind-tunnel) */}
      {shouldMountWebGL && isAtvcModel && (
        <div
          ref={statusPillRef}
          aria-hidden="true"
          style={{ opacity: 0 }}
          className="pointer-events-none absolute right-5 top-6 z-20 hidden items-center gap-2 rounded-pill border border-hairline bg-surface/85 px-3 py-1 font-mono text-[10px] backdrop-blur-sm transition-opacity duration-200 ease-hairline md:right-10 md:flex"
        >
          <span className="h-1.5 w-1.5 rounded-full bg-thermal" />
          <span ref={statusLabelRef} className="text-ink-primary">
            ROLLING DROP
          </span>
          <span
            ref={statusMetricRef}
            className="border-l border-hairline pl-2 tabular-nums text-ink-secondary"
          >
            READY
          </span>
        </div>
      )}

      {/* Quiet Hover Part Readout */}
      {shouldMountWebGL && (
        <div
          ref={partBadgeRef}
          aria-hidden="true"
          style={{ opacity: 0 }}
          className="pointer-events-none absolute bottom-20 right-5 z-20 hidden items-center gap-2 rounded-pill border border-hairline bg-surface/85 px-3 py-1 font-mono text-[10px] backdrop-blur-sm transition-opacity duration-150 ease-hairline md:right-10 md:flex"
        >
          <span className="h-1.5 w-1.5 rounded-full bg-cobalt" />
          <span ref={partNameRef} className="text-ink-primary">
            ATVC ASSEMBLY
          </span>
        </div>
      )}

      {/* Minimal, Decluttered 2-Control Hero Pill */}
      {shouldMountWebGL && isAtvcModel && (
        <div
          data-telemetry-hud
          className="absolute bottom-8 right-5 z-20 hidden items-center gap-1.5 rounded-pill border border-hairline bg-surface/85 p-1 font-mono text-[10px] backdrop-blur-sm md:right-10 md:flex"
        >
          <button
            type="button"
            aria-pressed={windTunnelOn}
            onClick={() => setWindTunnelOn((prev) => !prev)}
            className={`rounded-pill px-3 py-1 tracking-wider transition-colors duration-150 ease-hairline ${
              windTunnelOn
                ? "bg-cobalt text-ink-primary"
                : "text-ink-secondary hover:text-ink-primary"
            }`}
          >
            WIND TUNNEL
          </button>
          <button
            type="button"
            onClick={handleReplay}
            className="rounded-pill px-3 py-1 tracking-wider text-ink-secondary transition-colors duration-150 ease-hairline hover:text-thermal"
          >
            REPLAY
          </button>
        </div>
      )}
    </div>
  );
}
