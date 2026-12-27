"use client";

import { useMemo, useState } from "react";
import { BriefcaseBusiness } from "lucide-react";
import PortfolioCard from "@/components/portfolio/PortfolioCard";
import type { PortfolioCategory, PortfolioProject } from "@/types/portfolio";

export default function PortfolioExplorer({
  projects,
  categories,
}: {
  projects: PortfolioProject[];
  categories: PortfolioCategory[];
}) {
  const [categoryId, setCategoryId] = useState("all");
  const filtered = useMemo(
    () => categoryId === "all" ? projects : projects.filter((project) => project.category.id === categoryId),
    [categoryId, projects]
  );

  return (
    <section id="client-projects" className="mx-auto w-full max-w-[1520px] px-5 pb-20 sm:px-8 lg:px-12 lg:pb-28">
      <div className="flex flex-col gap-6 border-b border-line/70 pb-6 md:flex-row md:items-end md:justify-between">
        <div>
          <p className="eyebrow text-[10.5px]">Client Projects</p>
          <h2 className="mt-3 text-2xl font-extrabold text-navy sm:text-3xl">Selected work, built for real businesses</h2>
          <p className="mt-2 max-w-2xl text-sm leading-relaxed text-muted">
            Browse client engagements by the kind of digital experience we delivered.
          </p>
        </div>
        <p className="text-sm font-semibold text-muted" aria-live="polite">
          {filtered.length} {filtered.length === 1 ? "project" : "projects"}
        </p>
      </div>

      <div className="mt-6 flex gap-2 overflow-x-auto pb-2" role="group" aria-label="Filter projects by category">
        <button
          type="button"
          aria-pressed={categoryId === "all"}
          onClick={() => setCategoryId("all")}
          className={`min-h-11 shrink-0 rounded-full px-4 text-sm font-semibold transition-colors motion-reduce:transition-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue ${
            categoryId === "all" ? "bg-navy text-white" : "border border-line bg-white text-navy hover:border-blue/40"
          }`}
        >
          All Projects
        </button>
        {categories.map((category) => (
          <button
            key={category.id}
            type="button"
            aria-pressed={categoryId === category.id}
            onClick={() => setCategoryId(category.id)}
            className={`min-h-11 shrink-0 rounded-full px-4 text-sm font-semibold transition-colors motion-reduce:transition-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue ${
              categoryId === category.id ? "bg-navy text-white" : "border border-line bg-white text-navy hover:border-blue/40"
            }`}
          >
            {category.name}
          </button>
        ))}
      </div>

      {filtered.length ? (
        <div className="mt-8 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {filtered.map((project) => <PortfolioCard key={project.id} project={project} />)}
        </div>
      ) : (
        <div className="mt-8 rounded-[24px] border border-dashed border-blue/25 bg-white/65 px-6 py-16 text-center">
          <span className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-blue/8 text-blue">
            <BriefcaseBusiness size={22} aria-hidden="true" />
          </span>
          <h3 className="mt-4 text-lg font-bold text-navy">More client stories are on the way</h3>
          <p className="mx-auto mt-2 max-w-md text-sm leading-relaxed text-muted">
            We only share client projects after publication permission is confirmed. In the meantime, tell us what you are looking to build.
          </p>
        </div>
      )}
    </section>
  );
}
