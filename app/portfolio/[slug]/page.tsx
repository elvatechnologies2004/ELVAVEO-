import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, ArrowRight, ExternalLink } from "lucide-react";
import Navbar from "@/components/layout/Navbar";
import Footer from "@/components/layout/Footer";
import GradientButton from "@/components/GradientButton";
import PortfolioCard from "@/components/portfolio/PortfolioCard";
import { getPublishedPortfolioProject, getPublishedPortfolioProjects } from "@/lib/portfolio";
import { SITE_NAME, SITE_URL } from "@/lib/constants";
import type { PortfolioProject } from "@/types/portfolio";

export const dynamic = "force-dynamic";

type PageProps = { params: Promise<{ slug: string }> };

function projectUrl(project: PortfolioProject) {
  return project.canonicalUrl || `${SITE_URL}/portfolio/${project.slug}`;
}

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { slug } = await params;
  let project: PortfolioProject | null;
  try {
    project = await getPublishedPortfolioProject(slug);
  } catch (error) {
    console.error("[portfolio] Project metadata could not load:", error);
    return {
      title: "Client Portfolio Temporarily Unavailable",
      robots: { index: false, follow: false },
    };
  }
  if (!project) return { title: "Project not found", robots: { index: false, follow: false } };

  const title = project.seoTitle || `${project.title} Case Study`;
  const description = project.metaDescription || project.shortDescription || `${project.title} client project by ELVAVEO.`;
  const cover = project.media.find((item) => item.kind === "cover");
  const image = project.ogImageUrl || cover?.url || "/og-image.png";
  return {
    title,
    description,
    alternates: { canonical: projectUrl(project) },
    robots: project.noIndex ? { index: false, follow: true } : { index: true, follow: true },
    openGraph: {
      type: "article",
      siteName: SITE_NAME,
      url: projectUrl(project),
      title,
      description,
      images: [{ url: image, width: 1200, height: 630, alt: `${project.title} project preview` }],
    },
    twitter: { card: "summary_large_image", title, description, images: [image] },
  };
}

function TextSection({ title, content }: { title: string; content: string }) {
  if (!content.trim()) return null;
  return (
    <section className="border-t border-line/70 py-8 sm:py-10">
      <h2 className="text-xl font-extrabold text-navy sm:text-2xl">{title}</h2>
      <p className="mt-3 whitespace-pre-line text-[15px] leading-7 text-muted">{content}</p>
    </section>
  );
}

function ListSection({ title, items }: { title: string; items: string[] }) {
  if (!items.length) return null;
  return (
    <section className="border-t border-line/70 py-8 sm:py-10">
      <h2 className="text-xl font-extrabold text-navy sm:text-2xl">{title}</h2>
      <ul className="mt-4 flex flex-wrap gap-2">
        {items.map((item) => (
          <li key={item} className="rounded-full border border-blue/15 bg-white px-3.5 py-2 text-sm font-medium text-navy/80">{item}</li>
        ))}
      </ul>
    </section>
  );
}

function PortfolioUnavailable() {
  return (
    <>
      <Navbar />
      <main id="main" className="flex min-h-[60vh] items-center bg-ice px-5 py-20 sm:px-8 lg:px-12">
        <div role="alert" className="mx-auto w-full max-w-2xl rounded-3xl border border-amber-300 bg-amber-50 p-6 sm:p-9">
          <p className="eyebrow text-[10px]">Client Portfolio</p>
          <h1 className="mt-3 text-2xl font-extrabold text-navy sm:text-3xl">Case studies are temporarily unavailable</h1>
          <p className="mt-3 text-sm leading-relaxed text-muted">
            Please return later or contact us to discuss a project. Client case studies are shared only after publication permission is confirmed.
          </p>
          <div className="mt-6 flex flex-wrap gap-3">
            <Link href="/portfolio" className="inline-flex min-h-11 items-center rounded-full bg-navy px-5 text-sm font-bold text-white hover:bg-blue">All client projects</Link>
            <Link href="/contact" className="inline-flex min-h-11 items-center rounded-full border border-blue/25 bg-white px-5 text-sm font-bold text-navy hover:border-blue/50">Contact ELVAVEO</Link>
          </div>
        </div>
      </main>
      <Footer />
    </>
  );
}

