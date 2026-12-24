"use client";

import Link from "next/link";
import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import { siteConfig } from "@/lib/site";

type CopyState = "idle" | "copied" | "unavailable";

const emptySubscribe = () => () => {};

function useIsMounted() {
  return useSyncExternalStore(
    emptySubscribe,
    () => true,
    () => false,
  );
}

function fallbackCopy(text: string) {
  let textarea: HTMLTextAreaElement | null = null;
  try {
    textarea = document.createElement("textarea");
    textarea.value = text;
    textarea.setAttribute("readonly", "");
    textarea.style.position = "fixed";
    textarea.style.opacity = "0";
    document.body.appendChild(textarea);
    textarea.select();
    return document.execCommand("copy");
  } catch {
    return false;
  } finally {
    textarea?.remove();
  }
}

type SiteFooterProps = {
  onOpenCommandPalette?: () => void;
};

export function SiteFooter({ onOpenCommandPalette }: SiteFooterProps) {
  const mounted = useIsMounted();
  const assembledEmail = mounted ? siteConfig.emailParts.join("@") : null;
  const [copyState, setCopyState] = useState<CopyState>("idle");
  const resetTimerRef = useRef<number | null>(null);

  useEffect(
    () => () => {
      if (resetTimerRef.current !== null) {
        window.clearTimeout(resetTimerRef.current);
      }
    },
    [],
  );

  const copyEmail = async () => {
    const email = assembledEmail ?? siteConfig.emailParts.join("@");
    if (resetTimerRef.current !== null) {
      window.clearTimeout(resetTimerRef.current);
    }

    try {
      if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(email);
        setCopyState("copied");
      } else {
        setCopyState(fallbackCopy(email) ? "copied" : "unavailable");
      }
    } catch {
      setCopyState(fallbackCopy(email) ? "copied" : "unavailable");
    }

    if (resetTimerRef.current !== null) {
      window.clearTimeout(resetTimerRef.current);
    }
    resetTimerRef.current = window.setTimeout(
      () => setCopyState("idle"),
      2000,
    );
  };

  const scrollToTop = () => {
    const prefersReduced = window.matchMedia(
      "(prefers-reduced-motion: reduce)",
    ).matches;
    window.scrollTo({ top: 0, behavior: prefersReduced ? "auto" : "smooth" });
  };

  const linkClass =
    "font-mono text-xs text-ink-secondary transition-colors duration-150 ease-hairline hover:text-ink-primary";

  return (
    <footer className="border-t border-hairline bg-canvas">
      <div className="mx-auto flex max-w-[1440px] flex-col gap-6 px-5 py-8 md:flex-row md:items-center md:justify-between md:px-8">
        <div>
          <Link
            href="/"
            className="font-mono text-xs tracking-wider text-ink-primary"
            aria-label="Puneeth D. Shetty portfolio home"
          >
            PUNEETH D. SHETTY
          </Link>
          <p className="mt-1 font-mono text-[11px] text-ink-muted">
            {siteConfig.profile.tagline}
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-4">
          <a
            href={siteConfig.githubUrl}
            target="_blank"
            rel="noopener noreferrer"
            className={linkClass}
          >
            GitHub
          </a>
          <a
            href={siteConfig.linkedinUrl}
            target="_blank"
            rel="noopener noreferrer"
            className={linkClass}
          >
            LinkedIn
          </a>
          {siteConfig.resumePath && (
            <a
              href={siteConfig.resumePath}
              target="_blank"
              rel="noopener noreferrer"
              className={linkClass}
            >
              Resume.pdf
            </a>
          )}
          <button
            type="button"
            onClick={copyEmail}
            aria-live="polite"
            aria-label={
              copyState === "copied"
                ? "Copied"
                : assembledEmail
                  ? `Copy email ${assembledEmail}`
                  : "Copy Email"
            }
            className={`inline-flex items-center gap-2 rounded-pill border bg-surface px-3 py-2 font-mono text-[10px] transition-colors duration-150 ${
              copyState === "copied"
                ? "border-cobalt text-ink-primary"
                : copyState === "unavailable"
                  ? "border-hairline text-ink-secondary"
                  : "border-hairline text-ink-secondary hover:border-hairline-strong hover:text-ink-primary"
            }`}
          >
            {copyState === "copied" && (
              <span
                aria-hidden="true"
                className="h-1.5 w-1.5 rounded-full bg-cobalt"
              />
            )}
            <span>
              {copyState === "copied"
                ? "Copied"
                : copyState === "unavailable"
                  ? "Copy unavailable"
                  : assembledEmail
                    ? `Copy Email · ${assembledEmail}`
                    : "Copy Email"}
            </span>
          </button>

          {onOpenCommandPalette && (
            <button
              type="button"
              onClick={onOpenCommandPalette}
              className="hidden rounded-pill border border-hairline bg-surface px-2.5 py-2 font-mono text-[10px] text-ink-muted transition-colors duration-150 hover:border-cobalt hover:text-ink-primary sm:inline-flex"
            >
              ⌘K
            </button>
          )}

          <button
            type="button"
            onClick={scrollToTop}
            aria-label="Scroll back to top"
            className="rounded-pill border border-hairline bg-surface px-2.5 py-2 font-mono text-[10px] text-ink-secondary transition-colors duration-150 hover:border-hairline-strong hover:text-ink-primary"
          >
            TOP ↑
          </button>
        </div>
      </div>
    </footer>
  );
}
