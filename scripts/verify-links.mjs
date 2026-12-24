import "./alias-register.mjs";
import { execFileSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import zlib from "node:zlib";

const root = process.cwd();
const online = process.argv.includes("--online");
const allowPendingA2 = process.argv.includes("--pre-a2");

const FORBIDDEN_PATTERNS = [
  { name: 'href="#"', regex: /href\s*=\s*["']#["']/g },
  { name: '"PENDING"', regex: /\bPENDING\b/g },
  { name: "contact@example.com", regex: /contact@example\.com/gi },
  { name: "STAND-IN GEOMETRY", regex: /STAND-IN GEOMETRY/gi },
];

const PHONE_PATTERNS = (process.env.BLOCKED_PHONE_FRAGMENTS ?? "")
  .split(",")
  .map((s) => s.trim())
  .filter(Boolean)
  .map((s) => new RegExp(s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"), "g"));

function walkFiles(dir, exts, out = []) {
  if (!fs.existsSync(dir)) return out;
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      walkFiles(full, exts, out);
    } else if (exts.some((ext) => entry.name.endsWith(ext))) {
      out.push(full);
    }
  }
  return out;
}

function extractPdfText(pdfPath) {
  try {
    return execFileSync(
      "uv",
      [
        "run",
        "--with",
        "pymupdf",
        "python3",
        "-c",
        "import sys, pymupdf; doc = pymupdf.open(sys.argv[1]); print('\\n'.join(p.get_text() for p in doc))",
        pdfPath,
      ],
      { encoding: "utf8", stdio: ["ignore", "pipe", "ignore"] },
    );
  } catch {
    const pdfBuffer = fs.readFileSync(pdfPath);
    const raw = pdfBuffer.toString("latin1");
    let collected = raw;
    const streamRegex = /stream\r?\n([\s\S]*?)\r?\nendstream/g;
    let match;
    while ((match = streamRegex.exec(raw)) !== null) {
      const chunk = Buffer.from(match[1], "latin1");
      try {
        collected += "\n" + zlib.inflateSync(chunk).toString("latin1");
      } catch {
        // ignore non-deflate or corrupted stream segments
      }
    }
    return collected.replace(/\\([0-7]{3})/g, (_, oct) =>
      String.fromCharCode(parseInt(oct, 8)),
    );
  }
}

async function runOnlineChecks(projectsMod) {
  const doi = "10.1016/j.applthermaleng.2026.133314";
  try {
    const res = await fetch(`https://api.crossref.org/works/${doi}`, {
      headers: { "User-Agent": "portfolio-verify/1.0" },
    });
    if (!res.ok) {
      console.warn(
        `verify-links --online: Crossref returned HTTP ${res.status} for ${doi} (warning only if Nov 2026 indexing lags)`,
      );
    } else {
      const json = await res.json();
      const work = json.message ?? {};
      const authors = work.author ?? [];
      const firstAuthor = authors[0]?.family ?? "";
      console.log(
        `verify-links --online: Crossref verified DOI ${doi} | title="${(work.title ?? [])[0] ?? ""}" | firstAuthor=${firstAuthor} | vol=${work.volume ?? ""} | art=${work["article-number"] ?? ""}`,
      );
    }
  } catch (err) {
    console.warn(`verify-links --online: Crossref check warning: ${err.message}`);
  }

  const repoUrls = new Set();
  const extractGithubRepo = (href) => {
    const m = /^https:\/\/github\.com\/([^/]+)\/([^/#?]+)/.exec(href ?? "");
    return m ? `${m[1]}/${m[2]}` : null;
  };
  for (const p of projectsMod.projects) {
    for (const ev of p.evidence) {
      const slug = extractGithubRepo(ev.href);
      if (slug) repoUrls.add(slug);
    }
  }
  for (const item of projectsMod.LEDGER_ITEMS) {
    const slug = extractGithubRepo(item.href);
    if (slug) repoUrls.add(slug);
  }

  let repoFailures = 0;
  for (const slug of repoUrls) {
    try {
      const repoRes = await fetch(`https://api.github.com/repos/${slug}`, {
        headers: {
          Accept: "application/vnd.github+json",
          "User-Agent": "portfolio-verify/1.0",
        },
      });
      if (repoRes.status === 403 && repoRes.headers.get("x-ratelimit-remaining") === "0") {
        // Fallback to github.com HTML + raw README when unauthenticated REST API quota is exhausted
        const htmlRes = await fetch(`https://github.com/${slug}`, { method: "HEAD" });
        if (!htmlRes.ok) {
          console.error(
            `verify-links --online: FAIL GitHub web check for ${slug} -> HTTP ${htmlRes.status}`,
          );
          repoFailures += 1;
          continue;
        }
        const rawReadme = await fetch(
          `https://raw.githubusercontent.com/${slug}/main/README.md`,
          { method: "HEAD" },
        );
        if (rawReadme.ok) {
          console.log(`verify-links --online: GitHub public + README OK (web fallback) -> ${slug}`);
        } else {
          console.warn(
            `verify-links --online: WARN public repo ${slug} has no root README.md (HTTP ${rawReadme.status})`,
          );
        }
        continue;
      }
      if (!repoRes.ok) {
        console.error(
          `verify-links --online: FAIL GitHub repo check for ${slug} -> HTTP ${repoRes.status}`,
        );
        repoFailures += 1;
        continue;
      }
      const repoData = await repoRes.json();
      if (repoData.private) {
        console.error(`verify-links --online: FAIL ${slug} is private`);
        repoFailures += 1;
        continue;
      }

      const readmeRes = await fetch(
        `https://api.github.com/repos/${slug}/readme`,
        {
          headers: {
            Accept: "application/vnd.github+json",
            "User-Agent": "portfolio-verify/1.0",
          },
        },
      );
      if (readmeRes.ok) {
        console.log(`verify-links --online: GitHub public + README OK -> ${slug}`);
      } else {
        console.warn(
          `verify-links --online: WARN public repo ${slug} has no root README.md (HTTP ${readmeRes.status})`,
        );
      }
    } catch (err) {
      console.error(
        `verify-links --online: FAIL GitHub fetch for ${slug}: ${err.message}`,
      );
      repoFailures += 1;
    }
  }
  if (repoFailures > 0) process.exit(1);
}

async function main() {
  const failures = [];

  // 1. Scan source files for forbidden strings
  const sourceFiles = [
    ...walkFiles(path.join(root, "app"), [".ts", ".tsx"]),
    ...walkFiles(path.join(root, "components"), [".ts", ".tsx"]),
    ...walkFiles(path.join(root, "lib"), [".ts", ".tsx"]),
    ...walkFiles(path.join(root, "data"), [".json"]),
  ];

  for (const file of sourceFiles) {
    const content = fs.readFileSync(file, "utf8");
    const rel = path.relative(root, file);
    for (const rule of FORBIDDEN_PATTERNS) {
      if (rule.regex.test(content)) {
        failures.push(`${rel}: forbidden pattern ${rule.name}`);
      }
      rule.regex.lastIndex = 0;
    }
    for (const p of PHONE_PATTERNS) {
      if (p.test(content)) {
        failures.push(`${rel}: phone fragment leaked in source`);
      }
      p.lastIndex = 0;
    }
  }

  // 2. Verify referenced public/ paths exist
  const projectsMod = await import(path.join(root, "lib", "projects.ts"));
  const siteMod = await import(path.join(root, "lib", "site.ts"));
  const publicDir = path.join(root, "public");

  const checkPublicAsset = (assetPath, label, optionalPreA2 = false) => {
    if (!assetPath) return;
    const diskPath = path.join(publicDir, assetPath.replace(/^\/+/, ""));
    if (!fs.existsSync(diskPath)) {
      if (optionalPreA2 && allowPendingA2) {
        console.warn(`verify-links (--pre-a2): pending asset ${assetPath} (${label})`);
      } else {
        failures.push(`Missing public asset: ${assetPath} (${label})`);
      }
    }
  };

  if (siteMod.siteConfig.resumePath) {
    checkPublicAsset(siteMod.siteConfig.resumePath, "siteConfig.resumePath");
  } else {
    failures.push("siteConfig.resumePath is null (expected /Resume.pdf after A1c)");
  }
  checkPublicAsset("/og-preview.png", "OpenGraph image");

  for (const p of projectsMod.projects) {
    if (p.cardImage?.src) checkPublicAsset(p.cardImage.src, `${p.id} cardImage`);
    for (const sec of p.secondaryImages ?? []) {
      checkPublicAsset(sec.src, `${p.id} secondaryImage`);
    }
    if (p.bench.mode === "2d" && p.bench.imagePath) {
      checkPublicAsset(p.bench.imagePath, `${p.id} bench.imagePath`);
    }
    if (p.bench.mode === "3d") {
      checkPublicAsset(p.bench.glbPath, `${p.id} glbPath`, true);
      checkPublicAsset(p.bench.posterPath, `${p.id} posterPath`, true);
      if (p.bench.mobilePosterPath) {
        checkPublicAsset(p.bench.mobilePosterPath, `${p.id} mobilePosterPath`, true);
      }
    }
  }

  // 3. Scan out/ HTML & public/Resume.pdf for raw mailto: or phone leaks
  const outHtmlFiles = walkFiles(path.join(root, "out"), [".html"]);
  for (const file of outHtmlFiles) {
    const html = fs.readFileSync(file, "utf8");
    const rel = path.relative(root, file);
    if (/mailto:/i.test(html)) {
      failures.push(`${rel}: raw mailto: found in static HTML`);
    }
    for (const p of PHONE_PATTERNS) {
      if (p.test(html)) {
        failures.push(`${rel}: phone fragment found in static HTML`);
      }
      p.lastIndex = 0;
    }
    for (const rule of FORBIDDEN_PATTERNS) {
      if (rule.regex.test(html)) {
        failures.push(`${rel}: forbidden pattern ${rule.name} in static HTML`);
      }
      rule.regex.lastIndex = 0;
    }
  }

  const resumePdfPath = path.join(publicDir, "Resume.pdf");
  if (fs.existsSync(resumePdfPath)) {
    const pdfContent = extractPdfText(resumePdfPath);
    for (const p of PHONE_PATTERNS) {
      if (p.test(pdfContent)) {
        failures.push("public/Resume.pdf: phone number fragment leaked in PDF");
      }
      p.lastIndex = 0;
    }
    if (!pdfContent.includes("puneethdshetty06@proton.me")) {
      failures.push("public/Resume.pdf: expected contact email missing from PDF");
    }
  }

  if (failures.length > 0) {
    console.error("verify-links: FAIL");
    for (const f of failures) console.error("  -", f);
    process.exit(1);
  }

  console.log(
    `verify-links: PASS (${sourceFiles.length} source files, ${outHtmlFiles.length} static HTML files, Resume.pdf checked)`,
  );

  if (online) {
    await runOnlineChecks(projectsMod);
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
