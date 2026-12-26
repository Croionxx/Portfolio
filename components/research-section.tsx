"use client";

import { useState, useSyncExternalStore } from "react";
import facts from "@/data/facts.json";
import { siteConfig } from "@/lib/site";

const TAKEAWAYS: Record<string, string> = {
  "ate-2026":
    "35 ms (~25,000×) cold-plate field prediction vs. 15–20 min COMSOL CHT solves (0.704 IoU · 0.692 SSIM · ρ = 0.761–0.830).",
  "asme-imece-india-2026":
    "Zero-power dual-axis Nitinol solar tracker (4.5% strain) modeled with a coupled MATLAB solar-thermal Brinson solver.",
};

function formatBibtex(p: (typeof facts.publications)[number]) {
  const key = p.id.replace(/[^a-z0-9]/gi, "");
  const year = p.date.match(/\d{4}/)?.[0] ?? "2026";
  const lines = [
    `@article{shetty${year}${key},`,
    `  author  = {${p.authors}},`,
    `  title   = {${p.title}},`,
    `  journal = {${p.venue}},`,
    p.volume ? `  volume  = {${p.volume}},` : null,
    p.article ? `  pages   = {${p.article}},` : null,
    `  year    = {${year}},`,
    p.doi ? `  doi     = {${p.doi}},` : null,
    `}`,
  ].filter(Boolean);
  return lines.join("\n");
}

const emptySubscribe = () => () => {};

function useIsMounted() {
  return useSyncExternalStore(
    emptySubscribe,
    () => true,
    () => false,
  );
}

export function ResearchSection() {
  const [copiedKey, setCopiedKey] = useState("");
  const mounted = useIsMounted();
  const contactEmail = mounted ? siteConfig.emailParts.join("@") : "";

  const copyText = (key: string, text: string) => {
    navigator.clipboard?.writeText(text).then(
      () => {
        setCopiedKey(key);
        window.setTimeout(() => setCopiedKey(""), 2000);
      },
      () => {},
    );
  };

  return (
    <section
      id="research"
      aria-labelledby="research-heading"
      className="bg-[#2b3cff] px-5 py-16 text-white [--color-hairline:#ffffff55] [--color-ink-primary:#ffffff] [--color-ink-secondary:#e3e6ff] md:px-8 md:py-24"
    >
      <div className="mx-auto max-w-[1440px]">
        <p className="font-mono text-[11px] tracking-wider text-ink-secondary">
          PEER-REVIEWED PUBLICATIONS
        </p>
        <h2
          id="research-heading"
          className="mt-2 text-4xl font-extrabold md:text-7xl"
        >
          Published research
        </h2>

        <ol className="mt-10 border-t-2 border-ink-primary">
          {facts.publications.map((p) => {
            const ieee = [
              p.authors,
              `"${p.title}"`,
              p.venue,
              p.volume,
              p.article,
              p.date,
              p.doi && `doi:${p.doi}`,
            ]
              .filter(Boolean)
              .join(", ");
            const bibtex = formatBibtex(p);

            return (
              <li
                key={p.id}
                className="grid gap-4 border-b border-hairline py-8 md:grid-cols-12"
              >
                <div className="font-mono text-xs md:col-span-3">
                  <p className="font-semibold uppercase tracking-wider">
                    {p.status} · {p.date}
                  </p>
                  <p className="mt-1 text-ink-secondary">{p.role}</p>
                </div>

                <div className="md:col-span-9">
                  <h3 className="max-w-3xl text-xl font-semibold leading-snug md:text-2xl">
                    {p.title}
                  </h3>
                  <p className="mt-2 text-sm text-ink-secondary">
                    {p.authors}. {p.venue}
                    {p.volume ? `, ${p.volume}` : ""}
                    {p.article ? `, ${p.article}` : ""}.
                  </p>

                  {TAKEAWAYS[p.id] && (
                    <p className="mt-3 max-w-2xl rounded-lg border border-white/20 bg-white/10 px-3.5 py-2 font-mono text-xs leading-5 text-white">
                      {TAKEAWAYS[p.id]}
                    </p>
                  )}

                  <div className="mt-4 flex flex-wrap items-center gap-4 font-mono text-xs">
                    {p.url ? (
                      <a
                        href={p.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="rounded-pill bg-white px-4 py-1.5 font-medium text-[#141033] transition-opacity hover:opacity-90"
                      >
                        Open paper (DOI) ↗
                      </a>
                    ) : contactEmail ? (
                      <a
                        href={`mailto:${contactEmail}?subject=${encodeURIComponent(`Preprint request: ${p.title}`)}`}
                        className="rounded-pill bg-white px-4 py-1.5 font-medium text-[#141033] transition-opacity hover:opacity-90"
                      >
                        Request preprint ↗
                      </a>
                    ) : (
                      <span className="rounded-pill bg-white/80 px-4 py-1.5 font-medium text-[#141033]">
                        Request preprint
                      </span>
                    )}

                    <button
                      type="button"
                      className="rounded-pill border border-white/40 px-3.5 py-1.5 transition-colors hover:border-white"
                      onClick={() => copyText(`${p.id}-bib`, bibtex)}
                    >
                      {copiedKey === `${p.id}-bib` ? "BibTeX copied" : "Copy BibTeX"}
                    </button>

                    <button
                      type="button"
                      className="underline underline-offset-4 hover:text-ink-secondary"
                      onClick={() => copyText(`${p.id}-ieee`, ieee)}
                    >
                      {copiedKey === `${p.id}-ieee` ? "IEEE copied" : "Copy IEEE"}
                    </button>
                  </div>
                </div>
              </li>
            );
          })}
        </ol>
      </div>
    </section>
  );
}
