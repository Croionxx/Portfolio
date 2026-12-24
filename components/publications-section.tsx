"use client";

import { useState } from "react";
import { PixelLed } from "@/components/pixel-micro-ui";
import { Reveal } from "@/components/reveal";
import facts from "@/data/facts.json";

type Publication = (typeof facts.publications)[number];

function buildBibtex(pub: Publication): string {
  const year = pub.date.match(/\d{4}/)?.[0] ?? "2026";
  const key = pub.id.replace(/[^a-z0-9]/gi, "_");
  const isJournal = Boolean("volume" in pub && pub.volume);

  if (isJournal) {
    const vol = "volume" in pub ? pub.volume : "";
    const art = "article" in pub ? pub.article : "";
    const doi = "doi" in pub ? pub.doi : "";
    return [
      `@article{shetty_${key},`,
      `  author  = {${pub.authors}},`,
      `  title   = {${pub.title}},`,
      `  journal = {${pub.venue}},`,
      vol ? `  volume  = {${vol}},` : null,
      art ? `  pages   = {${art}},` : null,
      `  year    = {${year}},`,
      doi ? `  doi     = {${doi}},` : null,
      `}`,
    ]
      .filter(Boolean)
      .join("\n");
  }

  return [
    `@inproceedings{shetty_${key},`,
    `  author    = {${pub.authors}},`,
    `  title     = {${pub.title}},`,
    `  booktitle = {${pub.venue}},`,
    `  year      = {${year}},`,
    `}`,
  ].join("\n");
}

function renderAuthors(authors: string) {
  const parts = authors.split(/(P\. D\. Shetty)/g);
  return parts.map((part, idx) =>
    part === "P. D. Shetty" ? (
      <strong key={idx} className="font-medium text-ink-primary">
        {part}
      </strong>
    ) : (
      <span key={idx}>{part}</span>
    ),
  );
}

export function PublicationsSection() {
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const handleCopyBibtex = async (pub: Publication) => {
    const bib = buildBibtex(pub);
    try {
      await navigator.clipboard?.writeText(bib);
      setCopiedId(pub.id);
      window.setTimeout(() => {
        setCopiedId((prev) => (prev === pub.id ? null : prev));
      }, 2000);
    } catch {
      // Clipboard unavailable in restricted context
    }
  };

  return (
    <section
      id="publications"
      aria-labelledby="publications-heading"
      className="border-t border-hairline bg-canvas px-5 py-16 md:px-8 md:py-24"
    >
      <div className="mx-auto max-w-[1440px]">
        <Reveal>
          <div className="flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
            <div>
              <p className="font-mono text-[11px] tracking-wider text-ink-muted">
                02 / PUBLICATIONS
              </p>
              <h2
                id="publications-heading"
                className="mt-2 text-2xl font-medium tracking-tight text-ink-primary md:text-3xl"
              >
                PEER-REVIEWED RESEARCH
              </h2>
            </div>
            <p className="font-mono text-[11px] tabular-nums text-ink-muted">
              {String(facts.publications.length).padStart(2, "0")} MANUSCRIPTS ·
              THERMAL CFD &amp; SMART ACTUATION
            </p>
          </div>
        </Reveal>

        <div className="mt-10 grid grid-cols-1 gap-6 lg:grid-cols-2">
          {facts.publications.map((pub, idx) => {
            const isPrimary = idx === 0;
            const hasDoi = "doi" in pub && Boolean(pub.doi);
            const hasUrl = "url" in pub && Boolean(pub.url);
            const copied = copiedId === pub.id;

            return (
              <Reveal key={pub.id} delayMs={idx * 80}>
                <article className="flex h-full flex-col justify-between rounded-card border border-hairline bg-surface p-6 transition-colors duration-150 ease-hairline hover:border-hairline-strong md:p-7">
                  <div>
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="inline-flex items-center gap-2 rounded-pill border border-hairline bg-canvas px-2.5 py-1 font-mono text-[10px] uppercase tracking-wider text-ink-primary">
                        <PixelLed tone={isPrimary ? "thermal" : "cobalt"} />
                        <span>
                          {pub.status} · {pub.role}
                        </span>
                      </span>
                      <span className="font-mono text-[11px] tabular-nums text-ink-muted">
                        {pub.date}
                      </span>
                    </div>

                    <h3 className="mt-4 text-lg font-medium leading-snug tracking-tight text-ink-primary md:text-xl">
                      {pub.title}
                    </h3>

                    <p className="mt-3 text-sm leading-6 text-ink-secondary">
                      {renderAuthors(pub.authors)}
                    </p>

                    <p className="mt-3 font-mono text-xs text-ink-secondary">
                      <span className="text-ink-primary">{pub.venue}</span>
                      {"volume" in pub && pub.volume ? ` · ${pub.volume}` : ""}
                      {"article" in pub && pub.article
                        ? ` · ${pub.article}`
                        : ""}
                    </p>
                  </div>

                  <div className="mt-6 flex flex-wrap items-center justify-between gap-3 border-t border-hairline pt-4">
                    <div className="flex flex-wrap items-center gap-3">
                      {hasUrl && hasDoi && (
                        <a
                          href={"url" in pub ? pub.url : "#"}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1.5 rounded-pill border border-cobalt bg-canvas px-3 py-1.5 font-mono text-[10px] text-ink-primary transition-colors duration-150 ease-hairline hover:bg-surface-elevated"
                        >
                          <span>DOI ↗</span>
                          <span className="hidden sm:inline text-ink-secondary">
                            {"doi" in pub ? pub.doi : ""}
                          </span>
                        </a>
                      )}

                      <button
                        type="button"
                        onClick={() => handleCopyBibtex(pub)}
                        className={`rounded-pill border px-3 py-1.5 font-mono text-[10px] transition-colors duration-150 ease-hairline ${
                          copied
                            ? "border-cobalt bg-canvas text-ink-primary"
                            : "border-hairline bg-canvas text-ink-secondary hover:border-hairline-strong hover:text-ink-primary"
                        }`}
                      >
                        {copied ? "Copied BibTeX" : "Copy BibTeX"}
                      </button>
                    </div>

                    <span className="font-mono text-[10px] tabular-nums text-ink-muted">
                      REF {String(idx + 1).padStart(2, "0")}
                    </span>
                  </div>
                </article>
              </Reveal>
            );
          })}
        </div>
      </div>
    </section>
  );
}
