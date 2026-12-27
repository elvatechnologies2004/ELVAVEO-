import type { Metadata } from "next";
import { ArrowDown } from "lucide-react";
import Navbar from "@/components/layout/Navbar";
import Footer from "@/components/layout/Footer";
import GradientButton from "@/components/GradientButton";
import PortfolioExplorer from "@/components/portfolio/PortfolioExplorer";
import PortfolioHeroCarousel from "@/components/portfolio/PortfolioHeroCarousel";
import { buildPortfolioHeroSlides } from "@/lib/portfolioHeroSlides";
import { createPageMetadata } from "@/lib/metadata";
import { getPortfolioCategories, getPublishedPortfolioProjects } from "@/lib/portfolio";
import type { PortfolioCategory, PortfolioProject } from "@/types/portfolio";

export const dynamic = "force-dynamic";

export const metadata: Metadata = createPageMetadata({
  title: "Client Portfolio",
  description: "Explore client websites, applications, and custom software developed by ELVAVEO.",
  path: "/portfolio",
});

export default async function PortfolioPage() {
  let projects: PortfolioProject[] = [];
  let categories: PortfolioCategory[] = [];
  let loadError = false;
  try {
    [projects, categories] = await Promise.all([
      getPublishedPortfolioProjects(),
      getPortfolioCategories(),
    ]);
  } catch (error) {
    loadError = true;
    console.error("[portfolio] Public project page could not load database content:", error);
  }

  const portfolioSlides = buildPortfolioHeroSlides(projects);

  return (
    <>
      <Navbar />
      <main id="main" className="overflow-hidden bg-ice">
        <section className="relative isolate overflow-hidden">
          <div className="pointer-events-none absolute -right-20 top-12 -z-10 h-72 w-72 rounded-full bg-cyan/20 blur-[100px]" aria-hidden="true" />
          <div className="pointer-events-none absolute -left-28 bottom-0 -z-10 h-80 w-80 rounded-full bg-violet/10 blur-[110px]" aria-hidden="true" />
          <div className={`mx-auto grid w-full max-w-[1520px] grid-cols-1 items-center gap-10 px-5 pb-14 pt-28 sm:px-8 sm:pb-20 sm:pt-36 lg:min-h-[570px] lg:px-12 lg:pb-24 ${portfolioSlides.length ? "xl:grid-cols-[minmax(0,1fr)_minmax(0,600px)] xl:gap-14" : ""}`}>
            <div className="max-w-[900px]">
              <p className="eyebrow text-[10.5px] sm:text-xs">Our Portfolio</p>
              <h1 className="mt-5 text-balance text-[clamp(2.5rem,7vw,5.75rem)] font-extrabold leading-[1.03] tracking-[-0.045em] text-navy">
                Real Projects. <span className="text-gradient">Real Impact.</span>
              </h1>
              <p className="mt-5 max-w-[650px] text-[16px] leading-relaxed text-muted sm:text-lg">
                Explore the digital experiences, custom software, and innovative solutions we develop to help businesses grow.
              </p>
              <div className="mt-8 flex flex-col gap-3 sm:flex-row">
                <GradientButton href="#client-projects" size="lg" showArrow className="w-full sm:w-auto">
                  Explore Our Work
                </GradientButton>
                <GradientButton
                  href="/contact"
                  size="lg"
                  showArrow
                  className="w-full sm:w-auto"
                >
                  Start Your Project
                </GradientButton>
              </div>
              <div className="mt-10 flex items-center gap-3 text-xs font-semibold uppercase tracking-[0.16em] text-muted">
                <span className="flex h-8 w-8 items-center justify-center rounded-full border border-blue/15 bg-white/70 text-blue">
                  <ArrowDown size={15} aria-hidden="true" />
                </span>
                Independent client work, distinct from our products
              </div>
            </div>
            <PortfolioHeroCarousel slides={portfolioSlides} />
          </div>
        </section>
        {loadError ? (
          <section className="mx-auto max-w-[1520px] px-5 pb-20 sm:px-8 lg:px-12">
            <div role="alert" className="rounded-2xl border border-amber-300 bg-amber-50 p-5 text-sm text-amber-950">
              Client projects are temporarily unavailable. Please try again later or contact us to discuss your project.
            </div>
          </section>
        ) : (
          <PortfolioExplorer projects={projects} categories={categories} />
        )}
        <Footer />
      </main>
    </>
  );
}
