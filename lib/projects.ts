import facts from "@/data/facts.json";

export type ProjectCategory =
  | "THERMAL / CFD"
  | "CHASSIS & CAD"
  | "EMBEDDED & CONTROL"
  | "SCI-COMPUTING";

export type FilterCategory = "ALL" | ProjectCategory;

export type BenchMedia =
  | {
      mode: "3d";
      glbPath: string;
      posterPath: string;
      mobilePosterPath?: string;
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
};

export type CardImage = {
  src: string;
  alt: string;
  caption?: string;
  sourceNote: string;
};

export type ProjectEntry = {
  id: string;
  index: "01" | "02" | "03" | "04" | "05" | "06";
  title: string;
  category: ProjectCategory;
  stack: string[];
  metrics: {
    label: string;
    value: string;
    accent?: "thermal" | "default";
  }[];
  summary: string;
  problem: string;
  architecture: string;
  verification: string;
  evidence: EvidenceLink[];
  bench: BenchMedia;
  cardImage?: CardImage;
  secondaryImages?: CardImage[];
  isDefaultHero?: boolean;
};

export type LedgerItem = {
  id: string;
  title: string;
  status: string;
  metric: string;
  summary: string;
  href?: string;
};

const p1 = facts.projects["01"].metrics;
const p2 = facts.projects["02"].metrics;
const p3 = facts.projects["03"].metrics;
const p4 = facts.projects["04"].metrics;
const p5 = facts.projects["05"].metrics;
const p6 = facts.projects["06"].metrics;
const [atePub] = facts.publications;

