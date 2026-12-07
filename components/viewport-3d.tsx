"use client";

import type React from "react";
import Image from "next/image";
import * as THREE from "three";
import { useEffect, useId, useRef, useState } from "react";
import { DRACOLoader } from "three/examples/jsm/loaders/DRACOLoader.js";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import { OrbitControls } from "three/examples/jsm/controls/OrbitControls.js";
import {
  CadAxisTriad,
  GEAR_A_CENTER,
  GEAR_A_TEETH,
  GEAR_B_CENTER,
  GEAR_B_TEETH,
  MeshingGearsIcon,
} from "@/components/cad-gizmo";
import type { BenchMedia } from "@/lib/projects";

type Viewport3DProps = {
  bench: Extract<BenchMedia, { mode: "3d" }>;
  trackRef?: React.RefObject<HTMLElement | null>;
  stickyRef?: React.RefObject<HTMLElement | null>;
  unframed?: boolean;
};

type ExplodableMesh = {
  mesh: THREE.Mesh;
  assembled: THREE.Vector3;
  exploded: THREE.Vector3;
};

type XRayUniforms = {
  uCursorWorld: { value: THREE.Vector3 };
  uRevealRadius: { value: number };
  uRimWidth: { value: number };
  uRimColor: { value: THREE.Vector3 };
};

const CANVAS_BG = "#0b0c0e";
const RIM_COLOR_SRGB = new THREE.Vector3(34 / 255, 91 / 255, 255 / 255);
const WIRE_COLOR_HEX = "#225bff";

function createDatumPlanes(): THREE.Group {
  const group = new THREE.Group();
  const extent = 1.45;
  const tick = 0.16;

  const linePositions: number[] = [];
  const pushSeg = (
    x1: number,
    y1: number,
    z1: number,
    x2: number,
    y2: number,
    z2: number,
  ) => {
    linePositions.push(x1, y1, z1, x2, y2, z2);
  };

  // XY plane (z = 0)
  pushSeg(-extent, -extent, 0, extent, -extent, 0);
  pushSeg(extent, -extent, 0, extent, extent, 0);
  pushSeg(extent, extent, 0, -extent, extent, 0);
  pushSeg(-extent, extent, 0, -extent, -extent, 0);
  // XZ plane (y = 0)
  pushSeg(-extent, 0, -extent, extent, 0, -extent);
  pushSeg(extent, 0, -extent, extent, 0, extent);
  pushSeg(extent, 0, extent, -extent, 0, extent);
  pushSeg(-extent, 0, extent, -extent, 0, -extent);
  // YZ plane (x = 0)
  pushSeg(0, -extent, -extent, 0, extent, -extent);
  pushSeg(0, extent, -extent, 0, extent, extent);
  pushSeg(0, extent, extent, 0, -extent, extent);
  pushSeg(0, -extent, extent, 0, -extent, -extent);

  // Corner datum ticks on XZ plane
  for (const sx of [-1, 1]) {
    for (const sz of [-1, 1]) {
      pushSeg(
        sx * extent,
        0,
        sz * extent,
        sx * (extent - tick),
        0,
        sz * extent,
      );
      pushSeg(
        sx * extent,
        0,
        sz * extent,
        sx * extent,
        0,
        sz * (extent - tick),
      );
    }
  }

  const frameGeometry = new THREE.BufferGeometry();
  frameGeometry.setAttribute(
    "position",
    new THREE.Float32BufferAttribute(linePositions, 3),
  );
  const frameMaterial = new THREE.LineBasicMaterial({
    color: "#2e3340",
    transparent: true,
    opacity: 0.65,
    depthWrite: false,
  });
  const frameLines = new THREE.LineSegments(frameGeometry, frameMaterial);
  frameLines.raycast = () => {};
  group.add(frameLines);

  const planeGeometry = new THREE.PlaneGeometry(extent * 2, extent * 2);
  const planeMaterial = new THREE.MeshBasicMaterial({
    color: "#8a91a0",
    transparent: true,
    opacity: 0.025,
    depthWrite: false,
    side: THREE.DoubleSide,
  });

  const xyFill = new THREE.Mesh(planeGeometry, planeMaterial);
  xyFill.raycast = () => {};
  group.add(xyFill);

  const xzFill = new THREE.Mesh(planeGeometry, planeMaterial);
  xzFill.rotation.x = Math.PI / 2;
  xzFill.raycast = () => {};
  group.add(xzFill);

  const yzFill = new THREE.Mesh(planeGeometry, planeMaterial);
  yzFill.rotation.y = Math.PI / 2;
  yzFill.raycast = () => {};
  group.add(yzFill);

  return group;
}

