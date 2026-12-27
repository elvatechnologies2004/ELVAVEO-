import { NextResponse } from "next/server";
import { revalidatePath, revalidateTag } from "next/cache";
import { requireAdminAuth } from "@/lib/security";
import { FEATURED_PORTFOLIO_CACHE_TAG, getAdminPortfolioProject, getPortfolioServerClient } from "@/lib/portfolio";
import { saveAdminPortfolioProject } from "@/lib/portfolioAdmin";
import { portfolioProjectSchema } from "@/lib/portfolioValidation";

export const dynamic = "force-dynamic";

type RouteContext = { params: Promise<{ id: string }> };

export async function GET(request: Request, { params }: RouteContext) {
  const auth = await requireAdminAuth(request);
  if (!auth.authenticated) return auth.errorResponse;
  try {
    const { id } = await params;
    const project = await getAdminPortfolioProject(id);
    if (!project) return NextResponse.json({ success: false, error: "Project not found." }, { status: 404 });
    return NextResponse.json({ success: true, project }, { headers: { "Cache-Control": "no-store" } });
  } catch (error) {
    console.error("[portfolio admin] Read failed:", error);
    return NextResponse.json({ success: false, error: "Could not load project." }, { status: 503 });
  }
}

export async function PATCH(request: Request, { params }: RouteContext) {
  const auth = await requireAdminAuth(request);
  if (!auth.authenticated) return auth.errorResponse;
  try {
    const { id } = await params;
    const body: unknown = await request.json();
    const parsed = portfolioProjectSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ success: false, error: parsed.error.issues[0]?.message || "Invalid project." }, { status: 400 });
    }

    const current = await getPortfolioServerClient().from("portfolio_projects").select("id").eq("id", id).maybeSingle();
    if (current.error) throw new Error(current.error.message);
    if (!current.data) return NextResponse.json({ success: false, error: "Project not found." }, { status: 404 });

    await saveAdminPortfolioProject(id, parsed.data);
    revalidateTag(FEATURED_PORTFOLIO_CACHE_TAG, { expire: 0 });
    revalidatePath("/portfolio");
    revalidatePath("/");
    revalidatePath("/sitemap.xml");
    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("[portfolio admin] Update failed:", error);
    const message = error instanceof Error ? error.message : "Could not update project.";
    return NextResponse.json({ success: false, error: message }, { status: 400 });
  }
}

export async function DELETE(request: Request, { params }: RouteContext) {
  const auth = await requireAdminAuth(request);
  if (!auth.authenticated) return auth.errorResponse;
  try {
    const { id } = await params;
    const client = getPortfolioServerClient();
    const { data: media, error: mediaError } = await client
      .from("portfolio_media")
      .select("storage_path")
      .eq("project_id", id);
    if (mediaError) throw new Error(mediaError.message);
    const { error } = await client.from("portfolio_projects").delete().eq("id", id);
    if (error) throw new Error(error.message);
    const paths = (media || []).flatMap((item) => item.storage_path ? [item.storage_path] : []);
    if (paths.length) {
      const { error: storageError } = await client.storage.from("portfolio-media").remove(paths);
      if (storageError) console.error("[portfolio] Project deleted, but private media cleanup failed:", storageError.message);
    }
    revalidateTag(FEATURED_PORTFOLIO_CACHE_TAG, { expire: 0 });
    revalidatePath("/portfolio");
    revalidatePath("/");
    revalidatePath("/sitemap.xml");
    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("[portfolio admin] Delete failed:", error);
    return NextResponse.json({ success: false, error: error instanceof Error ? error.message : "Could not delete project." }, { status: 400 });
  }
}
