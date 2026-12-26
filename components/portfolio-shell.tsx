"use client";

import { AboutSection } from "@/components/about-section";
import { useEffect, useState } from "react";
import { CommandPalette } from "@/components/command-palette";
import { Reveal } from "@/components/reveal";
import { HeatHero } from "@/components/heat-hero";
import { HeroStage } from "@/components/hero-stage";
import { ResearchSection } from "@/components/research-section";
import { SiteFooter } from "@/components/site-footer";
import { TopNav } from "@/components/top-nav";
import { WorkShowcase } from "@/components/work-showcase";

export function PortfolioShell() {
  const [open, setOpen] = useState(false);
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setOpen((v) => !v);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);
  return (
    <>
      <TopNav onSearch={() => setOpen(true)} />
      <main>
        <HeatHero />
        <WorkShowcase />
        <Reveal><ResearchSection /></Reveal>
        <HeroStage />
        <AboutSection />
      </main>
      <SiteFooter />
      <CommandPalette open={open} onClose={() => setOpen(false)} onOpenProject={(id) => { setOpen(false); window.location.hash = `project/${id}`; }} />
    </>
  );
}
