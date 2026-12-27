import "server-only";
import { unstable_cache } from "next/cache";
import { getSupabaseClient } from "@/lib/supabase";
import type {
  PortfolioCategory,
  PortfolioMedia,
  PortfolioProject,
  PortfolioStatus,
} from "@/types/portfolio";

type RawRow = Record<string, unknown>;

const PUBLIC_PROJECT_FIELDS =
  "id,title,slug,client_name,industry,category_id,short_description,detailed_description,project_start_date,completion_date,status,live_website_url,client_requirements,challenges,development_approach,solutions_delivered,client_testimonial,key_features,services_provided,verified_results,seo_title,meta_description,og_image_url,canonical_url,no_index,featured,display_order,client_permission_confirmed,client_logo_url,created_at,updated_at,category:portfolio_categories(id,name,slug,is_active,sort_order)";

function requiredClient() {
  const client = getSupabaseClient();
  if (!client) {
    throw new Error("Portfolio database is not configured. Configure Supabase and apply the portfolio migration.");
  }
  return client;
}

function text(value: unknown): string {
  return typeof value === "string" ? value : "";
}

function nullableText(value: unknown): string | null {
  return typeof value === "string" && value ? value : null;
}

function stringList(value: unknown): string[] {
  return Array.isArray(value) ? value.filter((item): item is string => typeof item === "string") : [];
}

function mapCategory(row: RawRow): PortfolioCategory {
  return {
    id: text(row.id),
    name: text(row.name),
    slug: text(row.slug),
    isActive: row.is_active === true,
    sortOrder: Number(row.sort_order) || 0,
  };
}

function mapMedia(row: RawRow): PortfolioMedia {
  const id = text(row.id);
  const kind = text(row.kind) as PortfolioMedia["kind"];
  const storagePath = nullableText(row.storage_path) || undefined;
  const videoUrl = nullableText(row.video_url) || undefined;
  return {
    id,
    kind,
    storagePath,
    videoUrl,
    altText: text(row.alt_text),
    sortOrder: Number(row.sort_order) || 0,
    focalX: Number(row.focal_x) || 50,
    focalY: Number(row.focal_y) || 50,
    zoom: Number(row.zoom) || 1,
    url: videoUrl || (kind === "video" ? "" : `/api/portfolio/media/${id}`),
  };
}

function mapProject(row: RawRow, media: PortfolioMedia[], technologies: string[]): PortfolioProject {
  const categoryRow = row.category as RawRow | null;
  if (!categoryRow) throw new Error(`Portfolio project ${text(row.id)} has no category.`);
  return {
    id: text(row.id),
    title: text(row.title),
    slug: text(row.slug),
    clientName: text(row.client_name),
    industry: text(row.industry),
    category: mapCategory(categoryRow),
    shortDescription: text(row.short_description),
    detailedDescription: text(row.detailed_description),
    projectStartDate: nullableText(row.project_start_date),
    completionDate: nullableText(row.completion_date),
    status: text(row.status) as PortfolioStatus,
    liveWebsiteUrl: nullableText(row.live_website_url),
    clientRequirements: text(row.client_requirements),
    challenges: text(row.challenges),
    developmentApproach: text(row.development_approach),
    solutionsDelivered: text(row.solutions_delivered),
    clientTestimonial: text(row.client_testimonial),
    keyFeatures: stringList(row.key_features),
    servicesProvided: stringList(row.services_provided),
    technologies,
    verifiedResults: text(row.verified_results),
    seoTitle: nullableText(row.seo_title),
    metaDescription: nullableText(row.meta_description),
    ogImageUrl: nullableText(row.og_image_url),
    canonicalUrl: nullableText(row.canonical_url),
    noIndex: row.no_index === true,
    featured: row.featured === true,
    displayOrder: Number(row.display_order) || 0,
    clientPermissionConfirmed: row.client_permission_confirmed === true,
    clientLogoUrl: nullableText(row.client_logo_url),
    media: media.sort((a, b) => a.sortOrder - b.sortOrder),
    createdAt: text(row.created_at),
    updatedAt: text(row.updated_at),
  };
}

async function mapProjects(rows: RawRow[]): Promise<PortfolioProject[]> {
  if (rows.length === 0) return [];
  const client = requiredClient();
  const ids = rows.map((row) => text(row.id));
  const [mediaResult, technologyResult] = await Promise.all([
    client.from("portfolio_media").select("*").in("project_id", ids).order("sort_order"),
    client
      .from("portfolio_project_technologies")
      .select("project_id,technology:portfolio_technologies(name)")
      .in("project_id", ids),
  ]);
  if (mediaResult.error) throw new Error(`Could not load portfolio media: ${mediaResult.error.message}`);
  if (technologyResult.error) throw new Error(`Could not load portfolio technologies: ${technologyResult.error.message}`);

  const mediaByProject = new Map<string, PortfolioMedia[]>();
  for (const raw of (mediaResult.data || []) as RawRow[]) {
    const projectId = text(raw.project_id);
    mediaByProject.set(projectId, [...(mediaByProject.get(projectId) || []), mapMedia(raw)]);
  }
  const techByProject = new Map<string, string[]>();
  for (const relation of (technologyResult.data || []) as RawRow[]) {
    const tech = relation.technology as RawRow | null;
    const projectId = text(relation.project_id);
    if (tech) techByProject.set(projectId, [...(techByProject.get(projectId) || []), text(tech.name)]);
  }

  return rows.map((row) => {
    const projectId = text(row.id);
    return mapProject(row, mediaByProject.get(projectId) || [], techByProject.get(projectId) || []);
  });
}

