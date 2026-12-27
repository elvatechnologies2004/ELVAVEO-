import type { PortfolioProject } from "../types/portfolio";

export interface PortfolioHeroSlide {
  id: string;
  cacheKey: string;
  src: string;
  alt: string;
  focalX: number;
  focalY: number;
  zoom: number;
}

export function buildPortfolioHeroSlides(
  projects: readonly Pick<PortfolioProject, "title" | "media">[]
): PortfolioHeroSlide[] {
  const seenSources = new Set<string>();
  const slides: PortfolioHeroSlide[] = [];

  for (const project of projects) {
    const cover = project.media.find((media) => media.kind === "cover");
    const gallery = project.media.filter((media) => media.kind === "gallery");

    for (const media of [...(cover ? [cover] : []), ...gallery]) {
      const source = media.url.trim();
      const sourceKey = media.storagePath?.trim() || source;
      if (!source || seenSources.has(sourceKey)) continue;
      seenSources.add(sourceKey);

      slides.push({
        id: media.id,
        cacheKey: `${media.id}:${sourceKey}`,
        src: source,
        alt: media.altText || `${project.title} project image`,
        focalX: media.focalX,
        focalY: media.focalY,
        zoom: media.zoom,
      });
    }
  }

  return slides;
}
