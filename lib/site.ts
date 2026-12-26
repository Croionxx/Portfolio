import facts from "@/data/facts.json";

const BASE_PATH = (process.env.NEXT_PUBLIC_BASE_PATH ?? "").replace(/\/+$/, "");

/** Prefix root-relative public/ paths for subpath deployments (e.g. GitHub Pages). */
export function assetPath(path: string): string {
  if (!path.startsWith("/") || path.startsWith("//") || !BASE_PATH) return path;
  if (path === BASE_PATH || path.startsWith(`${BASE_PATH}/`)) return path;
  return `${BASE_PATH}${path}`;
}

export type CompetitionResult = {
  event: string;
  rank: string;
};

// Gate 0: null in data/facts.json until FKDC 2026 vs 13th GKDC scorecards are verified.
export const COMPETITION_RESULTS: CompetitionResult[] | null =
  facts.competitionResults;

const [atePub, asmePub] = facts.publications;

export const siteConfig = {
  emailParts: facts.identity.emailParts as readonly string[],
  siteUrl: facts.identity.siteUrl,
  githubUrl: facts.identity.githubUrl,
  linkedinUrl: facts.identity.linkedinUrl,
  resumePath: "/Resume.pdf" as string | null,
  profile: {
    name: facts.identity.name,
    handle: facts.identity.handle,
    heroLead: `Published ${atePub.role} · ${atePub.venue}`,
    tagline: "Thermal CFD · EV Structures · Embedded Control",
    institution: "NIT CALICUT · IIT MADRAS",
    status: "OPEN FOR 2027 INTERNSHIPS",
    bio: `Dual-degree engineering undergraduate at ${facts.education.nitc.short} (B.Tech Mechanical '28, ${facts.education.nitc.cgpa}) and ${facts.education.iitm.short} (B.S. Electronic Systems, ${facts.education.iitm.cgpa}). Structures & Vehicle Integration Head at Team Unwired—working across battery thermal CFD & physics-constrained ML surrogates, EV chassis/FEA, and deterministic embedded control.`,
    credentials: [
      {
        label: "Education",
        value: `${facts.education.nitc.short} B.Tech (${facts.education.nitc.cgpa}) · ${facts.education.iitm.short} B.S. (${facts.education.iitm.cgpa})`,
      },
      {
        label: "Publications",
        value: `${atePub.role} · ${atePub.venue} (${atePub.date}) · ${asmePub.role} · ${asmePub.venue}`,
      },
      { label: "Leadership", value: "Structures & VI Head · Team Unwired" },
      {
        label: "Core Stack",
        value:
          "COMSOL · ANSYS Explicit · OpenFOAM · SolidWorks · STM32 · ESP32-C3",
      },
    ],
  },
} as const;