export const projects: ProjectEntry[] = [
  {
    id: facts.projects["01"].id,
    index: "01",
    title: facts.projects["01"].title,
    category: "THERMAL / CFD",
    stack: ["COMSOL CHT", "PyTorch FiLM U-Net", "Ridge", "Brinkman SIMP"],
    metrics: [
      { label: "Surrogate", value: `${p1.inferenceMs} (${p1.speedup})` },
      { label: "Field Fidelity", value: `${p1.iou} IoU · ${p1.ssim} SSIM` },
      {
        label: "Validity / Rank",
        value: `${p1.validPathsPct} · ρ = ${p1.spearmanRho}`,
      },
      {
        label: "Explicit Limit",
        value: `ΔP R² = ${p1.deltaPR2} (COMSOL kept)`,
        accent: "thermal",
      },
    ],
    summary: `Published First Author in ${atePub.venue} (${atePub.volume}, ${atePub.article}, ${atePub.date}). Two-stage FiLM-conditioned U-Net cGAN and Ridge surrogate generating ${p1.gridResolution} [θ, T, p] fields in ${p1.inferenceMs} (${p1.speedup} over ${p1.baselineCfd} COMSOL CHT solves).`,
    problem: `Steady laminar Conjugate Heat Transfer (${p1.reynoldsMax}, Brinkman SIMP topology optimization) for liquid-cooled aluminum Li-ion cold plates takes ${p1.baselineCfd} per COMSOL solve, constraining early design exploration.`,
    architecture: `FiLM-conditioned U-Net cGAN (bilinear upsampling, coordinate channels, TV regularization) generates ${p1.gridResolution} [θ, T, p] fields in ${p1.inferenceMs}; a Stage-2 Ridge ranker (${p1.ridgeInference}) over ${p1.ridgeFeatures} physics-encoded features (including 1/V_in) screens ${p1.screenedCandidates} candidates in ${p1.screenTime}.`,
    verification: `Geometry-grouped ${p1.cvFolds} (${p1.cvSeeds} seeds): ${p1.iou} topology IoU, ${p1.ssim} temperature SSIM, ${p1.validPathsPct} connected fluid-path validity (${p1.validPathsRatio} unseen holdouts; ${p1.disconnectedPct} disconnected filtered prior to eval), and Spearman ρ = ${p1.spearmanRho} (R² = ${p1.ridgeR2}). Explicitly documented ΔP failure (R² = ${p1.deltaPR2}) to keep full COMSOL CFD verification in the loop for top ${p1.topComsolVerify} candidates.`,
    evidence: [
      {
        label: `${atePub.venue} · doi:${atePub.doi}`,
        href: atePub.url ?? "",
      },
    ],
    bench: {
      mode: "2d",
      imagePath: "/projects/01-btms-comsol.webp",
      alt: "COMSOL conjugate heat transfer temperature contour of a generated liquid-cooled battery cold plate topology",
      caption:
        "COMSOL 3D CHT temperature field verifying a cGAN-generated cold plate candidate",
      telemetryLabel: "BTMS / TWO-STAGE CGAN-RIDGE",
    },
    cardImage: {
      src: "/projects/01-btms-comsol.webp",
      alt: "COMSOL conjugate heat transfer temperature contour of a liquid-cooled battery cold plate topology",
      caption: "COMSOL 3D CHT temperature contour verifying a cGAN-generated cold plate",
      sourceNote: "evtol-cGAN-optimizer-main/step_files/CFD_sims/138_T.png",
    },
    secondaryImages: [
      {
        src: "/projects/01-btms-surrogate.webp",
        alt: "Generated 3-channel topology, temperature, and pressure fields from the FiLM-conditioned cGAN",
        caption: "cGAN 3-channel [θ, T, p] output: fluid topology, temperature, and pressure fields",
        sourceNote: "evtol-cGAN-optimizer-main/cad_export/fields/0089_fields.png",
      },
      {
        src: "/projects/01-btms-validation.webp",
        alt: "Stage-2 Ridge regression validation parity plots for Tmax, Tmean, SMTD, and pressure drop",
        caption: "Stage-2 Ridge parity plots (Tmax, Tmean, SMTD) and explicit ΔP failure limit",
        sourceNote: "evtol-cGAN-optimizer-main/paper_plots_256/stage2_predictions_with_ci.png",
      },
    ],
  },
  {
    id: facts.projects["02"].id,
    index: "02",
    title: facts.projects["02"].title,
    category: "CHASSIS & CAD",
    stack: ["SolidWorks", "ANSYS Explicit", "MATLAB/Simscape", p2.fatigueStandard],
    metrics: [
      {
        label: "Crash FEA",
        value: `${p2.crashSims} sims · ${p2.stressReduction} stress`,
      },
      {
        label: "Vehicle Model",
        value: `${p2.dof} · ${p2.passingTests} tests`,
      },
      {
        label: "Fabrication",
        value: `${p2.tolerance} · ${p2.fabricatedParts} parts`,
      },
      { label: "ATVC Baja", value: `${p2.atvcMass} · ${p2.pmsmPower}` },
    ],
    summary: `Structures & Vehicle Integration across ${p2.totalTeam} Team Unwired engineers (${p2.chassisTeam} chassis, ${p2.powertrainTeam} powertrain): dead-spindle hub/axle CAD, ${p2.crashSims} ANSYS Explicit crash sims (${p2.stressReduction} peak von Mises), and ${p2.dof} Simscape kinematics.`,
    problem: `Integrate structural safety, suspension kinematics, and carryover packaging bounds (rims, hubs, ${p2.gearboxRatio} locked rear gearbox, U-joint halfshafts, steering rack) across an EV kart and ${p2.atvcMass} ATVC electric Baja ATV (${p2.pmsmPower} PMSM, ${p2.batteryPack} NMC) prior to chassis CAD freeze.`,
    architecture: `Dead-spindle rear hub and hollow axle assembly paired with a MATLAB quasi-static lap-time simulator, Simscape Multibody double-wishbone/halfshaft articulation mapper, programmatic ${p2.dof} vehicle-dynamics model (baja_l0_bicycle.slx), and automated ${p2.fatigueStandard} rainflow fatigue counting.`,
    verification: `${p2.crashSims} ANSYS Explicit Dynamics spaceframe crash simulations pinpointed ${p2.weldNodes} critical weld nodes and reduced peak von Mises stress by 18% vs. baseline; ${p2.passingTests} passing acceptance tests on the vehicle-dynamics pipeline; ${p2.fabricatedParts} structural and tubular chassis parts fabricated and inspected to ${p2.tolerance} tolerance.`,
    evidence: [],
    bench: {
      mode: "3d",
      glbPath: "/models/dead-spindle-hub.glb",
      posterPath: "/posters/dead-spindle-hub-landscape.webp",
      mobilePosterPath: "/posters/dead-spindle-hub-portrait.webp",
      triangleBudget: 49_999,
      defaultExplode: 0,
      partCount: 15,
    },
    cardImage: {
      src: "/projects/02-ebaja-chassis-cad.webp",
      alt: "Team Unwired E-Baja ATV tubular spaceframe chassis and suspension assembly SolidWorks CAD render",
      caption: "Team Unwired E-Baja tubular spaceframe chassis and suspension CAD assembly",
      sourceNote: "ArtCraft/Agents/FigCraft/assets/cad_atvc_front.png",
    },
    secondaryImages: [
      {
        src: "/projects/02-chassis-fea-torsion.webp",
        alt: "ANSYS structural torsion deformation FEA contour across the tubular spaceframe chassis",
        caption: "ANSYS diagonal torsion FEA across the tubular spaceframe chassis",
        sourceNote: "ArtCraft/Agents/FigCraft/assets/fea_torsion.jpg",
      },
      {
        src: "/projects/02-dead-spindle-hub.webp",
        alt: "EV kart rear axle, 4-bolt wheel hubs, brake rotor, and 43T sprocket SolidWorks CAD render",
        caption: "EV kart dead-spindle rear axle, 4-bolt hubs, brake rotor, and sprocket CAD",
        sourceNote: "Axle/figures/axle_render.jpg",
      },
    ],
    isDefaultHero: true,
  },
  {
    id: facts.projects["03"].id,
    index: "03",
    title: facts.projects["03"].title,
    category: "EMBEDDED & CONTROL",
    stack: ["Embedded C++", "ESP32-C3", "MPU6050", "BLHeli_S"],
    metrics: [
      { label: "Control Loop", value: p3.loopHz },
      { label: "Sensor Fusion", value: `MPU6050 · ${p3.imuFilter}` },
      { label: "ESC Output", value: p3.pwmRange },
    ],
    summary: `Dependency-free C++ flight-controller firmware executing a single-loop hardware-timer-driven ${p3.loopHz} cascade PID controller without user RTOS tasks.`,
    problem: `Guarantee deterministic attitude estimation and motor mixing timing on a single-core ESP32-C3 microcontroller without RTOS scheduling jitter.`,
    architecture: `Hardware-timer ${p3.loopHz} loop fusing MPU6050 IMU samples via complementary filter (${p3.imuFilter}), outer angle-P to inner rate-PID cascade across ANGLE and ACRO modes, ${p3.pwmRange} PWM mixing for a 4-in-1 BLHeli_S ${p3.escRating} ESC, Wi-Fi AP UDP joystick link, ${p3.telemetryHz} telemetry, and arm/disarm fail-safe logic.`,
    verification: `Hardware-timer ${p3.loopHz} loop timing, ANGLE/ACRO mode transitions, and arm/disarm fail-safe state machine implemented and published on GitHub.`,
    evidence: [
      {
        label: "GitHub · Croionxx/Esp32-Mini-Drone",
        href: "https://github.com/Croionxx/Esp32-Mini-Drone",
      },
    ],
    bench: {
      mode: "2d",
      imagePath: "",
      alt: "ESP32-C3 deterministic flight controller schematic plate",
      caption: "Firmware architecture schematic",
      telemetryLabel: "ESP32-C3 / 500 HZ CASCADE PID",
    },
  },
  {
    id: facts.projects["04"].id,
    index: "04",
    title: facts.projects["04"].title,
    category: "SCI-COMPUTING",
    stack: ["Python", "SciPy Radau", "NSGA-II", `${p4.domains}-Domain ODE`],
    metrics: [
      { label: "Solver", value: `${p4.cycleTime} (Radau)` },
      { label: "Verification", value: `${p4.energyResidual} · ${p4.passingTests} tests` },
      {
        label: "Mass Cut",
        value: `${p4.massReduction} (${p4.baselineMass} → ${p4.optimizedMass})`,
      },
      {
        label: "Cold Crank",
        value: `${p4.coldCrankMargin} (${p4.coldCrankTemp})`,
        accent: "thermal",
      },
    ],
    summary: `Coupled ${p4.domains}-domain Python spark-ignition simulator (${p4.cycleTime} via SciPy Radau, ${p4.energyResidual} energy residual, ${p4.passingTests} passing tests) with NSGA-II downsizing coil mass by ${p4.massReduction} (${p4.baselineMass} → ${p4.optimizedMass}) at ${p4.coldCrankMargin} cold-crank margin.`,
    problem: `Reduce ignition coil assembly mass without sacrificing arc ignition energy margin under worst-case cold-crank conditions (${p4.coldCrankTemp}, ${p4.coldCrankRpm}, ${p4.coldCrankVolt}).`,
    architecture: `Coupled ${p4.domains}-domain ODE solver (primary IGBT/clamp driver, Froelich non-linear core saturation, secondary flyback, Mayr dynamic arc/glow plasma discharge, and in-cylinder thermofluids) solved via SciPy Radau (${p4.cycleTime}) inside an NSGA-II multi-objective optimizer.`,
    verification: `Achieved ${p4.energyResidual} energy-balance residual across ${p4.passingTests} passing tests; Pareto knee projects ${p4.massReduction} mass cut (${p4.baselineMass} to ${p4.optimizedMass}) while maintaining ${p4.coldCrankMargin} cold-crank margin. In-silico digital twin projections pending hardware coil dynamometer build.`,
    evidence: [],
    bench: {
      mode: "2d",
      imagePath: "/projects/04-ignition-coil.webp",
      alt: "Optimized M19 silicon-steel spark ignition coil cutaway schematic showing primary/secondary windings and breakdown margin",
      caption: "Optimized M19 silicon-steel ignition coil architecture (25.54 kV breakdown, 5.57×–5.88× MIE margin)",
      telemetryLabel: "IGNITION TWIN / COIL ARCHITECTURE",
    },
    cardImage: {
      src: "/projects/04-ignition-coil.webp",
      alt: "Optimized M19 silicon-steel spark ignition coil cutaway schematic with winding ratios and cold-crank energy metrics",
      caption: "Optimized M19 silicon-steel ignition coil cross-section & breakdown margin",
      sourceNote: "tvs/presentation/stills/visual_s1_coil.png",
    },
    secondaryImages: [
      {
        src: "/projects/04-ignition-magnetics.webp",
        alt: "Froelich non-linear core magnetization B(i_p) and differential inductance L_p(i) curves",
        caption: "Froelich non-linear core saturation B(i) and differential inductance L(i)",
        sourceNote: "tvs/presentation/stills/visual_s3_saturation.png",
      },
      {
        src: "/projects/04-ignition-pareto.webp",
        alt: "3D NSGA-II Pareto frontier balancing coil active mass, cold-crank MIE margin, and temperature rise",
        caption: "3D NSGA-II Pareto frontier: active mass vs. cold-crank margin & ΔT",
        sourceNote: "tvs/presentation/stills/visual_s5_pareto.png",
      },
    ],
  },
  {
    id: facts.projects["05"].id,
    index: "05",
    title: facts.projects["05"].title,
    category: "SCI-COMPUTING",
    stack: ["C + OpenMP", "Python", "Makefile", "SH-WFS"],
    metrics: [
      { label: "Pipeline", value: `${p5.stages} C + OpenMP` },
      { label: "Centroiding", value: p5.kernels },
      { label: "Event", value: p5.event },
    ],
    summary: `Reproducible ${p5.stages} optical turbulence characterization pipeline combining multi-threaded C + OpenMP centroiding kernels (${p5.kernels}) with Python synthetic wavefront generation and microlens slope reconstruction.`,
    problem: `Extract sub-aperture spot centroids and wavefront slopes rapidly and reproducibly from noisy Shack-Hartmann sensor frames under atmospheric turbulence.`,
    architecture: `Makefile-managed multi-threaded C + OpenMP kernels implementing Center-of-Gravity, Thresholded-CoG, and Windowed-CoG centroiding, coupled with Python synthetic wavefront generation and microlens-array slope reconstruction.`,
    verification: `End-to-end 4-stage pipeline validated on synthetic turbulent wavefront frames and released publicly for ${p5.event}.`,
    evidence: [
      {
        label: "GitHub · Croionxx/Wavefront-construction",
        href: "https://github.com/Croionxx/Wavefront-construction",
      },
    ],
    bench: {
      mode: "2d",
      imagePath: "/projects/05-shwfs-centroid.webp",
      alt: "Shack-Hartmann sub-aperture centroid displacement map for Frame 50",
      caption: "Sub-aperture centroid displacements (Frame 50)",
      telemetryLabel: "SH-WFS / C + OPENMP PIPELINE",
    },
    cardImage: {
      src: "/projects/05-shwfs-centroid.webp",
      alt: "Shack-Hartmann wavefront sensor centroid displacement map across sub-apertures",
      caption: "Shack-Hartmann sub-aperture centroid displacements (Frame 50)",
      sourceNote: "github.com/Croionxx/Wavefront-construction/outputs/plots/centroid_map.png",
    },
  },
  {
    id: facts.projects["06"].id,
    index: "06",
    title: facts.projects["06"].title,
    category: "EMBEDDED & CONTROL",
    stack: ["C++ Firmware", "MATLAB Sizing", "Fusion 360 STEP", "KiCad"],
    metrics: [
      { label: "Actuation", value: p6.actuation },
      { label: "Drivetrain", value: p6.transmission },
      { label: "Scope", value: `Project Motion ${p6.event}` },
    ],
    summary: `Wearable torque-limited BLDC drivetrain and polycentric linkage for post-operative knee extension deficit, integrating MATLAB sizing, C++ safety firmware, circuit schematics, and a Fusion 360 STEP assembly.`,
    problem: `Deliver controlled assistive extension torque to a post-operative knee joint while enforcing mechanical and firmware safety bounds against over-torque.`,
    architecture: `BLDC motor coupled to a COTS reduction gearbox, mechanical torque limiter, manual safety release, and polycentric linkage; supported by MATLAB kinematic sizing, C++ joint-angle/safety firmware, circuit schematics, and full STEP CAD.`,
    verification: `Kinematic sizing scripts, safety control firmware, schematics, and STEP assembly published for Project Motion ${p6.event}; bench/clinical human trials out of scope for prototype.`,
    evidence: [
      {
        label: "GitHub · Croionxx/Leg_prosthetic",
        href: "https://github.com/Croionxx/Leg_prosthetic",
      },
    ],
    bench: {
      mode: "2d",
      imagePath: "/projects/06-knee-brace-cad.webp",
      alt: "Fusion 360 isometric CAD assembly of actuated post-operative knee brace",
      caption: "BLDC actuator, gearbox, and polycentric linkage CAD assembly",
      telemetryLabel: "PS04 / TORQUE-LIMITED BRACE",
    },
    cardImage: {
      src: "/projects/06-knee-brace-cad.webp",
      alt: "Fusion 360 isometric CAD render of the actuated post-operative knee brace with BLDC drive and cuffs",
      caption: "BLDC actuator, gearbox, and polycentric 4-bar linkage CAD assembly",
      sourceNote: "github.com/Croionxx/Leg_prosthetic/artifacts/images/cad_iso_top_right.png",
    },
    secondaryImages: [
      {
        src: "/projects/06-knee-brace-kinematics.webp",
        alt: "Four-bar polycentric linkage ICR J-curve, transmission angle, and structural safety factor plots",
        caption: "Polycentric four-bar ICR J-curve & structural safety factors",
        sourceNote: "github.com/Croionxx/Leg_prosthetic/kinematics/artifacts/fourbar_kinematics_curves.png",
      },
    ],
  },
];

