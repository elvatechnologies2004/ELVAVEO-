import "server-only";
import { getPortfolioServerClient } from "@/lib/portfolio";
import type { PortfolioProjectInput } from "@/lib/portfolioValidation";
import type { PortfolioMediaKind, PortfolioStatus } from "@/types/portfolio";

export async function saveAdminPortfolioProject(
  projectId: string | undefined,
  input: PortfolioProjectInput
): Promise<string> {
  const client = getPortfolioServerClient();
  const { data: category, error: categoryError } = await client
    .from("portfolio_categories")
    .select("id")
    .eq("id", input.categoryId)
    .maybeSingle();
  if (categoryError) throw new Error(`Could not verify project category: ${categoryError.message}`);
  if (!category) throw new Error("The selected project category does not exist.");

  let oldMedia: Array<{ id: string; storage_path: string | null }> = [];
  if (projectId) {
    const { data, error } = await client.from("portfolio_media").select("id,storage_path").eq("project_id", projectId);
    if (error) throw new Error(`Could not load existing project media: ${error.message}`);
    oldMedia = (data || []) as typeof oldMedia;
    const requestedIds = input.media.flatMap((item) => item.id ? [item.id] : []);
    if (requestedIds.some((id) => !oldMedia.some((item) => item.id === id))) {
      throw new Error("One or more selected media items do not belong to this project.");
    }
  }

  const values = {
    category_id: input.categoryId,
    title: input.title,
    slug: input.slug,
    client_name: input.clientName,
    industry: input.industry,
    short_description: input.shortDescription,
    detailed_description: input.detailedDescription,
    project_start_date: input.projectStartDate || null,
    completion_date: input.completionDate || null,
    status: input.status as PortfolioStatus,
    live_website_url: input.liveWebsiteUrl || null,
    client_requirements: input.clientRequirements,
    challenges: input.challenges,
    development_approach: input.developmentApproach,
    solutions_delivered: input.solutionsDelivered,
    client_testimonial: input.clientTestimonial,
    key_features: input.keyFeatures,
    services_provided: input.servicesProvided,
    verified_results: input.verifiedResults,
    seo_title: input.seoTitle || null,
    meta_description: input.metaDescription || null,
    og_image_url: input.ogImageUrl || null,
    canonical_url: input.canonicalUrl || null,
    no_index: input.noIndex,
    featured: input.featured,
    display_order: input.displayOrder,
    client_permission_confirmed: input.clientPermissionConfirmed,
  };
  const projectQuery = projectId
    ? client.from("portfolio_projects").update(values).eq("id", projectId).select("id").single()
    : client.from("portfolio_projects").insert(values).select("id").single();
  const { data: savedProject, error: projectError } = await projectQuery;
  if (projectError) throw new Error(`Could not save portfolio project: ${projectError.message}`);
  const savedId = savedProject.id as string;

  const techNames = [...new Set(input.technologies.map((name) => name.trim()).filter(Boolean))];
  if (techNames.length) {
    const { error } = await client.from("portfolio_technologies").upsert(
      techNames.map((name) => ({ name })),
      { onConflict: "name", ignoreDuplicates: true }
    );
    if (error) throw new Error(`Could not save project technologies: ${error.message}`);
  }
  const techRows = techNames.length
    ? await client.from("portfolio_technologies").select("id,name").in("name", techNames)
    : { data: [], error: null };
  if (techRows.error) throw new Error(`Could not load project technologies: ${techRows.error.message}`);
  const { error: removeTechnologyError } = await client
    .from("portfolio_project_technologies")
    .delete()
    .eq("project_id", savedId);
  if (removeTechnologyError) throw new Error(`Could not update project technologies: ${removeTechnologyError.message}`);
  if (techRows.data?.length) {
    const { error } = await client.from("portfolio_project_technologies").insert(
      techRows.data.map((tech) => ({ project_id: savedId, technology_id: tech.id }))
    );
    if (error) throw new Error(`Could not attach project technologies: ${error.message}`);
  }

  const savedMediaIds: string[] = [];
  for (const item of input.media) {
    const mediaValues = {
      project_id: savedId,
      kind: item.kind as PortfolioMediaKind,
      storage_path: item.storagePath || null,
      video_url: item.videoUrl || null,
      alt_text: item.altText,
      sort_order: item.sortOrder,
      focal_x: item.focalX,
      focal_y: item.focalY,
      zoom: item.zoom,
    };
    const mediaQuery = item.id
      ? client.from("portfolio_media").update(mediaValues).eq("id", item.id).select("id").single()
      : client.from("portfolio_media").insert(mediaValues).select("id").single();
    const { data, error } = await mediaQuery;
    if (error) throw new Error(`Could not save project media: ${error.message}`);
    savedMediaIds.push(data.id as string);
  }

  const removed = oldMedia.filter((item) => !savedMediaIds.includes(item.id));
  if (removed.length) {
    const { error } = await client.from("portfolio_media").delete().in("id", removed.map((item) => item.id));
    if (error) throw new Error(`Could not remove deleted project media: ${error.message}`);
  }
  const updatedPaths = oldMedia.flatMap((item) => {
    const replacement = input.media.find((next) => next.id === item.id);
    return item.storage_path && replacement && replacement.storagePath !== item.storage_path
      ? [item.storage_path]
      : [];
  });
  const pathsToDelete = [
    ...removed.flatMap((item) => item.storage_path ? [item.storage_path] : []),
    ...updatedPaths,
  ];
  if (pathsToDelete.length) {
    const { error: storageError } = await client.storage.from("portfolio-media").remove(pathsToDelete);
    if (storageError) console.error("[portfolio] Media metadata changed, but private storage cleanup failed:", storageError.message);
  }
  return savedId;
}
