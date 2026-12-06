"use client";

import { useState } from "react";
import { EngineeringLedger } from "@/components/engineering-ledger";
import { HeroBench } from "@/components/hero-bench";
import { SiteFooter } from "@/components/site-footer";
import { TopNav } from "@/components/top-nav";
import { projects } from "@/lib/projects";

const flagshipId =
  projects.find((project) => project.isDefaultHero)?.id ?? projects[0].id;

export function PortfolioShell() {
  const [activeProjectId, setActiveProjectId] = useState(flagshipId);
  const [isInspectingProject, setIsInspectingProject] = useState(false);
  const activeProject =
    projects.find((project) => project.id === activeProjectId) ??
    projects.find((project) => project.isDefaultHero) ??
    projects[0];

  function handleLoadInBench(projectId: string) {
    setActiveProjectId(projectId);
    setIsInspectingProject(true);
  }

  function handleBackToProfile() {
    setActiveProjectId(flagshipId);
    setIsInspectingProject(false);
  }

  return (
    <>
      <TopNav />
      <main>
        <HeroBench
          project={activeProject}
          isInspectingProject={isInspectingProject}
          onBackToProfile={handleBackToProfile}
        />
        <EngineeringLedger
          activeProjectId={isInspectingProject ? activeProject.id : ""}
          onLoadInBench={handleLoadInBench}
        />
      </main>
      <SiteFooter />
    </>
  );
}
