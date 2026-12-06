"use client";

import type React from "react";
import Image from "next/image";
import * as THREE from "three";
import { useEffect, useId, useRef, useState } from "react";
import { DRACOLoader } from "three/examples/jsm/loaders/DRACOLoader.js";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import { OrbitControls } from "three/examples/jsm/controls/OrbitControls.js";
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
  uRimColor: { value: THREE.Color };
};

const viewportColor = "#0e1015";
const rimColorHex = "#225bff";

function disposeObject(root: THREE.Object3D) {
  const geometries = new Set<THREE.BufferGeometry>();
  const materials = new Set<THREE.Material>();
  const textures = new Set<THREE.Texture>();

  root.traverse((object) => {
    if (!(object instanceof THREE.Mesh)) return;
    geometries.add(object.geometry);
    for (const material of Array.isArray(object.material)
      ? object.material
      : [object.material]) {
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
       vec4 xrayWorldPos = vec4(transformed, 1.0);
       #ifdef USE_INSTANCING
         xrayWorldPos = instanceMatrix * xrayWorldPos;
       #endif
       xrayWorldPos = modelMatrix * xrayWorldPos;
       vWorldPos = xrayWorldPos.xyz;`,
    );

    shader.fragmentShader = `varying vec3 vWorldPos;
uniform vec3 uCursorWorld;
uniform float uRevealRadius;
uniform float uRimWidth;
uniform vec3 uRimColor;\n${shader.fragmentShader}`
      .replace(
        "#include <clipping_planes_fragment>",
        `#include <clipping_planes_fragment>
         float xrayDist = distance(vWorldPos, uCursorWorld);
         if (xrayDist < uRevealRadius) discard;`,
      )
      .replace(
        "#include <colorspace_fragment>",
        `if (uRevealRadius > 0.0005) {
           float xrayRim = (1.0 - smoothstep(0.0, max(uRimWidth, 0.0001), abs(xrayDist - uRevealRadius))) * smoothstep(0.0005, 0.01, uRevealRadius);
           gl_FragColor.rgb = mix(gl_FragColor.rgb, uRimColor, xrayRim);
         }
         #include <colorspace_fragment>`,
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
      uRimColor: uniforms.uRimColor,
    },
    vertexShader: `
      varying vec3 vWorldPos;
      void main() {
        vec4 xrayWorldPos = modelMatrix * vec4(position, 1.0);
        vWorldPos = xrayWorldPos.xyz;
        gl_Position = projectionMatrix * viewMatrix * xrayWorldPos;
      }
    `,
    fragmentShader: `
      varying vec3 vWorldPos;
      uniform vec3 uCursorWorld;
      uniform float uRevealRadius;
      uniform vec3 uRimColor;
      void main() {
        if (uRevealRadius <= 0.0005 || distance(vWorldPos, uCursorWorld) > uRevealRadius) {
          discard;
        }
        gl_FragColor = vec4(uRimColor, 0.9);
        #include <colorspace_fragment>
      }
    `,
  });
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

function createStandIn(scene: THREE.Scene, parts: ExplodableMesh[]) {
  const assembly = new THREE.Group();
  scene.add(assembly);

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

  return assembly;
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
        <pattern id="poster-grid" width="40" height="40" patternUnits="userSpaceOnUse">
          <path d="M40 0H0V40" stroke="currentColor" strokeOpacity=".12" />
        </pattern>
      </defs>
      <rect width="800" height="520" fill="url(#poster-grid)" />
      <ellipse cx="400" cy="260" rx="182" ry="116" stroke="currentColor" strokeOpacity=".35" />
      <ellipse cx="400" cy="260" rx="151" ry="94" stroke="currentColor" strokeOpacity=".6" />
      <ellipse cx="400" cy="260" rx="122" ry="72" stroke="currentColor" strokeOpacity=".35" />
      <path d="M218 260h364M400 144v232M258 188l284 144m0-144L258 332" stroke="currentColor" strokeOpacity=".23" strokeDasharray="5 8" />
      <circle cx="400" cy="260" r="13" stroke="currentColor" strokeOpacity=".7" />
    </svg>
  );
}

