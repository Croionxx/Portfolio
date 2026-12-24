"use client";

import { useCallback, useEffect, useState } from "react";
import { AboutSection } from "@/components/about-section";
import { CommandPalette } from "@/components/command-palette";
import { HeroStage } from "@/components/hero-stage";
import { PublicationsSection } from "@/components/publications-section";
import { SiteFooter } from "@/components/site-footer";
import { TopNav } from "@/components/top-nav";
import { WorkShowcase } from "@/components/work-showcase";

export function PortfolioShell() {
  const [paletteOpen, setPaletteOpen] = useState(false);
  const [externalOpenProjectId, setExternalOpenProjectId] = useState<
    string | null
  >(null);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setPaletteOpen((prev) => !prev);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);

  const handleOpenCommandPalette = useCallback(() => {
    setPaletteOpen(true);
  }, []);

  const handleCloseCommandPalette = useCallback(() => {
    setPaletteOpen(false);
  }, []);

  const handleOpenProjectFromPalette = useCallback((projectId: string) => {
    setExternalOpenProjectId(projectId);
  }, []);

  const handleExternalOpenHandled = useCallback(() => {
    setExternalOpenProjectId(null);
  }, []);

  return (
    <>
      <TopNav onOpenCommandPalette={handleOpenCommandPalette} />
      <main>
        <HeroStage />
        <WorkShowcase
          externalOpenProjectId={externalOpenProjectId}
          onExternalOpenHandled={handleExternalOpenHandled}
        />
        <PublicationsSection />
        <AboutSection />
      </main>
      <SiteFooter onOpenCommandPalette={handleOpenCommandPalette} />
      <CommandPalette
        open={paletteOpen}
        onClose={handleCloseCommandPalette}
        onOpenProject={handleOpenProjectFromPalette}
      />
    </>
  );
}
