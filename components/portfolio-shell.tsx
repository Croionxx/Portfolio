"use client";

import { AboutSection } from "@/components/about-section";
import { HeroStage } from "@/components/hero-stage";
import { SiteFooter } from "@/components/site-footer";
import { TopNav } from "@/components/top-nav";
import { WorkShowcase } from "@/components/work-showcase";

export function PortfolioShell() {
  return (
    <>
      <TopNav />
      <main>
        <HeroStage />
        <WorkShowcase />
        <AboutSection />
      </main>
      <SiteFooter />
    </>
  );
}
