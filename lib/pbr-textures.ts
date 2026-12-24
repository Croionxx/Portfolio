import * as THREE from "three";

export type PbrTextureBundle = {
  textures: THREE.Texture[];
  upgradeMaterial: (source: THREE.Material) => THREE.MeshPhysicalMaterial;
  createWindTunnelFloorTexture: () => THREE.CanvasTexture;
  dispose: () => void;
};

function makeCanvas(size: number) {
  const canvas = document.createElement("canvas");
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("2D canvas unavailable");
  return { canvas, ctx };
}

function finalizeTexture(
  canvas: HTMLCanvasElement,
  {
    srgb = false,
    repeatX = 1,
    repeatY = 1,
    anisotropy = 8,
    clamp = false,
  }: {
    srgb?: boolean;
    repeatX?: number;
    repeatY?: number;
    anisotropy?: number;
    clamp?: boolean;
  } = {},
): THREE.CanvasTexture {
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = clamp ? THREE.ClampToEdgeWrapping : THREE.RepeatWrapping;
  tex.wrapT = clamp ? THREE.ClampToEdgeWrapping : THREE.RepeatWrapping;
  tex.repeat.set(repeatX, repeatY);
  tex.anisotropy = anisotropy;
  if (srgb) {
    tex.colorSpace = THREE.SRGBColorSpace;
  }
  tex.needsUpdate = true;
  return tex;
}

/**
 * Generates procedural automotive PBR texture maps (albedo, bump, roughness, livery,
 * and wind-tunnel studio floor graphics) so the ATVC reads like a real motorsport vehicle.
 */
