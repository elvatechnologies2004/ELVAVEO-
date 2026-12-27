import type { MetadataRoute } from "next";
import { APP_ROUTES, SITE_URL } from "@/lib/constants";
import { getPublishedPortfolioProjects } from "@/lib/portfolio";

export const dynamic = "force-dynamic";

/**
 * Dynamic sitemap generated from the shared route table, so a new page can
 * never be added to the site without also appearing here.
 */
export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const lastModified = new Date();

  const staticRoutes = APP_ROUTES.map((route) => ({
    url: `${SITE_URL}${route.path}`,
    lastModified,
    changeFrequency: route.changeFrequency,
    priority: route.priority,
  }));
  try {
    const projects = await getPublishedPortfolioProjects();
    return [
      ...staticRoutes,
      ...projects
        .filter((project) => !project.noIndex)
        .map((project) => ({
          url: `${SITE_URL}/portfolio/${project.slug}`,
          lastModified: project.updatedAt ? new Date(project.updatedAt) : lastModified,
          changeFrequency: "monthly" as const,
          priority: 0.6,
        })),
    ];
  } catch (error) {
    console.error("[sitemap] Could not load published portfolio projects:", error);
    return staticRoutes;
  }
}