export function Viewport3D({
  bench,
  trackRef,
  stickyRef,
  unframed = false,
}: Viewport3DProps) {
  void trackRef;
  void stickyRef;
  const descriptionId = useId();
  const canvasHostRef = useRef<HTMLDivElement>(null);
  const explodeTextRef = useRef<HTMLSpanElement>(null);
  const explodeRef = useRef(0);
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
    let lastExplodeLabel = "";
    const parts: ExplodableMesh[] = [];
    const solidMeshes: THREE.Mesh[] = [];

    const sharedUniforms: XRayUniforms = {
      uCursorWorld: { value: new THREE.Vector3() },
      uRevealRadius: { value: 0.0 },
      uRimWidth: { value: 0.02 },
      uRimColor: { value: new THREE.Color(rimColorHex) },
    };
    const wireMaterial = createWireframeMaterial(sharedUniforms);

    const assemblyCenter = new THREE.Vector3();
    let assemblyRadius = 0.5;
    let targetRevealRadius = assemblyRadius * 0.42;

    const reducedMotionQuery = window.matchMedia("(prefers-reduced-motion: reduce)");
    const syncScrollExplode = () => {
      explodeRef.current = Math.min(1, Math.max(0, window.scrollY / 200));
    };
    syncScrollExplode();
    let currentExplode = explodeRef.current;

    const updateExplodeHud = (value: number) => {
      const nextLabel = `EXPLODE ${value.toFixed(2)}`;
      if (nextLabel !== lastExplodeLabel) {
        lastExplodeLabel = nextLabel;
        if (explodeTextRef.current) {
          explodeTextRef.current.textContent = nextLabel;
        }
      }
    };
    updateExplodeHud(currentExplode);

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(viewportColor);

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
    renderer.setClearColor(viewportColor);
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.setSize(host.clientWidth, host.clientHeight);
    host.appendChild(renderer.domElement);

    scene.add(new THREE.HemisphereLight("#f2f4f8", "#343b45", 2.25));
    const keyLight = new THREE.DirectionalLight("#ffffff", 3);
    keyLight.position.set(4, 6, 5);
    scene.add(keyLight);
    const fillLight = new THREE.DirectionalLight("#aeb8c7", 1.25);
    fillLight.position.set(-5, 1, -3);
    scene.add(fillLight);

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
      // OrbitControls sets touch-action: none; restore pan-y so 1-finger page scroll works.
      renderer.domElement.style.touchAction = "pan-y";
    }
    controls.update();

    const setupXRayForAssembly = (root: THREE.Object3D, meshes: THREE.Mesh[]) => {
      root.updateMatrixWorld(true);
      const bounds = new THREE.Box3();
      for (const mesh of meshes) {
        bounds.expandByObject(mesh);
      }
      const sphere = bounds.getBoundingSphere(new THREE.Sphere());
      assemblyRadius = Math.max(sphere.radius, 0.5);
      assemblyCenter.copy(sphere.center);
      targetRevealRadius = assemblyRadius * 0.42;
      sharedUniforms.uRimWidth.value = assemblyRadius * 0.02;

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
        scene.attach(mesh);
        const assembled = mesh.position.clone();
        partCenter.copy(partBounds.setFromObject(mesh).getCenter(partCenter));
        const radial = partCenter.clone().sub(center);
        const axial = Math.sign(radial.x || 1) * 0.35;
        const direction = radial.lengthSq() > 0
          ? radial.normalize().multiplyScalar(0.3)
          : new THREE.Vector3(0, 0.3, 0);
        const exploded = assembled.clone().add(direction);
        exploded.x += axial;
        parts.push({ mesh, assembled, exploded });
      }
      setupXRayForAssembly(scene, meshes);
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
        scene.add(gltf.scene);
        registerModelMeshes(gltf.scene);
      },
      undefined,
      () => {
        dracoLoader.dispose();
        if (!active) return;
        const assembly = createStandIn(scene, parts);
        setupXRayForAssembly(
          assembly,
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

    const handlePointerUp = (event: PointerEvent) => {
      if (event.pointerType !== "mouse") {
        pointerInside = false;
      }
    };

    renderer.domElement.addEventListener("pointermove", handlePointerMove);
    renderer.domElement.addEventListener("pointerleave", handlePointerLeave);
    renderer.domElement.addEventListener("pointercancel", handlePointerLeave);
    renderer.domElement.addEventListener("pointerup", handlePointerUp);
    window.addEventListener("scroll", syncScrollExplode, { passive: true });

    const resizeObserver = new ResizeObserver(() => {
      if (!host.clientWidth || !host.clientHeight) return;
      camera.aspect = host.clientWidth / host.clientHeight;
      camera.updateProjectionMatrix();
      renderer.setSize(host.clientWidth, host.clientHeight);
      renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    });
    resizeObserver.observe(host);

    let lastTime = performance.now();
    const animate = (now: number) => {
      if (!active || !isVisible) {
        frameId = 0;
        return;
      }
      frameId = window.requestAnimationFrame(animate);

      const dt = Math.min(Math.max((now - lastTime) / 1000, 0.001), 0.05);
      lastTime = now;
      const reducedMotion = reducedMotionQuery.matches;

      if (reducedMotion) {
        currentExplode = explodeRef.current;
      } else {
        currentExplode += (explodeRef.current - currentExplode) * 0.12;
        if (Math.abs(explodeRef.current - currentExplode) < 0.0005) {
          currentExplode = explodeRef.current;
        }
      }

      for (const part of parts) {
        part.mesh.position.lerpVectors(
          part.assembled,
          part.exploded,
          currentExplode,
        );
      }
      if (parts.length > 0) {
        scene.updateMatrixWorld();
      }
      updateExplodeHud(currentExplode);

      let hasHit = false;
      if (pointerInside && solidMeshes.length > 0) {
        raycaster.setFromCamera(pointerNdc, camera);
        const hits = raycaster.intersectObjects(solidMeshes, false);
        if (hits.length > 0) {
          hitPoint.copy(hits[0].point);
          hasHit = true;
        } else {
          camera.getWorldDirection(cameraNormal);
          fallbackPlane.setFromNormalAndCoplanarPoint(cameraNormal, assemblyCenter);
          if (raycaster.ray.intersectPlane(fallbackPlane, planeHit) !== null) {
            hitPoint.copy(planeHit);
            hasHit = true;
          }
        }
      }

      const targetRadius = pointerInside && hasHit ? targetRevealRadius : 0.0;
      if (reducedMotion) {
        if (hasHit) sharedUniforms.uCursorWorld.value.copy(hitPoint);
        sharedUniforms.uRevealRadius.value = targetRadius;
      } else {
        const cursorAlpha = 1 - Math.exp(-18 * dt);
        const radiusAlpha = 1 - Math.exp(-14 * dt);
        if (hasHit) {
          if (sharedUniforms.uRevealRadius.value < 0.001) {
            sharedUniforms.uCursorWorld.value.copy(hitPoint);
          } else {
            sharedUniforms.uCursorWorld.value.lerp(hitPoint, cursorAlpha);
          }
        }
        sharedUniforms.uRevealRadius.value +=
          (targetRadius - sharedUniforms.uRevealRadius.value) * radiusAlpha;
        if (
          Math.abs(targetRadius - sharedUniforms.uRevealRadius.value) < 0.0005
        ) {
          sharedUniforms.uRevealRadius.value = targetRadius;
        }
      }

      controls.update();
      renderer.render(scene, camera);
    };

    const startLoop = () => {
      if (!active || !isVisible || frameId !== 0) return;
      lastTime = performance.now();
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
      window.removeEventListener("scroll", syncScrollExplode);
      renderer.domElement.removeEventListener("pointermove", handlePointerMove);
      renderer.domElement.removeEventListener("pointerleave", handlePointerLeave);
      renderer.domElement.removeEventListener("pointercancel", handlePointerLeave);
      renderer.domElement.removeEventListener("pointerup", handlePointerUp);
      resizeObserver.disconnect();
      intersectionObserver.disconnect();
      controls.dispose();
      dracoLoader.dispose();
      disposeObject(scene);
      wireMaterial.dispose();
      renderer.dispose();
      renderer.forceContextLoss();
      renderer.domElement.remove();
    };
  }, [bench.glbPath, isMobile, shouldMountWebGL]);

  return (
    <div
      role="region"
      aria-label="Interactive 3D dead-spindle hub inspection bench"
      aria-describedby={descriptionId}
      className={
        unframed
          ? "relative h-full w-full overflow-hidden bg-canvas"
          : "relative h-full min-h-[360px] overflow-hidden rounded-card border border-hairline bg-viewport md:min-h-0"
      }
    >
      <p id={descriptionId} className="sr-only">
        Interactive 3D CAD inspection stage. Scroll the page to explode the assembly, hover to reveal the spherical X-ray wireframe cutaway, and drag to orbit the camera.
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
              sizes="(max-width: 1024px) 100vw, 58vw"
              className="object-contain"
              onError={() => setPosterAvailable(false)}
            />
          ) : (
            <TechnicalPoster />
          )}
        </div>
      )}
      {shouldMountWebGL && standInActive && (
        <div className="pointer-events-none absolute left-4 top-4 rounded-pill border border-hairline bg-surface px-3 py-1.5 font-mono text-[10px] text-ink-secondary">
          STAND-IN GEOMETRY · AWAITING GLB
        </div>
      )}
      {shouldMountWebGL && webglError && (
        <div className="pointer-events-none absolute inset-x-4 top-16 border border-hairline bg-surface px-4 py-3 font-mono text-xs text-ink-secondary">
          WebGL is unavailable in this browser.
        </div>
      )}

      {isMobile && (
        <button
          type="button"
          onClick={() => setMobileActive((active) => !active)}
          className="absolute right-4 top-4 rounded-pill border border-hairline bg-surface px-3 py-2 font-mono text-[10px] text-ink-primary transition-colors duration-150 hover:border-cobalt"
        >
          {mobileActive ? "Close 3D" : "Tap to Inspect 3D"}
        </button>
      )}

      {shouldMountWebGL && (
        <div className="pointer-events-none absolute bottom-4 left-1/2 flex max-w-[calc(100%-2rem)] -translate-x-1/2 items-center gap-2.5 rounded-pill border border-hairline bg-surface px-3.5 py-2 font-mono text-[9px] text-ink-secondary sm:gap-3 sm:px-4 sm:text-[10px]">
          <span
            ref={explodeTextRef}
            className="whitespace-nowrap tabular-nums text-ink-primary"
          >
            EXPLODE 0.00
          </span>
          <span aria-hidden="true" className="h-3 w-px bg-hairline" />
          <span className="truncate whitespace-nowrap">
            HOVER X-RAY · SCROLL EXPLODE · DRAG ORBIT
          </span>
        </div>
      )}
    </div>
  );
}
