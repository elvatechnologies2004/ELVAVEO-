import { NextResponse } from "next/server";
import { randomUUID } from "node:crypto";
import { requireAdminAuth } from "@/lib/security";
import { getAdminPortfolioProject, getPortfolioServerClient } from "@/lib/portfolio";
import { saveAdminPortfolioProject } from "@/lib/portfolioAdmin";
import type { PortfolioProjectInput } from "@/lib/portfolioValidation";

type RouteContext = { params: Promise<{ id: string }> };

export async function POST(request: Request, { params }: RouteContext) {
  const auth = await requireAdminAuth(request);
  if (!auth.authenticated) return auth.errorResponse;

  const copiedPaths: string[] = [];
  try {
    const { id } = await params;
    const project = await getAdminPortfolioProject(id);
    if (!project) return NextResponse.json({ success: false, error: "Project not found." }, { status: 404 });
    const client = getPortfolioServerClient();
    const media: PortfolioProjectInput["media"] = [];

    for (const item of project.media) {
      let storagePath = item.storagePath;
      if (storagePath) {
        const extension = storagePath.split(".").pop();
        const copyPath = `assets/${randomUUID()}.${extension}`;
        const { error } = await client.storage.from("portfolio-media").copy(storagePath, copyPath);
        if (error) throw new Error(`Could not copy private project media: ${error.message}`);
        copiedPaths.push(copyPath);
        storagePath = copyPath;
      }
      media.push({
        kind: item.kind,
        storagePath,
        videoUrl: item.videoUrl,
        altText: item.altText,
        sortOrder: item.sortOrder,
        focalX: item.focalX,
        focalY: item.focalY,
        zoom: item.zoom,
      });
    }

    const payload: PortfolioProjectInput = {
      title: `${project.title} (Copy)`.slice(0, 180),
      slug: `${project.slug.slice(0, 188)}-copy-${randomUUID().slice(0, 8)}`,
      clientName: project.clientName,
      industry: project.industry,
      categoryId: project.category.id,
      shortDescription: project.shortDescription,
      detailedDescription: project.detailedDescription,
      projectStartDate: project.projectStartDate,
      completionDate: project.completionDate,
      status: "draft",
      liveWebsiteUrl: project.liveWebsiteUrl || "",
      clientRequirements: project.clientRequirements,
      challenges: project.challenges,
      developmentApproach: project.developmentApproach,
      solutionsDelivered: project.solutionsDelivered,
      clientTestimonial: project.clientTestimonial,
      keyFeatures: project.keyFeatures,
      servicesProvided: project.servicesProvided,
      technologies: project.technologies,
      verifiedResults: project.verifiedResults,
      seoTitle: "",
      metaDescription: project.metaDescription || "",
      ogImageUrl: "",
      canonicalUrl: "",
      noIndex: false,
      featured: false,
      displayOrder: project.displayOrder,
      clientPermissionConfirmed: false,
      media,
    };
    const duplicateId = await saveAdminPortfolioProject(undefined, payload);
    return NextResponse.json({ success: true, id: duplicateId }, { status: 201 });
  } catch (error) {
    if (copiedPaths.length) {
      const { error: cleanupError } = await getPortfolioServerClient()
        .storage.from("portfolio-media").remove(copiedPaths);
      if (cleanupError) console.error("[portfolio] Duplicate failed; copied storage cleanup failed:", cleanupError.message);
    }
    console.error("[portfolio admin] Duplicate failed:", error);
    return NextResponse.json(
      { success: false, error: error instanceof Error ? error.message : "Could not duplicate project." },
      { status: 400 }
    );
  }
}
