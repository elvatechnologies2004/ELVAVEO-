import Image from "next/image";
import Link from "next/link";
import { ArrowUpRight, ExternalLink } from "lucide-react";
import type { PortfolioProject } from "@/types/portfolio";

export default function PortfolioCard({ project }: { project: PortfolioProject }) {
  const cover = project.media.find((item) => item.kind === "cover");
  const clientLogo = project.media.find((item) => item.kind === "client_logo")?.url;

  return (
    <article className="group flex h-full flex-col overflow-hidden rounded-[22px] border border-line/80 bg-white shadow-[0_14px_40px_-24px_rgba(8,27,61,0.3)] transition duration-300 hover:-translate-y-1 hover:shadow-card-lg motion-reduce:transition-none motion-reduce:hover:transform-none">
      <Link
        href={`/portfolio/${project.slug}`}
        aria-label={`View ${project.title} case study`}
        className="relative block aspect-[16/10] overflow-hidden bg-gradient-to-br from-blue/10 via-cyan/10 to-violet/10"
      >
        {cover ? (
          <Image
            src={cover.url}
            alt={cover.altText || `${project.title} project`}
            fill
            sizes="(max-width: 639px) 100vw, (max-width: 1023px) 50vw, 33vw"
            className="object-cover transition-transform duration-500 group-hover:scale-[1.025] motion-reduce:transition-none motion-reduce:group-hover:scale-100"
            style={{
              objectPosition: `${cover.focalX}% ${cover.focalY}%`,
              scale: cover.zoom,
            }}
          />
        ) : (
          <div className="absolute inset-0 flex items-center justify-center">
            <span className="text-gradient px-6 text-center text-3xl font-extrabold tracking-tight sm:text-4xl">
              {project.clientName}
            </span>
          </div>
        )}
        <span className="absolute left-4 top-4 rounded-full border border-white/80 bg-white/90 px-3 py-1.5 text-[10px] font-bold uppercase tracking-[0.14em] text-blue shadow-sm">
          Client Project
        </span>
      </Link>

      <div className="flex flex-1 flex-col p-5 sm:p-6">
        <div className="flex min-h-11 items-center justify-between gap-3">
          <div className="flex min-w-0 items-center gap-3">
            {clientLogo ? (
              <span className="relative h-10 w-10 shrink-0 overflow-hidden rounded-xl border border-line bg-white p-1.5">
                <Image src={clientLogo} alt={`${project.clientName} logo`} fill sizes="40px" className="object-contain" />
              </span>
            ) : (
              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-blue/8 text-sm font-extrabold text-blue">
                {project.clientName.slice(0, 1).toUpperCase()}
              </span>
            )}
            <div className="min-w-0">
              <h2 className="truncate text-[18px] font-extrabold leading-tight text-navy">{project.title}</h2>
              <p className="mt-1 truncate text-xs font-medium text-muted">{project.industry || project.clientName}</p>
            </div>
          </div>
          <span className="hidden shrink-0 rounded-full bg-ice px-2.5 py-1 text-[10px] font-semibold text-muted sm:inline-flex">
            {project.category.name}
          </span>
        </div>

        <p className="mt-4 line-clamp-3 min-h-[4.5rem] text-[14px] leading-relaxed text-muted">
          {project.shortDescription}
        </p>

        {project.servicesProvided.length > 0 && (
          <ul aria-label="Services provided" className="mt-4 flex flex-wrap gap-2">
            {project.servicesProvided.slice(0, 3).map((service) => (
              <li key={service} className="rounded-full border border-blue/10 bg-blue/[0.04] px-2.5 py-1 text-[11px] font-medium text-navy/75">
                {service}
              </li>
            ))}
            {project.servicesProvided.length > 3 && (
              <li className="rounded-full bg-ice px-2.5 py-1 text-[11px] font-medium text-muted">
                +{project.servicesProvided.length - 3}
              </li>
            )}
          </ul>
        )}

        <div className="mt-auto flex flex-wrap items-center gap-x-5 gap-y-3 border-t border-line/70 pt-5">
          <Link href={`/portfolio/${project.slug}`} className="inline-flex min-h-11 items-center gap-2 text-[13px] font-bold text-blue transition-colors hover:text-violet">
            View Case Study <ArrowUpRight size={16} aria-hidden="true" />
          </Link>
          {project.liveWebsiteUrl && (
            <a href={project.liveWebsiteUrl} target="_blank" rel="noopener noreferrer" className="inline-flex min-h-11 items-center gap-2 text-[13px] font-semibold text-muted transition-colors hover:text-navy">
              Visit Website <ExternalLink size={14} aria-hidden="true" />
            </a>
          )}
        </div>
      </div>
    </article>
  );
}
