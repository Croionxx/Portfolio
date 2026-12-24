"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { PixelLed } from "@/components/pixel-micro-ui";
import { siteConfig } from "@/lib/site";

type ActiveSection = "hero" | "work" | "publications" | "about";

type TopNavProps = {
  onOpenCommandPalette: () => void;
};

const NAV_ITEMS: { id: Exclude<ActiveSection, "hero">; index: string; label: string; href: string }[] = [
  { id: "work", index: "01", label: "Work", href: "#work" },
  { id: "publications", index: "02", label: "Publications", href: "#publications" },
  { id: "about", index: "03", label: "About", href: "#about" },
];

export function TopNav({ onOpenCommandPalette }: TopNavProps) {
  const progressBarRef = useRef<HTMLDivElement>(null);
  const [activeSection, setActiveSection] = useState<ActiveSection>("hero");

  useEffect(() => {
    let rafId = 0;

    const updateScroll = () => {
      rafId = 0;
      const doc = document.documentElement;
      const scrollable = doc.scrollHeight - window.innerHeight;
      const progress =
        scrollable > 0 ? Math.min(1, Math.max(0, window.scrollY / scrollable)) : 0;
      if (progressBarRef.current) {
        progressBarRef.current.style.transform = `scaleX(${progress.toFixed(4)})`;
      }

      const aboutEl = document.getElementById("about");
      const pubEl = document.getElementById("publications");
      const workEl = document.getElementById("work");
      const probeY = window.scrollY + window.innerHeight * 0.35;

      if (aboutEl && probeY >= aboutEl.offsetTop) {
        setActiveSection("about");
      } else if (pubEl && probeY >= pubEl.offsetTop) {
        setActiveSection("publications");
      } else if (workEl && probeY >= workEl.offsetTop) {
        setActiveSection("work");
      } else {
        setActiveSection("hero");
      }
    };

    const onScroll = () => {
      if (rafId === 0) {
        rafId = window.requestAnimationFrame(updateScroll);
      }
    };

    updateScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll);
    return () => {
      if (rafId !== 0) window.cancelAnimationFrame(rafId);
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
    };
  }, []);

  const externalLinkClass =
    "whitespace-nowrap font-mono text-xs text-ink-secondary transition-colors duration-150 ease-hairline hover:text-ink-primary";

  return (
    <nav
      aria-label="Primary"
      className="sticky top-0 z-30 h-14 border-b border-hairline bg-canvas/95 backdrop-blur-sm"
    >
      <div className="mx-auto flex h-full max-w-[1440px] items-center justify-between gap-3 px-4 sm:px-5 md:px-8">
        <div className="flex items-center gap-3">
          <Link
            href="/"
            className="inline-flex shrink-0 items-center gap-2 font-mono text-xs tracking-wider text-ink-primary transition-colors duration-150 hover:text-ink-secondary"
            aria-label="Puneeth portfolio home"
          >
            <PixelLed tone="cobalt" />
            <span>PUNEETH</span>
          </Link>
          <span className="hidden border-l border-hairline pl-3 font-mono text-[10px] tracking-wider text-ink-muted lg:inline">
            MONOGRAPH · REV 2026
          </span>
        </div>

        <div className="flex items-center gap-3 sm:gap-5">
          {NAV_ITEMS.map((item) => {
            const isActive = activeSection === item.id;
            return (
              <a
                key={item.id}
                href={item.href}
                aria-current={isActive ? "location" : undefined}
                className={`group inline-flex items-center gap-1.5 whitespace-nowrap font-mono text-xs transition-colors duration-150 ease-hairline ${
                  isActive
                    ? "text-ink-primary"
                    : "text-ink-secondary hover:text-ink-primary"
                }`}
              >
                <span
                  className={`hidden text-[10px] tabular-nums sm:inline ${
                    isActive ? "text-cobalt" : "text-ink-muted"
                  }`}
                >
                  {item.index}
                </span>
                <span>{item.label}</span>
              </a>
            );
          })}

          {siteConfig.resumePath && (
            <a
              className={`${externalLinkClass} hidden sm:inline`}
              href={siteConfig.resumePath}
              target="_blank"
              rel="noopener noreferrer"
            >
              Resume.pdf
            </a>
          )}

          <a
            className={`${externalLinkClass} hidden md:inline`}
            href={siteConfig.githubUrl}
            target="_blank"
            rel="noopener noreferrer"
          >
            GitHub
          </a>

          <button
            type="button"
            onClick={onOpenCommandPalette}
            aria-label="Open command palette"
            className="inline-flex items-center gap-1.5 rounded-pill border border-hairline bg-surface px-2.5 py-1 font-mono text-[10px] text-ink-secondary transition-colors duration-150 ease-hairline hover:border-cobalt hover:text-ink-primary"
          >
            <span className="hidden sm:inline">CMD</span>
            <kbd className="font-mono text-[10px] text-ink-primary">⌘K</kbd>
          </button>
        </div>
      </div>

      {/* 1px GPU-composited scroll progress rail */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 bottom-0 h-px bg-transparent"
      >
        <div
          ref={progressBarRef}
          style={{ transform: "scaleX(0)", transformOrigin: "0% 50%" }}
          className="h-full w-full bg-cobalt"
        />
      </div>
    </nav>
  );
}
