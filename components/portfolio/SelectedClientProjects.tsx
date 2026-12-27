import Link from "next/link";
import { ArrowRight, BriefcaseBusiness } from "lucide-react";
import PortfolioCard from "@/components/portfolio/PortfolioCard";
import Reveal from "@/components/Reveal";
import { getCachedFeaturedPortfolioProjects } from "@/lib/portfolio";
import type { PortfolioProject } from "@/types/portfolio";

export default async function SelectedClientProjects() {
  let projects: PortfolioProject[] = [];
  let unavailable = false;
  try {
    projects = await getCachedFeaturedPortfolioProjects();
  } catch (error) {
    unavailable = true;
    console.error("[portfolio] Featured homepage projects could not load:", error);
  }

  return (
    <section aria-labelledby="selected-client-projects" className="w-full py-10 sm:py-14 lg:py-16">
      <div className="mx-auto w-full max-w-[1520px] px-5 sm:px-8 lg:px-12">
        <Reveal>
          <div className="flex flex-col gap-5 sm:flex-row sm:items-end sm:justify-between">
            <div className="max-w-3xl">
              <p className="eyebrow text-[10.5px]">Client Projects</p>
              <h2 id="selected-client-projects" className="mt-3 text-balance text-[28px] font-extrabold leading-tight text-navy sm:text-[36px]">
                Selected Client Projects
              </h2>
              <p className="mt-3 max-w-2xl text-[15px] leading-relaxed text-muted sm:text-base">
                Discover how we turn business requirements into powerful digital experiences.
              </p>
            </div>
            <Link href="/portfolio" className="inline-flex min-h-11 items-center gap-2 text-sm font-bold text-blue transition-colors hover:text-violet">
              View All Projects <ArrowRight size={16} aria-hidden="true" />
            </Link>
          </div>
        </Reveal>

        {projects.length > 0 ? (
          <div className="mt-7 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {projects.map((project) => <PortfolioCard key={project.id} project={project} />)}
          </div>
        ) : (
          <div className="mt-7 flex flex-col items-center rounded-[22px] border border-line/70 bg-white/65 px-6 py-10 text-center sm:py-12">
            <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-blue/8 text-blue">
              <BriefcaseBusiness size={22} aria-hidden="true" />
            </span>
            <h3 className="mt-4 text-lg font-bold text-navy">
              {unavailable ? "Client project stories are temporarily unavailable" : "Our client case studies are being prepared"}
            </h3>
            <p className="mt-2 max-w-xl text-sm leading-relaxed text-muted">
              We share client work only after publication permission is confirmed. ELVAVEO builds independent software products and delivers custom software for businesses.
            </p>
            <Link href="/portfolio" className="mt-4 inline-flex min-h-11 items-center gap-2 rounded-full border border-blue/25 bg-white px-5 text-sm font-bold text-blue hover:border-blue/50">
              Explore Client Portfolio <ArrowRight size={15} aria-hidden="true" />
            </Link>
          </div>
        )}
      </div>
    </section>
  );
}
