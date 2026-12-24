import Link from "next/link";
import { siteConfig } from "@/lib/site";

const linkClass =
  "whitespace-nowrap font-mono text-xs text-ink-secondary transition-colors duration-150 ease-hairline hover:text-ink-primary";

export function TopNav() {
  return (
    <nav
      aria-label="Primary"
      className="sticky top-0 z-30 h-14 border-b border-hairline bg-canvas"
    >
      <div className="mx-auto flex h-full max-w-[1440px] items-center justify-between gap-4 px-4 sm:px-5 md:px-8">
        <Link
          href="/"
          className="shrink-0 font-mono text-xs tracking-wider text-ink-primary"
          aria-label="Puneeth portfolio home"
        >
          PUNEETH
        </Link>
        <div className="flex items-center gap-3 sm:gap-6">
          <a className={linkClass} href="#work">
            Work
          </a>
          <a className={linkClass} href="#about">
            About
          </a>
          {siteConfig.resumePath && (
            <a
              className={linkClass}
              href={siteConfig.resumePath}
              target="_blank"
              rel="noopener noreferrer"
            >
              Resume.pdf
            </a>
          )}
          <a
            className={linkClass}
            href={siteConfig.githubUrl}
            target="_blank"
            rel="noopener noreferrer"
          >
            GitHub
          </a>
        </div>
      </div>
    </nav>
  );
}
