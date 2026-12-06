"use client";

import { HeroBench } from "@/components/hero-bench";
import { WorkShowcase } from "@/components/work-showcase";
import { AboutSection } from "@/components/about-section";
import { SiteFooter } from "@/components/site-footer";
import { TopNav } from "@/components/top-nav";
import { projects } from "@/lib/projects";

const flagshipProject =
  projects.find((project) => project.isDefaultHero) ?? projects[0];

export function PortfolioShell() {
  return (
    <>
      <TopNav />
      <main>
        <HeroBench
          project={flagshipProject}
          isInspectingProject={false}
          onBackToProfile={() => {}}
        />
        <WorkShowcase />
        <AboutSection />
      </main>
      <SiteFooter />
    </>
  );
}
