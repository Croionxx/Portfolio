export type ProjectCategory =
  | "THERMAL / CFD"
  | "CHASSIS & FEA"
  | "EMBEDDED & CONTROL"
  | "VISUALS";

export type FilterCategory = "ALL" | ProjectCategory;

export type BenchMedia =
  | {
      mode: "3d";
      glbPath: string;
      posterPath: string;
      triangleBudget: number;
      defaultExplode: number;
      partCount: number;
    }
  | {
      mode: "2d";
      imagePath: string;
      alt: string;
      caption: string;
      telemetryLabel: string;
    };

export type EvidenceLink = {
  label: string;
  href: string;
  verified: boolean;
};

export type CardImage = {
  src: string;
  alt: string;
  sourceNote: string;
};

export type ProjectEntry = {
  id: string;
  index: "01" | "02" | "03" | "04";
  title: string;
  category: ProjectCategory;
  stack: string[];
  metrics: {
    label: string;
    value: string;
    accent?: "thermal" | "default";
  }[];
  summary: string;
  evidence: EvidenceLink[];
  bench: BenchMedia;
  cardImage?: CardImage;
  isDefaultHero?: boolean;
};

export const projects: ProjectEntry[] = [
  {
    id: "lpbf-interstitial-battery-cold-plate",
    index: "01",
    title: "LPBF Interstitial Battery Cold Plate",
    category: "THERMAL / CFD",
    stack: ["OpenFOAM v2512", "Python", "2.5D Solver"],
    metrics: [],
    summary:
      "Interstitial battery cold-plate study using OpenFOAM v2512, Python, and a 2.5D solver.",
    evidence: [],
    bench: {
      mode: "2d",
      imagePath: "",
      alt: "LPBF interstitial battery cold plate visualization",
      caption: "2D visualization pending",
      telemetryLabel: "LPBF / BATTERY COLD PLATE",
    },
    cardImage: {
      src: "/projects/01-cold-plate.webp",
      alt: "3x4 Option D LPBF battery cold plate module and dual-plenum interstitial manifold CAD assembly",
      sourceNote: "interstitial_btms/cad_exports/cad_preview_case2_module_3x4.png",
    },
  },
  {
    id: "dead-spindle-hub-ev-kart-chassis",
    index: "02",
    title: "Dead-Spindle Hub & EV Kart Chassis",
    category: "CHASSIS & FEA",
    stack: ["SolidWorks", "CalculiX", "ANSYS Explicit"],
    metrics: [
      { label: "Overall", value: "AIR 15" },
      { label: "Result", value: "P7 Endurance 13th GKDC" },
    ],
    summary:
      "Dead-spindle hub and EV kart chassis project using SolidWorks, CalculiX, and ANSYS Explicit.",
    evidence: [
      { label: "AIR 15 evidence", href: "#", verified: false },
      { label: "P7 Endurance 13th GKDC evidence", href: "#", verified: false },
    ],
    bench: {
      mode: "3d",
      glbPath: "/models/dead-spindle-hub.glb",
      posterPath: "/posters/dead-spindle-hub.webp",
      triangleBudget: 49_999,
      defaultExplode: 0,
      partCount: 0,
    },
    cardImage: {
      src: "/projects/02-dead-spindle-hub.webp",
      alt: "EV kart rear axle, 4-bolt wheel hubs, brake rotor, and 43T sprocket SolidWorks CAD render",
      sourceNote: "Axle/figures/axle_render.jpg",
    },
    isDefaultHero: true,
  },
  {
    id: "driver-in-the-loop-ffb-steering-rig",
    index: "03",
    title: "Driver-in-the-Loop FFB Steering Rig",
    category: "EMBEDDED & CONTROL",
    stack: ["STM32F411", "MATLAB/Simulink", "Unity 3D"],
    metrics: [],
    summary:
      "Force-feedback steering rig using an STM32F411, MATLAB/Simulink, and Unity 3D.",
    evidence: [],
    bench: {
      mode: "2d",
      imagePath: "",
      alt: "Driver-in-the-loop force-feedback steering rig visualization",
      caption: "2D visualization pending",
      telemetryLabel: "FFB / STEERING RIG",
    },
  },
  {
    id: "the-500-gram-bet",
    index: "04",
    title: "THE 500-GRAM BET",
    category: "VISUALS",
    stack: ["Three.js r128", "WebGL", "Python"],
    metrics: [
      { label: "Pipeline", value: "Deterministic WebGL Pipeline" },
    ],
    summary:
      "Deterministic WebGL pipeline project using Three.js r128 and Python.",
    evidence: [],
    bench: {
      mode: "2d",
      imagePath: "",
      alt: "THE 500-GRAM BET visualization",
      caption: "2D visualization pending",
      telemetryLabel: "DETERMINISTIC WEBGL PIPELINE",
    },
    cardImage: {
      src: "/projects/04-500-gram-bet.webp",
      alt: "NSGA-II multi-objective Pareto frontier balancing coil active mass, cold-crank margin, and temperature rise",
      sourceNote: "tvs/presentation/stills/det_visual_07.png",
    },
  },
];
