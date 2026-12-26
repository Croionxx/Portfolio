"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { Search } from "lucide-react";
import { assetPath, siteConfig } from "@/lib/site";

export function TopNav({ onSearch }: { onSearch: () => void }) {
  const [overHero, setOverHero] = useState(true);

  useEffect(() => {
    const hero = document.getElementById("hero-section");
    if (!hero) return;
    const obs = new IntersectionObserver(
      ([entry]) => setOverHero(entry.isIntersecting),
      { threshold: 0.08 },
    );
    obs.observe(hero);
    return () => obs.disconnect();
  }, []);

  const linkClass = overHero
    ? "whitespace-nowrap font-mono text-xs text-[#a0a7b6] transition-colors duration-150 hover:text-white"
    : "whitespace-nowrap font-mono text-xs text-ink-secondary transition-colors duration-150 hover:text-ink-primary";

  return (
    <nav
      aria-label="Primary"
      className={`sticky top-0 z-30 h-14 transition-colors duration-200 ${
        overHero
          ? "border-b border-white/10 bg-[#0b0c0e]/90 text-[#f2f4f8] backdrop-blur-md"
          : "border-b-2 border-ink-primary bg-canvas/95 text-ink-primary backdrop-blur-md"
      }`}
    >
      <div className="mx-auto flex h-full max-w-[1440px] items-center justify-between gap-4 px-4 sm:px-5 md:px-8">
        <Link
          href="/"
          className="shrink-0 font-mono text-xs tracking-wider"
          aria-label="Puneeth portfolio home"
        >
          PUNEETH
        </Link>
        <div className="flex items-center gap-3.5 sm:gap-6">
          <a className={linkClass} href="#work">
            Work
          </a>
          <a className={`${linkClass} hidden sm:inline`} href="#research">
            Research
          </a>
          <a className={`${linkClass} hidden sm:inline`} href="#about">
            About
          </a>
          {siteConfig.resumePath && (
            <a
              className={`whitespace-nowrap rounded-pill border px-3 py-1 font-mono text-xs font-medium transition-colors duration-150 ${
                overHero
                  ? "border-white/30 text-white hover:border-white hover:bg-white/10"
                  : "border-ink-primary text-ink-primary hover:bg-surface"
              }`}
              href={assetPath(siteConfig.resumePath)}
              target="_blank"
              rel="noopener noreferrer"
            >
              Resume.pdf
            </a>
          )}
          <button
            type="button"
            onClick={onSearch}
            aria-label="Search portfolio (Cmd+K)"
            title="Search (⌘K)"
            className={`inline-flex items-center gap-1.5 rounded-pill border px-2.5 py-1 font-mono text-[11px] transition-colors duration-150 ${
              overHero
                ? "border-white/15 bg-white/5 text-[#a0a7b6] hover:border-white/40 hover:text-white"
                : "border-hairline bg-surface text-ink-secondary hover:border-ink-primary hover:text-ink-primary"
            }`}
          >
            <Search className="h-3.5 w-3.5" aria-hidden="true" />
            <span className="hidden sm:inline">⌘K</span>
          </button>
        </div>
      </div>
    </nav>
  );
}