const l = facts.ledger;

export const LEDGER_ITEMS: LedgerItem[] = [
  {
    id: "sma-solar-tracker",
    title: l.smaTracker.title,
    status: l.smaTracker.status,
    metric: l.smaTracker.metric,
    summary:
      "Zero-power dual-axis Nitinol tracker modeled with coupled MATLAB solar-thermal Brinson constitutive solver.",
  },
  {
    id: "solidworks-addin",
    title: l.solidworksAddin.title,
    status: l.solidworksAddin.status,
    metric: l.solidworksAddin.metric,
    summary:
      "Traverses assembly trees, stamps TubeNumber properties, and exports tube cut lists, BOMs (.xlsx), and bend sheets (.pdf).",
    href: l.solidworksAddin.repo,
  },
  {
    id: "stm32-nixie-clock",
    title: l.stm32Nixie.title,
    status: l.stm32Nixie.status,
    metric: l.stm32Nixie.metric,
    summary:
      "Interrupt-driven PCF8563 I2C RTC firmware and discrete MC34063 high-voltage boost converter driving 12 IN-3 nixie tubes.",
  },
  {
    id: "megacasting-ihtc",
    title: l.megacasting.title,
    status: l.megacasting.status,
    metric: l.megacasting.metric,
    summary:
      "1-D explicit FTCS die-wall simulator + ANNR/NARX inverse IHTC models and Streamlit closed-loop supervisory dashboard.",
    href: l.megacasting.repo,
  },
  {
    id: "ffsc-rocket-cea",
    title: l.ffscRocket.title,
    status: l.ffscRocket.status,
    metric: l.ffscRocket.metric,
    summary:
      "Coupled shifting-equilibrium NASA CEA properties with 1-D isentropic nozzle flow mapping Isp, C*, and Cf.",
    href: l.ffscRocket.repo,
  },
  {
    id: "dil-ffb-rig",
    title: l.dilFfbRig.title,
    status: l.dilFfbRig.status,
    metric: l.dilFfbRig.metric,
    summary:
      "Proposed driver-in-the-loop force-feedback steering testbed bridging Simulink vehicle dynamics and hardware actuation.",
  },
];