function patchSolidMaterial(
  material: THREE.Material,
  uniforms: XRayUniforms,
): THREE.Material {
  material.customProgramCacheKey = () => "xray-cutout-v1";
  material.onBeforeCompile = (shader) => {
    shader.uniforms.uCursorWorld = uniforms.uCursorWorld;
    shader.uniforms.uRevealRadius = uniforms.uRevealRadius;
    shader.uniforms.uRimWidth = uniforms.uRimWidth;
    shader.uniforms.uRimColor = uniforms.uRimColor;

    shader.vertexShader = `varying vec3 vWorldPos;\n${shader.vertexShader}`.replace(
      "#include <project_vertex>",
      `#include <project_vertex>
       #ifdef USE_INSTANCING
         vec4 wp = modelMatrix * instanceMatrix * vec4(transformed, 1.0);
       #else
         vec4 wp = modelMatrix * vec4(transformed, 1.0);
       #endif
       vWorldPos = wp.xyz;`,
    );

    shader.fragmentShader = `varying vec3 vWorldPos;
uniform vec3 uCursorWorld;
uniform float uRevealRadius;
uniform float uRimWidth;
uniform vec3 uRimColor;\n${shader.fragmentShader}`
      .replace(
        "#include <clipping_planes_fragment>",
        `#include <clipping_planes_fragment>
         if (uRevealRadius > 0.001) {
           float d = distance(vWorldPos, uCursorWorld);
           if (d < uRevealRadius) discard;
         }`,
      )
      .replace(
        "#include <colorspace_fragment>",
        `#include <colorspace_fragment>
         if (uRevealRadius > 0.001 && abs(distance(vWorldPos, uCursorWorld) - uRevealRadius) < uRimWidth) {
           gl_FragColor.rgb = uRimColor;
         }`,
      );
  };
  material.needsUpdate = true;
  return material;
}

