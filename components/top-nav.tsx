import Link from "next/link";
import { siteConfig } from "@/lib/site";

const linkClass =
  "font-mono text-xs text-ink-secondary transition-colors duration-150 hover:text-ink-primary";

export function TopNav() {
  return (
    <nav className="sticky top-0 z-30 h-14 border-b border-hairline bg-canvas">
      <div className="mx-auto flex h-full max-w-[1440px] items-center justify-between px-5 md:px-8">
        <Link
          href="/"
          className="font-mono text-xs text-ink-primary"
          aria-label="Portfolio home"
        >
          ~/portfolio
        </Link>
        <div className="flex items-center gap-4 sm:gap-6">
          <a className={linkClass} href="#ledger">
            Ledger
          </a>
          <a
            className={`${linkClass} text-ink-muted`}
            href="#dossiers"
            title="Coming in v2"
          >
            Dossiers
          </a>
          <a
            className={linkClass}
            href={siteConfig.resumePath}
            target="_blank"
            rel="noopener noreferrer"
          >
            Resume.pdf
          </a>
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
