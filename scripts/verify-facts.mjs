import "./alias-register.mjs";
import fs from "node:fs";
import path from "node:path";

const root = process.cwd();
const factsPath = path.join(root, "data", "facts.json");
const cvPath =
  "/Users/mac/Documents/Resumes - Tailored LaTeX & PDF (Nov 2026)/cv.md";

function normalize(text) {
  return text
    .replace(/[−–—]/g, "-")
    .replace(/×/g, "x")
    .replace(/[µμ]/g, "u")
    .replace(/\s+/g, " ");
}

function collectStrings(obj, out = []) {
  if (typeof obj === "string") {
    out.push(obj);
  } else if (Array.isArray(obj)) {
    for (const item of obj) collectStrings(item, out);
  } else if (obj && typeof obj === "object") {
    for (const val of Object.values(obj)) collectStrings(val, out);
  }
  return out;
}

function extractNumbers(text) {
  const norm = normalize(text);
  const matches = [];
  const re = /(?:^|[\s(=<>[,])(-?\d+(?:\.\d+)?)|\d+(?:\.\d+)?/g;
  let m;
  while ((m = re.exec(norm)) !== null) {
    const token = m[1] ?? m[0];
    matches.push(token);
    if (token.startsWith("-")) matches.push(token.slice(1));
  }
  return matches;
}

async function main() {
  const facts = JSON.parse(fs.readFileSync(factsPath, "utf8"));

  // 1. Parity check: data/facts.json claims vs cv.md (when present on host)
  if (fs.existsSync(cvPath)) {
    const cvNorm = normalize(fs.readFileSync(cvPath, "utf8"));
    const requiredClaims = [
      facts.identity.name,
      facts.identity.handle,
      facts.education.nitc.cgpa,
      facts.education.iitm.cgpa,
      facts.publications[0].doi,
      facts.publications[0].volume,
      facts.publications[0].article,
      "ASME IMECE-India",
      "35 ms",
      "0.704",
      "0.692",
      "80.3%",
      "57/71",
      "0.761-0.830",
      "-0.009",
      "18%",
      "14-DOF",
      "15/15",
      "0.5 mm",
      "297 kg",
      "500 Hz",
      "0.98",
      "1000-2000 us",
      "5.2 ms/cycle",
      "<0.03%",
      "91",
      "40.1%",
      "320 g",
      "191.8 g",
      "5.57x",
      "-20",
      "350 RPM",
      "8.0 V",
      "4.5%",
      "0.979",
      "0.989",
    ];

    const missing = requiredClaims.filter(
      (claim) => !cvNorm.includes(normalize(claim)),
    );
    if (missing.length > 0) {
      console.error("verify-facts: claims missing from cv.md:", missing);
      process.exit(1);
    }
    console.log(
      `verify-facts: ${requiredClaims.length} core claims verified against cv.md`,
    );
  } else {
    console.warn("verify-facts: cv.md not present at host path; skipping cv.md parity");
  }

  // 2. Import projects.ts and site.ts (tsx or Node native TS) and whitelist numbers against facts.json
  const projectsMod = await import(path.join(root, "lib", "projects.ts"));
  const siteMod = await import(path.join(root, "lib", "site.ts"));

  const allowedNumbers = new Set();
  for (const s of collectStrings(facts)) {
    for (const n of extractNumbers(s)) {
      allowedNumbers.add(n);
      if (n.startsWith("-")) allowedNumbers.add(n.slice(1));
    }
  }
  // Structural/prose constants that are non-metric identifiers or domain standard names
  for (const structural of [
    "0",
    "01",
    "02",
    "03",
    "04",
    "05",
    "06",
    "1",
    "2",
    "3",
    "4",
    "5",
    "6",
    "7",
    "8",
    "10",
    "12",
    "28",
    "32",
    "2026",
    "2027",
    "308",
    "133314",
    "411",
    "6050",
    "360",
    "49999",
    "43",
    "64",
  ]) {
    allowedNumbers.add(structural);
  }

  const projectTextSegments = [];
  for (const project of projectsMod.projects) {
    projectTextSegments.push(
      project.title,
      project.summary,
      project.problem,
      project.architecture,
      project.verification,
      ...project.stack,
      ...project.metrics.flatMap((m) => [m.label, m.value]),
    );
  }
  for (const item of projectsMod.LEDGER_ITEMS) {
    projectTextSegments.push(item.title, item.status, item.metric, item.summary);
  }
  projectTextSegments.push(
    siteMod.siteConfig.profile.bio,
    ...siteMod.siteConfig.profile.credentials.flatMap((c) => [c.label, c.value]),
  );

  const unknownNumbers = new Set();
  for (const seg of projectTextSegments) {
    for (const num of extractNumbers(seg)) {
      if (!allowedNumbers.has(num)) {
        unknownNumbers.add(`${num} (in "${seg.slice(0, 72)}...")`);
      }
    }
  }

  if (unknownNumbers.size > 0) {
    console.error("verify-facts: unwhitelisted numeric tokens found:");
    for (const u of unknownNumbers) console.error("  -", u);
    process.exit(1);
  }

  console.log(
    `verify-facts: PASS (${projectsMod.projects.length} projects + ${projectsMod.LEDGER_ITEMS.length} ledger items verified against data/facts.json)`,
  );
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