export default async function PortfolioProjectPage({ params }: PageProps) {
  const { slug } = await params;
  let project: PortfolioProject | null;
  try {
    project = await getPublishedPortfolioProject(slug);
  } catch (error) {
    console.error("[portfolio] Project page could not load:", error);
    return <PortfolioUnavailable />;
  }
  if (!project) notFound();

  const cover = project.media.find((item) => item.kind === "cover");
  const logo = project.media.find((item) => item.kind === "client_logo")?.url;
  let related: PortfolioProject[] = [];
  try {
    related = (await getPublishedPortfolioProjects())
      .filter((item) => item.id !== project.id && item.category.id === project.category.id)
      .slice(0, 3);
  } catch (error) {
    console.error("[portfolio] Related projects could not load:", error);
  }
  const gallery = project.media.filter((item) => ["desktop", "mobile", "gallery"].includes(item.kind));
  const videos = project.media.filter((item) => item.kind === "video" && item.videoUrl);
  const breadcrumb = {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: [
      { "@type": "ListItem", position: 1, name: "Home", item: SITE_URL },
      { "@type": "ListItem", position: 2, name: "Portfolio", item: `${SITE_URL}/portfolio` },
      { "@type": "ListItem", position: 3, name: project.title, item: projectUrl(project) },
    ],
  };
  const creativeWork = {
    "@context": "https://schema.org",
    "@type": "CreativeWork",
    name: project.title,
    description: project.shortDescription,
    creator: { "@type": "Organization", name: SITE_NAME, url: SITE_URL },
    about: project.industry || undefined,
    url: projectUrl(project),
    image: cover ? `${SITE_URL}${cover.url}` : undefined,
  };
  const structuredData = (value: object) => JSON.stringify(value).replace(/</g, "\\u003c");

  return (
    <>
      <Navbar />
      <main id="main" className="overflow-hidden bg-ice">
        <nav aria-label="Breadcrumb" className="mx-auto w-full max-w-[1520px] px-5 pt-24 sm:px-8 lg:px-12">
          <ol className="flex flex-wrap items-center gap-2 text-xs font-semibold text-muted">
            <li><Link href="/" className="hover:text-blue">Home</Link></li>
            <li aria-hidden="true">/</li>
            <li><Link href="/portfolio" className="hover:text-blue">Portfolio</Link></li>
            <li aria-hidden="true">/</li>
            <li aria-current="page" className="text-navy">{project.title}</li>
          </ol>
        </nav>

        <header className="mx-auto grid w-full max-w-[1520px] gap-8 px-5 py-8 sm:px-8 sm:py-12 lg:grid-cols-[1.15fr_0.85fr] lg:items-center lg:gap-14 lg:px-12 lg:py-16">
          <div>
            <Link href="/portfolio" className="inline-flex min-h-11 items-center gap-2 text-sm font-semibold text-blue hover:text-violet">
              <ArrowLeft size={16} aria-hidden="true" /> All client projects
            </Link>
            <p className="eyebrow mt-6 text-[10.5px]">Client Project · {project.category.name}</p>
            <h1 className="mt-4 text-balance text-[clamp(2.3rem,6vw,5rem)] font-extrabold leading-[1.03] tracking-[-0.04em] text-navy">
              {project.title}
            </h1>
            <p className="mt-5 max-w-2xl text-base leading-relaxed text-muted sm:text-lg">{project.shortDescription}</p>
            <div className="mt-6 flex flex-wrap items-center gap-3">
              <span className="rounded-full border border-line bg-white px-3 py-1.5 text-xs font-semibold text-navy">{project.industry}</span>
              {project.liveWebsiteUrl && (
                <a href={project.liveWebsiteUrl} target="_blank" rel="noopener noreferrer" className="inline-flex min-h-11 items-center gap-2 rounded-full bg-navy px-4 text-sm font-bold text-white hover:bg-blue">
                  Visit Website <ExternalLink size={15} aria-hidden="true" />
                </a>
              )}
            </div>
            {logo && (
              <div className="mt-8 flex items-center gap-3">
                <Image src={logo} alt={`${project.clientName} logo`} width={52} height={52} className="h-12 w-12 rounded-xl border border-line bg-white object-contain p-2" />
                <div>
                  <p className="text-[11px] font-bold uppercase tracking-wider text-muted">Client</p>
                  <p className="mt-0.5 font-bold text-navy">{project.clientName}</p>
                </div>
              </div>
            )}
          </div>
          <div className="relative aspect-[16/10] overflow-hidden rounded-[24px] border border-white/90 bg-gradient-to-br from-blue/10 via-cyan/10 to-violet/15 shadow-card-lg">
            {cover ? (
              <Image
                src={cover.url}
                alt={cover.altText || `${project.title} project cover`}
                fill
                priority
                sizes="(max-width: 1023px) 100vw, 45vw"
                className="object-cover"
                style={{ objectPosition: `${cover.focalX}% ${cover.focalY}%`, transform: `scale(${cover.zoom})` }}
              />
            ) : (
              <div className="absolute inset-0 flex items-center justify-center p-8 text-center text-3xl font-extrabold text-blue">{project.clientName}</div>
            )}
          </div>
        </header>

        <div className="mx-auto grid w-full max-w-[1520px] gap-8 px-5 pb-16 sm:px-8 lg:grid-cols-[minmax(0,1fr)_300px] lg:gap-14 lg:px-12 lg:pb-24">
          <div className="min-w-0">
            <TextSection title="Project Overview" content={project.detailedDescription} />
            <TextSection title="Client Requirements" content={project.clientRequirements} />
            <TextSection title="Challenges" content={project.challenges} />
            <TextSection title="Our Approach" content={project.developmentApproach} />
            <TextSection title="Solutions Delivered" content={project.solutionsDelivered} />
            <TextSection title="Client Testimonial" content={project.clientTestimonial} />
            <ListSection title="Features & Functionality" items={project.keyFeatures} />
            <ListSection title="Services Provided" items={project.servicesProvided} />
            <ListSection title="Technologies Used" items={project.technologies} />
            <TextSection title="Verified Project Outcomes" content={project.verifiedResults} />
            {(gallery.length > 0 || videos.length > 0) && (
              <section className="border-t border-line/70 py-8 sm:py-10">
                <h2 className="text-xl font-extrabold text-navy sm:text-2xl">Project Gallery</h2>
                {gallery.length > 0 && (
                  <div className="mt-5 grid gap-4 sm:grid-cols-2">
                    {gallery.map((item) => (
                      <figure key={item.id} className="overflow-hidden rounded-2xl border border-line bg-white">
                        <div className="relative aspect-[16/10] bg-ice">
                          <Image src={item.url} alt={item.altText} fill sizes="(max-width: 639px) 100vw, 50vw" className="object-cover" style={{ objectPosition: `${item.focalX}% ${item.focalY}%`, transform: `scale(${item.zoom})` }} />
                        </div>
                        <figcaption className="px-4 py-3">
                          <span className="block text-[10px] font-bold uppercase tracking-wider text-blue">
                            {item.kind === "desktop" ? "Desktop screenshot" : item.kind === "mobile" ? "Mobile screenshot" : "Project image"}
                          </span>
                          <span className="mt-1 block text-xs text-muted">{item.altText}</span>
                        </figcaption>
                      </figure>
                    ))}
                  </div>
                )}
                {videos.length > 0 && (
                  <ul className="mt-4 space-y-2">
                    {videos.map((item) => (
                      <li key={item.id}><a href={item.videoUrl} target="_blank" rel="noopener noreferrer" className="inline-flex min-h-11 items-center gap-2 font-semibold text-blue hover:text-violet">{item.altText || "Watch project video"} <ExternalLink size={14} aria-hidden="true" /></a></li>
                    ))}
                  </ul>
                )}
              </section>
            )}
          </div>

          <aside className="h-fit rounded-[22px] border border-line/80 bg-white p-5 shadow-card sm:p-6">
            <p className="eyebrow text-[10px]">Project Snapshot</p>
            <dl className="mt-5 space-y-4 text-sm">
              <div><dt className="text-xs font-semibold text-muted">Client</dt><dd className="mt-1 font-bold text-navy">{project.clientName}</dd></div>
              {project.industry && <div><dt className="text-xs font-semibold text-muted">Industry</dt><dd className="mt-1 font-bold text-navy">{project.industry}</dd></div>}
              <div><dt className="text-xs font-semibold text-muted">Category</dt><dd className="mt-1 font-bold text-navy">{project.category.name}</dd></div>
              {project.projectStartDate && <div><dt className="text-xs font-semibold text-muted">Started</dt><dd className="mt-1 font-bold text-navy">{project.projectStartDate}</dd></div>}
              {project.completionDate && <div><dt className="text-xs font-semibold text-muted">Completed</dt><dd className="mt-1 font-bold text-navy">{project.completionDate}</dd></div>}
            </dl>
          </aside>
        </div>

        {related.length > 0 && (
          <section className="border-y border-line/70 bg-white/40">
            <div className="mx-auto w-full max-w-[1520px] px-5 py-12 sm:px-8 sm:py-16 lg:px-12">
              <div className="flex flex-wrap items-end justify-between gap-4">
                <div><p className="eyebrow text-[10px]">Keep Exploring</p><h2 className="mt-3 text-2xl font-extrabold text-navy">Related Projects</h2></div>
                <Link href="/portfolio" className="inline-flex min-h-11 items-center gap-2 text-sm font-bold text-blue hover:text-violet">All projects <ArrowRight size={15} aria-hidden="true" /></Link>
              </div>
              <div className="mt-6 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
                {related.map((item) => <PortfolioCard key={item.id} project={item} />)}
              </div>
            </div>
          </section>
        )}

        <section className="px-5 py-14 sm:px-8 sm:py-20 lg:px-12">
          <div className="mx-auto max-w-5xl rounded-[28px] border border-white/90 bg-gradient-to-br from-white via-white/80 to-blue/10 px-6 py-12 text-center shadow-card-lg sm:px-12">
            <p className="eyebrow justify-center text-[10px]">Your Next Project</p>
            <h2 className="mt-4 text-balance text-3xl font-extrabold text-navy sm:text-4xl">Have a challenge we can help solve?</h2>
            <p className="mx-auto mt-4 max-w-2xl text-sm leading-relaxed text-muted sm:text-base">Tell us what your business needs. We will help shape the right digital solution.</p>
            <div className="mt-7"><GradientButton href="/contact" size="lg" showArrow>Start Your Project</GradientButton></div>
          </div>
        </section>
        <Footer />
        <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: structuredData(breadcrumb) }} />
        <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: structuredData(creativeWork) }} />
      </main>
    </>
  );
}