export function createAutomotivePbrBundle(maxAnisotropy = 8): PbrTextureBundle {
  const aniso = Math.min(8, Math.max(1, maxAnisotropy));
  const textures: THREE.Texture[] = [];
  const track = <T extends THREE.Texture>(t: T): T => {
    textures.push(t);
    return t;
  };

  // 1. BAJA OFF-ROAD KNOBBY TIRE TREAD + VULCANIZED RUBBER GRAIN
  const tireAlbedoC = makeCanvas(512);
  const tireBumpC = makeCanvas(512);
  const tireRoughC = makeCanvas(512);
  {
    const a = tireAlbedoC.ctx;
    const b = tireBumpC.ctx;
    const r = tireRoughC.ctx;

    a.fillStyle = "#17191f";
    a.fillRect(0, 0, 512, 512);
    b.fillStyle = "#222222";
    b.fillRect(0, 0, 512, 512);
    r.fillStyle = "#dcdcdc";
    r.fillRect(0, 0, 512, 512);

    // Subtle dusty trail soil tint in grooves
    a.fillStyle = "rgba(86, 74, 62, 0.24)";
    a.fillRect(0, 0, 512, 512);

    const rows = 8;
    const rowH = 512 / rows;
    for (let row = 0; row < rows; row += 1) {
      const y = row * rowH;
      const blocks = [
        { x: 24, w: 96, h: rowH * 0.62, tilt: -14 },
        { x: 146, w: 102, h: rowH * 0.66, tilt: 10 },
        { x: 268, w: 102, h: rowH * 0.66, tilt: -10 },
        { x: 392, w: 96, h: rowH * 0.62, tilt: 14 },
      ];
      for (const blk of blocks) {
        const drawLug = (ctx: CanvasRenderingContext2D, fill: string) => {
          ctx.save();
          ctx.translate(blk.x + blk.w / 2, y + rowH * 0.5);
          ctx.rotate((blk.tilt * Math.PI) / 180);
          ctx.fillStyle = fill;
          ctx.beginPath();
          ctx.roundRect(-blk.w / 2, -blk.h / 2, blk.w, blk.h, 8);
          ctx.fill();
          ctx.restore();
        };
        drawLug(a, "#1f232b");
        drawLug(b, "#efefef");
        drawLug(r, "#b8b8b8");
      }
    }

    for (let i = 0; i < 4500; i += 1) {
      const x = (i * 197) % 512;
      const y = (i * 353) % 512;
      const shade = i % 2 === 0 ? "rgba(255,255,255,0.035)" : "rgba(0,0,0,0.06)";
      a.fillStyle = shade;
      a.fillRect(x, y, 2, 2);
      b.fillStyle = shade;
      b.fillRect(x, y, 2, 2);
    }
  }
  const tireMap = track(finalizeTexture(tireAlbedoC.canvas, { srgb: true, anisotropy: aniso }));
  const tireBump = track(finalizeTexture(tireBumpC.canvas, { anisotropy: aniso }));
  const tireRough = track(finalizeTexture(tireRoughC.canvas, { anisotropy: aniso }));

  // 2. 2x2 TWILL CARBON FIBER WEAVE (HV BATTERY PACK & AERO DUCTS)
  const carbonAlbedoC = makeCanvas(256);
  const carbonBumpC = makeCanvas(256);
  const carbonRoughC = makeCanvas(256);
  {
    const a = carbonAlbedoC.ctx;
    const b = carbonBumpC.ctx;
    const r = carbonRoughC.ctx;
    const cell = 16;
    for (let y = 0; y < 256; y += cell) {
      for (let x = 0; x < 256; x += cell) {
        const ix = (x / cell) | 0;
        const iy = (y / cell) | 0;
        const phase = (ix + iy) % 4;
        const isWarp = phase < 2;

        a.fillStyle = isWarp ? "#282e39" : "#161921";
        a.fillRect(x, y, cell, cell);
        a.fillStyle = isWarp ? "rgba(255,255,255,0.07)" : "rgba(0,0,0,0.2)";
        a.fillRect(x + 1, y + 1, cell - 2, cell - 2);

        b.fillStyle = isWarp ? "#cecece" : "#606060";
        b.fillRect(x + 1, y + 1, cell - 2, cell - 2);

        r.fillStyle = isWarp ? "#424242" : "#707070";
        r.fillRect(x, y, cell, cell);
      }
    }
  }
  const carbonMap = track(finalizeTexture(carbonAlbedoC.canvas, { srgb: true, repeatX: 3, repeatY: 3, anisotropy: aniso }));
  const carbonBump = track(finalizeTexture(carbonBumpC.canvas, { repeatX: 3, repeatY: 3, anisotropy: aniso }));
  const carbonRough = track(finalizeTexture(carbonRoughC.canvas, { repeatX: 3, repeatY: 3, anisotropy: aniso }));

  // 3. UNDERSTATED STEALTH SATIN-GRAPHITE BODYWORK FINISH (HAIRLINE LIVERY)
  const liveryAlbedoC = makeCanvas(1024);
  const liveryRoughC = makeCanvas(1024);
  {
    const a = liveryAlbedoC.ctx;
    const r = liveryRoughC.ctx;

    // Deep satin graphite composite base (matches #0b0c0e / #121418 dark monograph palette)
    const baseGrad = a.createLinearGradient(0, 0, 1024, 1024);
    baseGrad.addColorStop(0, "#202530");
    baseGrad.addColorStop(0.5, "#181c24");
    baseGrad.addColorStop(1, "#12151c");
    a.fillStyle = baseGrad;
    a.fillRect(0, 0, 1024, 1024);

    // Satin clearcoat roughness (~0.36) with slightly glossier pinstripe accent
    r.fillStyle = "#5e5e5e";
    r.fillRect(0, 0, 1024, 1024);

    // Fine directional metallic flake / composite weave micro-grain
    for (let i = 0; i < 6500; i += 1) {
      const x = (i * 193 + (i >> 3) * 37) % 1024;
      const y = (i * 359 + (i >> 4) * 29) % 1024;
      a.fillStyle = i % 2 === 0 ? "rgba(255,255,255,0.025)" : "rgba(0,0,0,0.04)";
      a.fillRect(x, y, 2, 2);
    }

    // Subtle matte-black lower rock-guard band along panel edge
    a.fillStyle = "rgba(10, 12, 16, 0.55)";
    a.fillRect(0, 885, 1024, 139);
    r.fillStyle = "#888888";
    r.fillRect(0, 885, 1024, 139);

    // Crisp hairline technical panel seam lines
    a.strokeStyle = "rgba(8, 10, 14, 0.72)";
    a.lineWidth = 2;
    a.beginPath();
    a.moveTo(0, 512);
    a.lineTo(1024, 512);
    a.moveTo(512, 0);
    a.lineTo(512, 1024);
    a.stroke();

    // Razor-thin silver + electric cobalt hairline pinstripes (understated OEM motorsport)
    a.strokeStyle = "rgba(226, 232, 240, 0.55)";
    a.lineWidth = 3;
    a.beginPath();
    a.moveTo(40, 868);
    a.lineTo(984, 868);
    a.stroke();

    a.strokeStyle = "#225bff";
    a.lineWidth = 5;
    a.beginPath();
    a.moveTo(40, 878);
    a.lineTo(984, 878);
    a.stroke();
    r.strokeStyle = "#262626";
    r.lineWidth = 5;
    r.beginPath();
    r.moveTo(40, 878);
    r.lineTo(984, 878);
    r.stroke();

    // Subtle Dzus quarter-turn chassis fastener dots along panel perimeters
    const drawDzus = (x: number, y: number) => {
      a.fillStyle = "#0b0d12";
      a.beginPath();
      a.arc(x, y, 5, 0, Math.PI * 2);
      a.fill();
      a.strokeStyle = "rgba(180, 192, 212, 0.42)";
      a.lineWidth = 1.5;
      a.beginPath();
      a.arc(x, y, 3.5, 0, Math.PI * 2);
      a.stroke();
    };
    for (let x = 90; x <= 930; x += 168) {
      drawDzus(x, 38);
      drawDzus(x, 978);
    }

    // Minimal monochrome technical stencil ("EV-27")
    a.fillStyle = "rgba(226, 232, 240, 0.62)";
    a.font = "600 26px monospace";
    a.fillText("EV-27", 68, 846);
    a.fillStyle = "rgba(148, 163, 184, 0.45)";
    a.font = "500 16px monospace";
    a.fillText("CH2024-OPT1-R1 // 48V", 172, 845);
  }
  const liveryMap = track(finalizeTexture(liveryAlbedoC.canvas, { srgb: true, clamp: true, anisotropy: aniso }));
  const liveryRough = track(finalizeTexture(liveryRoughC.canvas, { clamp: true, anisotropy: aniso }));

  // 4. CNC-MACHINED BRUSHED 6061-T6 ALUMINUM
  const alAlbedoC = makeCanvas(512);
  const alBumpC = makeCanvas(512);
  const alRoughC = makeCanvas(512);
  {
    const a = alAlbedoC.ctx;
    const b = alBumpC.ctx;
    const r = alRoughC.ctx;
    a.fillStyle = "#cfd7e3";
    a.fillRect(0, 0, 512, 512);
    b.fillStyle = "#808080";
    b.fillRect(0, 0, 512, 512);
    r.fillStyle = "#3c3c3c";
    r.fillRect(0, 0, 512, 512);

    for (let y = 0; y < 512; y += 1) {
      const n = Math.sin(y * 0.73) * 0.5 + Math.cos(y * 2.17) * 0.5;
      const lum = Math.round(202 + n * 18);
      a.fillStyle = `rgb(${lum},${lum + 4},${lum + 10})`;
      a.fillRect(0, y, 512, 1);

      const bVal = Math.round(128 + n * 28);
      b.fillStyle = `rgb(${bVal},${bVal},${bVal})`;
      b.fillRect(0, y, 512, 1);

      const rVal = Math.round(54 + n * 18);
      r.fillStyle = `rgb(${rVal},${rVal},${rVal})`;
      r.fillRect(0, y, 512, 1);
    }
  }
  const alMap = track(finalizeTexture(alAlbedoC.canvas, { srgb: true, anisotropy: aniso }));
  const alBump = track(finalizeTexture(alBumpC.canvas, { anisotropy: aniso }));
  const alRough = track(finalizeTexture(alRoughC.canvas, { anisotropy: aniso }));

  // 5. LATHE-TURNED & CROSS-DRILLED STAINLESS BRAKE ROTOR
  const rotorAlbedoC = makeCanvas(512);
  const rotorBumpC = makeCanvas(512);
  {
    const a = rotorAlbedoC.ctx;
    const b = rotorBumpC.ctx;
    a.fillStyle = "#d4dbe6";
    a.fillRect(0, 0, 512, 512);
    b.fillStyle = "#888888";
    b.fillRect(0, 0, 512, 512);

    for (let rad = 20; rad < 250; rad += 3) {
      const shade = 188 + Math.round(Math.sin(rad * 0.9) * 24);
      a.strokeStyle = `rgb(${shade},${shade + 4},${shade + 9})`;
      a.lineWidth = 1.5;
      a.beginPath();
      a.arc(256, 256, rad, 0, Math.PI * 2);
      a.stroke();

      const bv = 128 + Math.round(Math.sin(rad * 0.9) * 32);
      b.strokeStyle = `rgb(${bv},${bv},${bv})`;
      b.lineWidth = 1.5;
      b.beginPath();
      b.arc(256, 256, rad, 0, Math.PI * 2);
      b.stroke();
    }

    for (let ring = 0; ring < 3; ring += 1) {
      const rDist = 115 + ring * 38;
      const holes = 16;
      for (let h = 0; h < holes; h += 1) {
        const ang = (h / holes) * Math.PI * 2 + ring * 0.12;
        const hx = 256 + Math.cos(ang) * rDist;
        const hy = 256 + Math.sin(ang) * rDist;
        a.fillStyle = "#181b22";
        a.beginPath();
        a.arc(hx, hy, 5, 0, Math.PI * 2);
        a.fill();

        b.fillStyle = "#141414";
        b.beginPath();
        b.arc(hx, hy, 5.5, 0, Math.PI * 2);
        b.fill();
      }
    }
  }
  const rotorMap = track(finalizeTexture(rotorAlbedoC.canvas, { srgb: true, anisotropy: aniso }));
  const rotorBump = track(finalizeTexture(rotorBumpC.canvas, { anisotropy: aniso }));

  // 6. POWDER-COATED SATIN CHROMOLY SPACEFRAME MICRO-GRAIN
  const powderBumpC = makeCanvas(256);
  {
    const b = powderBumpC.ctx;
    b.fillStyle = "#808080";
    b.fillRect(0, 0, 256, 256);
    for (let i = 0; i < 6000; i += 1) {
      const x = (i * 89 + (i >> 4) * 31) % 256;
      const y = (i * 173 + (i >> 3) * 19) % 256;
      const v = 104 + ((i * 37) % 48);
      b.fillStyle = `rgb(${v},${v},${v})`;
      b.fillRect(x, y, 2, 2);
    }
  }
  const powderBump = track(finalizeTexture(powderBumpC.canvas, { repeatX: 4, repeatY: 4, anisotropy: aniso }));

  // 7. HELICAL RACING COILOVER SPRING STRIPING (THERMAL ORANGE)
  const coilAlbedoC = makeCanvas(256);
  const coilBumpC = makeCanvas(256);
  {
    const a = coilAlbedoC.ctx;
    const b = coilBumpC.ctx;
    a.fillStyle = "#222630";
    a.fillRect(0, 0, 256, 256);
    b.fillStyle = "#282828";
    b.fillRect(0, 0, 256, 256);

    const bands = 8;
    const bandH = 256 / bands;
    for (let i = 0; i < bands; i += 1) {
      const y = i * bandH;
      const gradA = a.createLinearGradient(0, y, 0, y + bandH * 0.62);
      gradA.addColorStop(0, "#c2410c");
      gradA.addColorStop(0.5, "#f97316");
      gradA.addColorStop(1, "#ea580c");
      a.fillStyle = gradA;
      a.fillRect(0, y + 2, 256, bandH * 0.58);

      b.fillStyle = "#f2f2f2";
      b.fillRect(0, y + 2, 256, bandH * 0.58);
    }
  }
  const coilMap = track(finalizeTexture(coilAlbedoC.canvas, { srgb: true, anisotropy: aniso }));
  const coilBump = track(finalizeTexture(coilBumpC.canvas, { anisotropy: aniso }));

  // 8. WIND-TUNNEL STUDIO FLOOR TEXTURE (turntable ring, airflow lanes, radial falloff)
  const createWindTunnelFloorTexture = () => {
    const c = makeCanvas(1024);
    const ctx = c.ctx;

    // Deep slate studio epoxy base with subtle central spotlight glow
    const bg = ctx.createRadialGradient(512, 512, 30, 512, 512, 512);
    bg.addColorStop(0, "#1d2433");
    bg.addColorStop(0.35, "#151a24");
    bg.addColorStop(0.7, "#0e1118");
    bg.addColorStop(1, "#0b0c0e");
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, 1024, 1024);

    // Fine engineering test-bed grid
    ctx.strokeStyle = "rgba(148, 163, 184, 0.08)";
    ctx.lineWidth = 1;
    for (let p = 0; p <= 1024; p += 32) {
      ctx.beginPath();
      ctx.moveTo(p, 0);
      ctx.lineTo(p, 1024);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(0, p);
      ctx.lineTo(1024, p);
      ctx.stroke();
    }

    // Wind-tunnel turntable calibration rings
    const drawRing = (rad: number, color: string, width: number, dash: number[] = []) => {
      ctx.save();
      ctx.strokeStyle = color;
      ctx.lineWidth = width;
      ctx.setLineDash(dash);
      ctx.beginPath();
      ctx.arc(512, 512, rad, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    };
    drawRing(210, "rgba(56, 189, 248, 0.28)", 2);
    drawRing(245, "rgba(148, 163, 184, 0.16)", 1.5, [8, 10]);
    drawRing(360, "rgba(34, 91, 255, 0.18)", 1.5);

    // Longitudinal wind-tunnel rolling-road belt lines (X-axis)
    ctx.strokeStyle = "rgba(56, 189, 248, 0.16)";
    ctx.lineWidth = 1.5;
    for (const yOff of [-120, 0, 120]) {
      ctx.beginPath();
      ctx.moveTo(96, 512 + yOff);
      ctx.lineTo(928, 512 + yOff);
      ctx.stroke();
    }

    // 4 subtle wheel load-cell pad markers
    ctx.strokeStyle = "rgba(249, 115, 22, 0.24)";
    ctx.lineWidth = 1.5;
    const pads = [
      [512 + 78, 512 - 74],
      [512 + 78, 512 + 74],
      [512 - 78, 512 - 68],
      [512 - 78, 512 + 68],
    ];
    for (const [px, py] of pads) {
      ctx.strokeRect(px - 26, py - 14, 52, 28);
    }

    // Smooth radial mask fade into #0b0c0e at outer rim
    const vignette = ctx.createRadialGradient(512, 512, 260, 512, 512, 512);
    vignette.addColorStop(0, "rgba(11, 12, 14, 0)");
    vignette.addColorStop(0.72, "rgba(11, 12, 14, 0.35)");
    vignette.addColorStop(1, "rgba(11, 12, 14, 1)");
    ctx.fillStyle = vignette;
    ctx.fillRect(0, 0, 1024, 1024);

    return track(finalizeTexture(c.canvas, { srgb: true, clamp: true, anisotropy: aniso }));
  };

  const upgradeMaterial = (source: THREE.Material): THREE.MeshPhysicalMaterial => {
    const name = (source.name || "").toLowerCase();
    const baseColor =
      source instanceof THREE.MeshStandardMaterial
        ? source.color.clone()
        : new THREE.Color("#8a91a0");

    if (name.includes("bodylivery")) {
      return new THREE.MeshPhysicalMaterial({
        name: source.name,
        color: new THREE.Color("#ffffff"),
        map: liveryMap,
        roughnessMap: liveryRough,
        roughness: 0.32,
        metalness: 0.24,
        clearcoat: 0.94,
        clearcoatRoughness: 0.11,
        envMapIntensity: 1.65,
      });
    }

    if (name.includes("aerocarbon") || name.includes("batterycarbon")) {
      return new THREE.MeshPhysicalMaterial({
        name: source.name,
        color: new THREE.Color("#ffffff"),
        map: carbonMap,
        bumpMap: carbonBump,
        bumpScale: 0.008,
        roughnessMap: carbonRough,
        roughness: 0.32,
        metalness: 0.28,
        clearcoat: 0.88,
        clearcoatRoughness: 0.14,
        envMapIntensity: 1.5,
      });
    }

    if (name.includes("ledheadlight")) {
      return new THREE.MeshPhysicalMaterial({
        name: source.name,
        color: new THREE.Color("#e8f6ff"),
        emissive: new THREE.Color("#60c8ff"),
        emissiveIntensity: 2.4,
        roughness: 0.12,
        metalness: 0.1,
        envMapIntensity: 1.2,
      });
    }

    if (name.includes("tirerubber")) {
      return new THREE.MeshPhysicalMaterial({
        name: source.name,
        color: new THREE.Color("#ffffff"),
        map: tireMap,
        bumpMap: tireBump,
        bumpScale: 0.022,
        roughnessMap: tireRough,
        roughness: 0.90,
        metalness: 0.04,
        envMapIntensity: 0.85,
      });
    }

    if (name.includes("rotorsteel")) {
      return new THREE.MeshPhysicalMaterial({
        name: source.name,
        color: new THREE.Color("#ffffff"),
        map: rotorMap,
        bumpMap: rotorBump,
        bumpScale: 0.006,
        roughness: 0.20,
        metalness: 0.96,
        envMapIntensity: 1.7,
      });
    }

    if (name.includes("machinedal")) {
      return new THREE.MeshPhysicalMaterial({
        name: source.name,
        color: new THREE.Color("#ffffff"),
        map: alMap,
        bumpMap: alBump,
        bumpScale: 0.004,
        roughnessMap: alRough,
        roughness: 0.24,
        metalness: 0.92,
        envMapIntensity: 1.55,
      });
    }

    if (name.includes("coiloveraccent")) {
      return new THREE.MeshPhysicalMaterial({
        name: source.name,
        color: new THREE.Color("#ffffff"),
        map: coilMap,
        bumpMap: coilBump,
        bumpScale: 0.014,
        roughness: 0.28,
        metalness: 0.45,
        clearcoat: 0.72,
        clearcoatRoughness: 0.18,
        envMapIntensity: 1.35,
      });
    }

    if (name.includes("chromolyframe") || name.includes("controlarm")) {
      return new THREE.MeshPhysicalMaterial({
        name: source.name,
        color: name.includes("chromoly")
          ? new THREE.Color("#323846")
          : new THREE.Color("#3d4554"),
        bumpMap: powderBump,
        bumpScale: 0.003,
        roughness: 0.32,
        metalness: 0.70,
        clearcoat: 0.40,
        clearcoatRoughness: 0.28,
        envMapIntensity: 1.4,
      });
    }

    if (name.includes("rimalloy")) {
      return new THREE.MeshPhysicalMaterial({
        name: source.name,
        color: new THREE.Color("#7b8599"),
        bumpMap: alBump,
        bumpScale: 0.003,
        roughness: 0.22,
        metalness: 0.92,
        clearcoat: 0.45,
        clearcoatRoughness: 0.2,
        envMapIntensity: 1.6,
      });
    }

    if (name.includes("cobaltaccent")) {
      return new THREE.MeshPhysicalMaterial({
        name: source.name,
        color: new THREE.Color("#225bff"),
        bumpMap: powderBump,
        bumpScale: 0.002,
        roughness: 0.22,
        metalness: 0.58,
        clearcoat: 0.82,
        clearcoatRoughness: 0.12,
        envMapIntensity: 1.5,
      });
    }

    return new THREE.MeshPhysicalMaterial({
      name: source.name,
      color: baseColor,
      roughness:
        source instanceof THREE.MeshStandardMaterial ? source.roughness : 0.35,
      metalness:
        source instanceof THREE.MeshStandardMaterial ? source.metalness : 0.75,
      envMapIntensity: 1.3,
    });
  };

  return {
    textures,
    upgradeMaterial,
    createWindTunnelFloorTexture,
    dispose: () => {
      for (const tex of textures) tex.dispose();
    },
  };
}