export async function getPortfolioCategories(includeInactive = false): Promise<PortfolioCategory[]> {
  const query = requiredClient()
    .from("portfolio_categories")
    .select("id,name,slug,is_active,sort_order")
    .order("sort_order")
    .order("name");
  const { data, error } = includeInactive ? await query : await query.eq("is_active", true);
  if (error) throw new Error(`Could not load portfolio categories: ${error.message}`);
  return ((data || []) as RawRow[]).map(mapCategory);
}

export async function getPublishedPortfolioProjects(options?: {
  featured?: boolean;
  limit?: number;
}): Promise<PortfolioProject[]> {
  let query = requiredClient()
    .from("portfolio_projects")
    .select(PUBLIC_PROJECT_FIELDS)
    .eq("status", "published")
    .eq("client_permission_confirmed", true)
    .order("featured", { ascending: false })
    .order("display_order")
    .order("created_at", { ascending: false });
  if (options?.featured) query = query.eq("featured", true);
  if (options?.limit) query = query.limit(options.limit);
  const { data, error } = await query;
  if (error) throw new Error(`Could not load published portfolio projects: ${error.message}`);
  return mapProjects((data || []) as RawRow[]);
}

export const FEATURED_PORTFOLIO_CACHE_TAG = "featured-portfolio-projects";

export const getCachedFeaturedPortfolioProjects = unstable_cache(
  () => getPublishedPortfolioProjects({ featured: true, limit: 3 }),
  ["featured-portfolio-projects"],
  { revalidate: 300, tags: [FEATURED_PORTFOLIO_CACHE_TAG] }
);

export async function getPublishedPortfolioProject(slug: string): Promise<PortfolioProject | null> {
  const { data, error } = await requiredClient()
    .from("portfolio_projects")
    .select(PUBLIC_PROJECT_FIELDS)
    .eq("slug", slug)
    .eq("status", "published")
    .eq("client_permission_confirmed", true)
    .maybeSingle();
  if (error) throw new Error(`Could not load portfolio project: ${error.message}`);
  if (!data) return null;
  const projects = await mapProjects([data as RawRow]);
  return projects[0] || null;
}

export async function getAdminPortfolioProjects(): Promise<PortfolioProject[]> {
  const { data, error } = await requiredClient()
    .from("portfolio_projects")
    .select(PUBLIC_PROJECT_FIELDS)
    .order("display_order")
    .order("created_at", { ascending: false });
  if (error) throw new Error(`Could not load admin portfolio projects: ${error.message}`);
  return mapProjects((data || []) as RawRow[]);
}

export async function getAdminPortfolioProject(id: string): Promise<PortfolioProject | null> {
  const { data, error } = await requiredClient()
    .from("portfolio_projects")
    .select(PUBLIC_PROJECT_FIELDS)
    .eq("id", id)
    .maybeSingle();
  if (error) throw new Error(`Could not load admin portfolio project: ${error.message}`);
  if (!data) return null;
  const projects = await mapProjects([data as RawRow]);
  return projects[0] || null;
}

export async function getPortfolioMediaForDelivery(id: string, allowDraft = false) {
  const client = requiredClient();
  const { data: media, error } = await client
    .from("portfolio_media")
    .select("id,project_id,kind,storage_path,video_url")
    .eq("id", id)
    .maybeSingle();
  if (error) throw new Error(`Could not load portfolio media: ${error.message}`);
  if (!media || !media.storage_path) return null;

  const { data: project, error: projectError } = await client
    .from("portfolio_projects")
    .select("status,client_permission_confirmed")
    .eq("id", media.project_id)
    .maybeSingle();
  if (projectError) throw new Error(`Could not verify portfolio media visibility: ${projectError.message}`);
  if (
    !project ||
    (!allowDraft && (project.status !== "published" || project.client_permission_confirmed !== true))
  ) return null;

  const { data: file, error: downloadError } = await client.storage
    .from("portfolio-media")
    .download(media.storage_path);
  if (downloadError) throw new Error(`Could not download portfolio media: ${downloadError.message}`);
  return file;
}

export function getPortfolioServerClient() {
  return requiredClient();
}
