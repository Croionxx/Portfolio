"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { LEDGER_ITEMS, projects } from "@/lib/projects";
import { siteConfig } from "@/lib/site";

type CommandItem = {
  id: string;
  group: "NAVIGATION" | "PROJECTS" | "LEDGER" | "ACTIONS";
  title: string;
  subtitle: string;
  badge?: string;
  run: () => void;
};

type CommandPaletteProps = {
  open: boolean;
  onClose: () => void;
  onOpenProject: (projectId: string) => void;
};

export function CommandPalette({
  open,
  onClose,
  onOpenProject,
}: CommandPaletteProps) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const [query, setQuery] = useState("");
  const [activeIdx, setActiveIdx] = useState(0);
  const [copiedNotice, setCopiedNotice] = useState(false);

  const items = useMemo<CommandItem[]>(() => {
    const scrollToId = (id: string) => {
      onClose();
      window.setTimeout(() => {
        if (id === "top") {
          window.scrollTo({ top: 0, behavior: "smooth" });
          return;
        }
        document.getElementById(id)?.scrollIntoView({ behavior: "smooth" });
      }, 40);
    };

    const navItems: CommandItem[] = [
      {
        id: "nav-hero",
        group: "NAVIGATION",
        title: "00 / 3D CAD Hero Stage",
        subtitle: "Dead-spindle hub interactive assembly",
        badge: "SECTION",
        run: () => scrollToId("top"),
      },
      {
        id: "nav-work",
        group: "NAVIGATION",
        title: "01 / Selected Work",
        subtitle: "Six engineering dossiers & filterable showcase",
        badge: "SECTION",
        run: () => scrollToId("work"),
      },
      {
        id: "nav-publications",
        group: "NAVIGATION",
        title: "02 / Publications & Research",
        subtitle: "Elsevier Applied Thermal Engineering & ASME IMECE-India",
        badge: "SECTION",
        run: () => scrollToId("publications"),
      },
      {
        id: "nav-about",
        group: "NAVIGATION",
        title: "03 / About & Credentials",
        subtitle: "NIT Calicut, IIT Madras, Team Unwired & core stack",
        badge: "SECTION",
        run: () => scrollToId("about"),
      },
    ];

    const projectItems: CommandItem[] = projects.map((project) => ({
      id: `proj-${project.id}`,
      group: "PROJECTS",
      title: `${project.index} · ${project.title}`,
      subtitle: project.stack.join(" · "),
      badge: project.category,
      run: () => {
        onClose();
        window.setTimeout(() => onOpenProject(project.id), 40);
      },
    }));

    const ledgerItems: CommandItem[] = LEDGER_ITEMS.map((entry) => ({
      id: `ledger-${entry.id}`,
      group: "LEDGER",
      title: entry.title,
      subtitle: `${entry.status} · ${entry.metric}`,
      badge: entry.href ? "GITHUB ↗" : "LEDGER",
      run: () => {
        onClose();
        if (entry.href) {
          window.open(entry.href, "_blank", "noopener,noreferrer");
        } else {
          window.setTimeout(() => {
            document
              .getElementById("engineering-ledger")
              ?.scrollIntoView({ behavior: "smooth" });
          }, 40);
        }
      },
    }));

    const actionItems: CommandItem[] = [
      {
        id: "action-copy-email",
        group: "ACTIONS",
        title: "Copy Email Address",
        subtitle: siteConfig.emailParts.join("@"),
        badge: copiedNotice ? "COPIED" : "CLIPBOARD",
        run: () => {
          const email = siteConfig.emailParts.join("@");
          navigator.clipboard?.writeText(email).catch(() => {});
          setCopiedNotice(true);
          window.setTimeout(() => {
            setCopiedNotice(false);
            onClose();
          }, 650);
        },
      },
      ...(siteConfig.resumePath
        ? [
            {
              id: "action-resume",
              group: "ACTIONS" as const,
              title: "Open Resume.pdf",
              subtitle: "Download or inspect full engineering curriculum vitae",
              badge: "PDF ↗",
              run: () => {
                onClose();
                window.open(
                  siteConfig.resumePath ?? "/Resume.pdf",
                  "_blank",
                  "noopener,noreferrer",
                );
              },
            },
          ]
        : []),
      {
        id: "action-github",
        group: "ACTIONS",
        title: "Open GitHub Profile",
        subtitle: siteConfig.githubUrl,
        badge: "EXT ↗",
        run: () => {
          onClose();
          window.open(siteConfig.githubUrl, "_blank", "noopener,noreferrer");
        },
      },
      {
        id: "action-linkedin",
        group: "ACTIONS",
        title: "Open LinkedIn Profile",
        subtitle: siteConfig.linkedinUrl,
        badge: "EXT ↗",
        run: () => {
          onClose();
          window.open(siteConfig.linkedinUrl, "_blank", "noopener,noreferrer");
        },
      },
    ];

    return [...navItems, ...projectItems, ...ledgerItems, ...actionItems];
  }, [copiedNotice, onClose, onOpenProject]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return items;
    return items.filter(
      (item) =>
        item.title.toLowerCase().includes(q) ||
        item.subtitle.toLowerCase().includes(q) ||
        item.group.toLowerCase().includes(q) ||
        (item.badge && item.badge.toLowerCase().includes(q)),
    );
  }, [items, query]);

  const safeActiveIdx =
    filtered.length === 0 ? 0 : Math.min(activeIdx, filtered.length - 1);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;

    if (open) {
      if (!dialog.open) dialog.showModal();
      const prevOverflow = document.body.style.overflow;
      document.body.style.overflow = "hidden";
      window.setTimeout(() => inputRef.current?.focus(), 20);
      return () => {
        document.body.style.overflow = prevOverflow;
      };
    }

    if (dialog.open) {
      dialog.close();
    }
  }, [open]);

  function handleKeyDown(e: React.KeyboardEvent) {
    if (e.key === "ArrowDown") {
      e.preventDefault();
      if (filtered.length > 0) {
        setActiveIdx((prev) => (prev + 1) % filtered.length);
      }
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      if (filtered.length > 0) {
        setActiveIdx((prev) => (prev - 1 + filtered.length) % filtered.length);
      }
    } else if (e.key === "Enter") {
      e.preventDefault();
      const target = filtered[safeActiveIdx];
      if (target) target.run();
    }
  }

  return (
    <dialog
      ref={dialogRef}
      aria-label="Quick command palette"
      onClose={() => {
        setQuery("");
        setActiveIdx(0);
        onClose();
      }}
      onClick={(e) => {
        if (e.target === e.currentTarget) {
          onClose();
        }
      }}
      className="m-auto w-[min(calc(100vw-2rem),38rem)] overflow-hidden rounded-card border border-hairline-strong bg-surface p-0 text-ink-primary backdrop:bg-canvas/80"
    >
      {open && (
        <div onKeyDown={handleKeyDown} className="flex flex-col">
          <div className="flex items-center gap-3 border-b border-hairline px-4 py-3.5">
            <span className="font-mono text-xs text-cobalt">&gt;_</span>
            <input
              ref={inputRef}
              type="text"
              value={query}
              onChange={(e) => {
                setQuery(e.target.value);
                setActiveIdx(0);
              }}
              placeholder="Jump to project, publication, section, or action..."
              aria-label="Filter commands"
              className="w-full bg-transparent font-mono text-xs text-ink-primary placeholder:text-ink-muted focus:outline-none"
            />
            <button
              type="button"
              onClick={onClose}
              className="shrink-0 rounded border border-hairline bg-canvas px-1.5 py-0.5 font-mono text-[10px] text-ink-muted hover:border-hairline-strong hover:text-ink-primary"
            >
              ESC
            </button>
          </div>

          <div className="max-h-[58svh] overflow-y-auto overscroll-contain p-2">
            {filtered.length === 0 ? (
              <p className="px-3 py-8 text-center font-mono text-xs text-ink-muted">
                No matching dossier or command for &ldquo;{query}&rdquo;
              </p>
            ) : (
              <ul role="listbox" aria-label="Command results" className="space-y-0.5">
                {filtered.map((item, idx) => {
                  const selected = idx === safeActiveIdx;
                  return (
                    <li key={item.id} role="option" aria-selected={selected}>
                      <button
                        type="button"
                        onMouseEnter={() => setActiveIdx(idx)}
                        onClick={() => item.run()}
                        className={`flex w-full items-center justify-between gap-3 rounded-[6px] border px-3 py-2.5 text-left transition-colors duration-100 ease-hairline ${
                          selected
                            ? "border-cobalt bg-canvas text-ink-primary"
                            : "border-transparent bg-transparent text-ink-secondary hover:bg-canvas/60"
                        }`}
                      >
                        <div className="min-w-0">
                          <p className="truncate font-mono text-xs text-ink-primary">
                            {item.title}
                          </p>
                          <p className="mt-0.5 truncate text-[11px] text-ink-muted">
                            {item.subtitle}
                          </p>
                        </div>
                        {item.badge && (
                          <span
                            className={`shrink-0 rounded-pill border px-2 py-0.5 font-mono text-[9px] tracking-wider ${
                              selected
                                ? "border-cobalt text-ink-primary"
                                : "border-hairline text-ink-muted"
                            }`}
                          >
                            {item.badge}
                          </span>
                        )}
                      </button>
                    </li>
                  );
                })}
              </ul>
            )}
          </div>

          <div className="flex items-center justify-between border-t border-hairline bg-canvas px-4 py-2 font-mono text-[10px] text-ink-muted">
            <span>↑↓ NAVIGATE · ↵ SELECT</span>
            <span>{filtered.length} COMMANDS</span>
          </div>
        </div>
      )}
    </dialog>
  );
}