function createWireframeMaterial(uniforms: XRayUniforms) {
  return new THREE.ShaderMaterial({
    wireframe: true,
    transparent: true,
    depthWrite: false,
    uniforms: {
      uCursorWorld: uniforms.uCursorWorld,
      uRevealRadius: uniforms.uRevealRadius,
      uWireColor: { value: new THREE.Color(WIRE_COLOR_HEX) },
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
      uniform vec3 uCursorWorld;
      uniform float uRevealRadius;
      uniform vec3 uWireColor;
      void main() {
        float d = distance(vWorldPos, uCursorWorld);
        if (uRevealRadius <= 0.001 || d > uRevealRadius) discard;
        gl_FragColor = vec4(uWireColor, 0.9);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }
    `,
  });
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

function makePart(
  parent: THREE.Group,
  geometry: THREE.BufferGeometry,
  material: THREE.MeshStandardMaterial,
  position: THREE.Vector3,
  explosion: THREE.Vector3,
  parts: ExplodableMesh[],
) {
  const mesh = new THREE.Mesh(geometry, material);
  mesh.position.copy(position);
  parent.add(mesh);
  parts.push({
    mesh,
    assembled: position.clone(),
    exploded: position.clone().add(explosion),
  });
  return mesh;
}

function createStandIn(assembly: THREE.Group, parts: ExplodableMesh[]) {
  const steel = new THREE.MeshStandardMaterial({
    color: "#b7bcc4",
    metalness: 0.82,
    roughness: 0.32,
  });
  const machined = new THREE.MeshStandardMaterial({
    color: "#d5d8dc",
    metalness: 0.72,
    roughness: 0.28,
  });
  const matte = new THREE.MeshStandardMaterial({
    color: "#737b86",
    metalness: 0.42,
    roughness: 0.56,
  });
  const darkSteel = new THREE.MeshStandardMaterial({
    color: "#555d68",
    metalness: 0.84,
    roughness: 0.38,
  });
  const rotateToX = new THREE.Euler(0, 0, Math.PI / 2);

  const shaft = makePart(
    assembly,
    new THREE.CylinderGeometry(0.17, 0.17, 2.5, 48),
    steel,
    new THREE.Vector3(-0.15, 0, 0),
    new THREE.Vector3(-0.9, 0, 0),
    parts,
  );
  shaft.rotation.copy(rotateToX);

  const innerRace = makePart(
    assembly,
    new THREE.TorusGeometry(0.31, 0.055, 16, 48),
    machined,
    new THREE.Vector3(-0.45, 0, 0),
    new THREE.Vector3(-0.6, 0, 0),
    parts,
  );
  innerRace.rotation.y = Math.PI / 2;

  const outerRace = makePart(
    assembly,
    new THREE.TorusGeometry(0.39, 0.065, 16, 48),
    matte,
    new THREE.Vector3(0.12, 0, 0),
    new THREE.Vector3(-0.25, 0, 0),
    parts,
  );
  outerRace.rotation.y = Math.PI / 2;

  const flange = makePart(
    assembly,
    new THREE.CylinderGeometry(0.83, 0.83, 0.2, 64),
    machined,
    new THREE.Vector3(0.35, 0, 0),
    new THREE.Vector3(0.35, 0, 0),
    parts,
  );
  flange.rotation.copy(rotateToX);

  const rotor = makePart(
    assembly,
    new THREE.CylinderGeometry(1.02, 1.02, 0.1, 80),
    darkSteel,
    new THREE.Vector3(0.82, 0, 0),
    new THREE.Vector3(0.75, 0, 0),
    parts,
  );
  rotor.rotation.copy(rotateToX);

  const lugRing = makePart(
    assembly,
    new THREE.TorusGeometry(0.63, 0.06, 16, 64),
    steel,
    new THREE.Vector3(0.52, 0, 0),
    new THREE.Vector3(0.5, 0, 0),
    parts,
  );
  lugRing.rotation.y = Math.PI / 2;

  for (let index = 0; index < 5; index += 1) {
    const angle = (index / 5) * Math.PI * 2;
    const bolt = makePart(
      assembly,
      new THREE.CylinderGeometry(0.075, 0.075, 0.12, 6),
      matte,
      new THREE.Vector3(
        0.54,
        Math.cos(angle) * 0.63,
        Math.sin(angle) * 0.63,
      ),
      new THREE.Vector3(0.55, Math.cos(angle) * 0.12, Math.sin(angle) * 0.12),
      parts,
    );
    bolt.rotation.copy(rotateToX);
  }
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
      <path
        d="M218 260h364M400 144v232M258 188l284 144m0-144L258 332"
        stroke="currentColor"
        strokeOpacity=".23"
        strokeDasharray="5 8"
      />
      <circle
        cx="400"
        cy="260"
        r="13"
        stroke="currentColor"
        strokeOpacity=".7"
      />
    </svg>
  );
}

export function Viewport3D({
  bench,
  trackRef,
  stickyRef,
  unframed = false,
}: Viewport3DProps) {
  const descriptionId = useId();
  const canvasHostRef = useRef<HTMLDivElement>(null);
  const explodeValueRef = useRef<HTMLSpanElement>(null);
  const explodeTargetRef = useRef(0);
  const gearARef = useRef<SVGGElement>(null);
  const gearBRef = useRef<SVGGElement>(null);
  const triadSvgRef = useRef<SVGSVGElement>(null);
  const [standInActive, setStandInActive] = useState(false);
  const [webglError, setWebglError] = useState(false);
  const [deviceMode, setDeviceMode] = useState<"pending" | "mobile" | "desktop">(
    "pending",
  );
  const [mobileActive, setMobileActive] = useState(false);
  const [posterAvailable, setPosterAvailable] = useState(true);

  useEffect(() => {
    const media = window.matchMedia("(pointer: coarse)");
    const updateDevice = () => {
      setDeviceMode(
        window.innerWidth < 768 || media.matches ? "mobile" : "desktop",
      );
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
  const shouldMountWebGL =
    deviceMode === "desktop" || (isMobile && mobileActive);

  useEffect(() => {
    if (!shouldMountWebGL || !canvasHostRef.current) return;

    const host = canvasHostRef.current;
    let active = true;
    let isVisible = true;
    let frameId = 0;
    let lastFormattedExplode = "";
    let lastGearProgress = -1;
    const lastQuat = new THREE.Quaternion(NaN, NaN, NaN, NaN);
    const invQuat = new THREE.Quaternion();
    const axisVec = new THREE.Vector3();
    const triadSvg = triadSvgRef.current;
    const triadEls = triadSvg
      ? {
          xLine: triadSvg.querySelector<SVGLineElement>('[data-triad-line="x"]'),
          yLine: triadSvg.querySelector<SVGLineElement>('[data-triad-line="y"]'),
          zLine: triadSvg.querySelector<SVGLineElement>('[data-triad-line="z"]'),
          xDot: triadSvg.querySelector<SVGCircleElement>('[data-triad-dot="x"]'),
          yDot: triadSvg.querySelector<SVGCircleElement>('[data-triad-dot="y"]'),
          zDot: triadSvg.querySelector<SVGCircleElement>('[data-triad-dot="z"]'),
          xText: triadSvg.querySelector<SVGTextElement>('[data-triad-text="x"]'),
          yText: triadSvg.querySelector<SVGTextElement>('[data-triad-text="y"]'),
          zText: triadSvg.querySelector<SVGTextElement>('[data-triad-text="z"]'),
        }
      : null;
    const parts: ExplodableMesh[] = [];
    const solidMeshes: THREE.Mesh[] = [];

    const sharedUniforms: XRayUniforms = {
      uCursorWorld: { value: new THREE.Vector3() },
      uRevealRadius: { value: 0.0 },
      uRimWidth: { value: 0.025 },
      uRimColor: { value: RIM_COLOR_SRGB.clone() },
    };
    const wireMaterial = createWireframeMaterial(sharedUniforms);
    const assemblyCenter = new THREE.Vector3();
    let assemblyRadius = 0.5;
    let targetRevealRadius = assemblyRadius * 0.42;

    const reducedMotionQuery = window.matchMedia(
      "(prefers-reduced-motion: reduce)",
    );

    const syncScrollTarget = () => {
      const track = trackRef?.current;
      const sticky = stickyRef?.current;
      if (!track || !sticky) {
        explodeTargetRef.current = 0;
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
      explodeTargetRef.current = target;
    };
    syncScrollTarget();
    let current = explodeTargetRef.current;

    const updateExplodeHud = (value: number) => {
      const formatted = value.toFixed(2);
      if (formatted !== lastFormattedExplode) {
        lastFormattedExplode = formatted;
        if (explodeValueRef.current) {
          explodeValueRef.current.textContent = formatted;
        }
      }
      if (Math.abs(value - lastGearProgress) > 0.0005) {
        lastGearProgress = value;
        const degA = value * 360;
        const degB = -value * 360 * (GEAR_A_TEETH / GEAR_B_TEETH);
        if (gearARef.current) {
          gearARef.current.setAttribute(
            "transform",
            `rotate(${degA.toFixed(2)} ${GEAR_A_CENTER.x} ${GEAR_A_CENTER.y})`,
          );
        }
        if (gearBRef.current) {
          gearBRef.current.setAttribute(
            "transform",
            `rotate(${degB.toFixed(2)} ${GEAR_B_CENTER.x} ${GEAR_B_CENTER.y})`,
          );
        }
      }
    };
    updateExplodeHud(current);

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(CANVAS_BG);

    const width = Math.max(host.clientWidth, 1);
    const height = Math.max(host.clientHeight, 1);
    const camera = new THREE.PerspectiveCamera(36, width / height, 0.1, 100);
    camera.position.set(3.1, 2.6, 4.7);

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({ antialias: true, alpha: false });
    } catch {
      wireMaterial.dispose();
      disposeObject(scene);
      window.setTimeout(() => setWebglError(true), 0);
      return;
    }
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.setClearColor(CANVAS_BG, 1);
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.setSize(width, height);
    host.appendChild(renderer.domElement);

    // Studio key, fill, and rim lighting
    scene.add(new THREE.HemisphereLight("#f2f4f8", "#1b1e26", 1.35));
    const keyLight = new THREE.DirectionalLight("#ffffff", 2.6);
    keyLight.position.set(4, 6, 5);
    scene.add(keyLight);

    const fillLight = new THREE.DirectionalLight("#9aa4b4", 1.1);
    fillLight.position.set(-5, 2, -3);
    scene.add(fillLight);

    const rimLight = new THREE.DirectionalLight("#dbe4f3", 1.65);
    rimLight.position.set(-3, 4, -6);
    scene.add(rimLight);

    // Subtle monochrome floor grid
    const gridHelper = new THREE.GridHelper(12, 24, 0x2e3340, 0x1b1e26);
    gridHelper.position.y = -1.28;
    const gridMaterials = Array.isArray(gridHelper.material)
      ? gridHelper.material
      : [gridHelper.material];
    for (const mat of gridMaterials) {
      mat.transparent = true;
      mat.opacity = 0.28;
      mat.depthWrite = false;
    }
    scene.add(gridHelper);

    const datumPlanes = createDatumPlanes();
    scene.add(datumPlanes);

    const assemblyGroup = new THREE.Group();
    scene.add(assemblyGroup);

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableZoom = false;
    controls.enableDamping = true;
    controls.dampingFactor = 0.08;
    controls.target.set(0, 0, 0);
    if (isMobile) {
      controls.touches = {
        ONE: null,
        TWO: THREE.TOUCH.DOLLY_ROTATE,
      };
    }
    controls.update();

    const positionGridBelow = (root: THREE.Object3D) => {
      root.updateMatrixWorld(true);
      const bounds = new THREE.Box3().setFromObject(root);
      if (!bounds.isEmpty()) {
        gridHelper.position.y = Math.min(-1.28, bounds.min.y - 0.26);
      }
    };

    const setupXRayForAssembly = (root: THREE.Object3D, meshes: THREE.Mesh[]) => {
      root.updateMatrixWorld(true);
      const sphere = new THREE.Box3()
        .setFromObject(root)
        .getBoundingSphere(new THREE.Sphere());
      assemblyRadius = Math.max(sphere.radius, 0.5);
      assemblyCenter.copy(sphere.center);
      targetRevealRadius = assemblyRadius * 0.42;
      sharedUniforms.uRimWidth.value = assemblyRadius * 0.025;

      const clonedMaterials = new Map<THREE.Material, THREE.Material>();
      const clonePatched = (source: THREE.Material) => {
        let cloned = clonedMaterials.get(source);
        if (!cloned) {
          cloned = patchSolidMaterial(source.clone(), sharedUniforms);
          clonedMaterials.set(source, cloned);
        }
        return cloned;
      };

      for (const mesh of meshes) {
        if (Array.isArray(mesh.material)) {
          mesh.material = mesh.material.map(clonePatched);
        } else {
          mesh.material = clonePatched(mesh.material);
        }

        const wireMesh = new THREE.Mesh(mesh.geometry, wireMaterial);
        wireMesh.renderOrder = 2;
        wireMesh.raycast = () => {};
        mesh.add(wireMesh);
        solidMeshes.push(mesh);
      }

      for (const original of clonedMaterials.keys()) {
        original.dispose();
      }
    };

    const registerModelMeshes = (model: THREE.Object3D) => {
      model.updateMatrixWorld(true);
      const bounds = new THREE.Box3().setFromObject(model);
      const center = bounds.getCenter(new THREE.Vector3());
      const meshes: THREE.Mesh[] = [];
      model.traverse((object) => {
        if (object instanceof THREE.Mesh) meshes.push(object);
      });

      const partBounds = new THREE.Box3();
      const partCenter = new THREE.Vector3();
      for (const mesh of meshes) {
        assemblyGroup.attach(mesh);
        const assembled = mesh.position.clone();
        partCenter.copy(partBounds.setFromObject(mesh).getCenter(partCenter));
        const radial = partCenter.clone().sub(center);
        const axial = Math.sign(radial.x || 1) * 0.35;
        const direction =
          radial.lengthSq() > 0
            ? radial.normalize().multiplyScalar(0.3)
            : new THREE.Vector3(0, 0.3, 0);
        const exploded = assembled.clone().add(direction);
        exploded.x += axial;
        parts.push({ mesh, assembled, exploded });
      }
      positionGridBelow(assemblyGroup);
      setupXRayForAssembly(assemblyGroup, meshes);
    };

    const dracoLoader = new DRACOLoader();
    dracoLoader.setDecoderPath("/draco/");
    const gltfLoader = new GLTFLoader();
    gltfLoader.setDRACOLoader(dracoLoader);
    gltfLoader.load(
      bench.glbPath,
      (gltf) => {
        dracoLoader.dispose();
        if (!active) {
          disposeObject(gltf.scene);
          return;
        }
        setStandInActive(false);
        assemblyGroup.add(gltf.scene);
        registerModelMeshes(gltf.scene);
      },
      undefined,
      () => {
        dracoLoader.dispose();
        if (!active) return;
        createStandIn(assemblyGroup, parts);
        positionGridBelow(assemblyGroup);
        setupXRayForAssembly(
          assemblyGroup,
          parts.map((part) => part.mesh),
        );
        setStandInActive(true);
      },
    );

    let pointerInside = false;
    const pointerNdc = new THREE.Vector2();
    const raycaster = new THREE.Raycaster();
    const fallbackPlane = new THREE.Plane();
    const cameraNormal = new THREE.Vector3();
    const hitPoint = new THREE.Vector3();
    const planeHit = new THREE.Vector3();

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

      const dt = Math.min(Math.max((now - prev) / 1000, 0), 0.1);
      prev = now;
      const target = explodeTargetRef.current;

      if (reducedMotionQuery.matches) {
        current = target;
      } else {
        const k = 1 - Math.exp(-dt * 8);
        current += (target - current) * k;
        if (Math.abs(target - current) < 0.0005) {
          current = target;
        }
      }

      for (const part of parts) {
        part.mesh.position.lerpVectors(
          part.assembled,
          part.exploded,
          current,
        );
      }
      assemblyGroup.rotation.y = current * 0.6;
      assemblyGroup.updateMatrixWorld(true);
      updateExplodeHud(current);

      let hasHit = false;
      if (pointerInside && solidMeshes.length > 0) {
        raycaster.setFromCamera(pointerNdc, camera);
        const hits = raycaster.intersectObjects(solidMeshes, false);
        if (hits.length > 0) {
          hitPoint.copy(hits[0].point);
          hasHit = true;
        } else {
          camera.getWorldDirection(cameraNormal);
          fallbackPlane.setFromNormalAndCoplanarPoint(
            cameraNormal,
            assemblyCenter,
          );
          if (raycaster.ray.intersectPlane(fallbackPlane, planeHit) !== null) {
            hitPoint.copy(planeHit);
            hasHit = true;
          }
        }
      }

      const targetRadius = pointerInside && hasHit ? targetRevealRadius : 0.0;
      if (reducedMotionQuery.matches) {
        if (hasHit) sharedUniforms.uCursorWorld.value.copy(hitPoint);
        sharedUniforms.uRevealRadius.value = targetRadius;
      } else {
        const k = 1 - Math.exp(-dt * 8);
        if (hasHit) {
          if (sharedUniforms.uRevealRadius.value <= 0.001) {
            sharedUniforms.uCursorWorld.value.copy(hitPoint);
          } else {
            sharedUniforms.uCursorWorld.value.lerp(hitPoint, k);
          }
        }
        sharedUniforms.uRevealRadius.value +=
          (targetRadius - sharedUniforms.uRevealRadius.value) * k;
        if (
          targetRadius === 0 &&
          sharedUniforms.uRevealRadius.value < 0.0005
        ) {
          sharedUniforms.uRevealRadius.value = 0.0;
        }
      }

      controls.update();

      if (
        Math.abs(camera.quaternion.x - lastQuat.x) > 1e-4 ||
        Math.abs(camera.quaternion.y - lastQuat.y) > 1e-4 ||
        Math.abs(camera.quaternion.z - lastQuat.z) > 1e-4 ||
        Math.abs(camera.quaternion.w - lastQuat.w) > 1e-4
      ) {
        lastQuat.copy(camera.quaternion);
        invQuat.copy(camera.quaternion).invert();

        const syncAxis = (
          ax: number,
          ay: number,
          az: number,
          lineEl: SVGLineElement | null,
          dotEl: SVGCircleElement | null,
          textEl: SVGTextElement | null,
        ) => {
          axisVec.set(ax, ay, az).applyQuaternion(invQuat);
          const x2 = (44 + axisVec.x * 24).toFixed(1);
          const y2 = (44 - axisVec.y * 24).toFixed(1);
          const tx = (44 + axisVec.x * 33).toFixed(1);
          const ty = (44 - axisVec.y * 33).toFixed(1);
          if (lineEl) {
            lineEl.setAttribute("x2", x2);
            lineEl.setAttribute("y2", y2);
          }
          if (dotEl) {
            dotEl.setAttribute("cx", x2);
            dotEl.setAttribute("cy", y2);
          }
          if (textEl) {
            textEl.setAttribute("x", tx);
            textEl.setAttribute("y", ty);
          }
        };

        if (triadEls) {
          syncAxis(1, 0, 0, triadEls.xLine, triadEls.xDot, triadEls.xText);
          syncAxis(0, 1, 0, triadEls.yLine, triadEls.yDot, triadEls.yText);
          syncAxis(0, 0, 1, triadEls.zLine, triadEls.zDot, triadEls.zText);
        }
      }

      renderer.render(scene, camera);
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
      gridHelper.geometry.dispose();
      for (const mat of gridMaterials) mat.dispose();
      disposeObject(datumPlanes);
      disposeObject(scene);
      wireMaterial.dispose();
      renderer.dispose();
      renderer.forceContextLoss();
      renderer.domElement.remove();
    };
  }, [bench.glbPath, isMobile, shouldMountWebGL, stickyRef, trackRef]);

  const regionAriaLabel = standInActive
    ? "Interactive 3D placeholder hub geometry"
    : "Interactive 3D dead-spindle hub";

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
        Interactive 3D CAD inspection stage. Scroll the page to explode and
        rotate the assembly, hover to reveal the spherical X-ray wireframe
        cutaway, and drag to orbit the camera.
      </p>

      {shouldMountWebGL ? (
        <div ref={canvasHostRef} className="absolute inset-0" />
      ) : (
        <div className="absolute inset-0">
          {isMobile && posterAvailable && bench.posterPath ? (
            <Image
              src={bench.posterPath}
              alt="Dead-spindle hub assembly poster"
              fill
              sizes="100vw"
              className="object-contain"
              onError={() => setPosterAvailable(false)}
            />
          ) : (
            <TechnicalPoster />
          )}
        </div>
      )}

      {shouldMountWebGL && standInActive && (
        <div className="pointer-events-none absolute left-4 top-4 z-20 rounded-pill border border-hairline bg-surface px-3 py-1.5 font-mono text-[10px] text-ink-secondary">
          STAND-IN GEOMETRY · AWAITING GLB
        </div>
      )}

      {shouldMountWebGL && webglError && (
        <div className="pointer-events-none absolute inset-x-4 top-16 z-20 border border-hairline bg-surface px-4 py-3 font-mono text-xs text-ink-secondary">
          WebGL is unavailable in this browser.
        </div>
      )}

      {isMobile && (
        <button
          type="button"
          onClick={() => setMobileActive((prevActive) => !prevActive)}
          className="absolute right-4 top-4 z-20 rounded-pill border border-hairline bg-surface px-3 py-2 font-mono text-[10px] text-ink-primary transition-colors duration-150 ease-hairline hover:border-cobalt"
        >
          {mobileActive ? "Close 3D" : "Tap to Inspect 3D"}
        </button>
      )}

      {shouldMountWebGL && <CadAxisTriad svgRef={triadSvgRef} />}

      {shouldMountWebGL && (
        <div
          data-telemetry-hud
          className="pointer-events-none absolute bottom-8 right-5 z-20 hidden items-center gap-2.5 rounded-pill border border-hairline bg-surface px-3.5 py-1.5 font-mono text-[10px] text-ink-secondary md:right-10 md:flex"
        >
          <MeshingGearsIcon gearARef={gearARef} gearBRef={gearBRef} />
          <span className="whitespace-nowrap tabular-nums text-ink-primary">
            EXPLODE <span ref={explodeValueRef}>0.00</span>
          </span>
          <span className="whitespace-nowrap">
            · SCROLL · HOVER X-RAY · DRAG ORBIT
          </span>
        </div>
      )}
    </div>
  );
}
