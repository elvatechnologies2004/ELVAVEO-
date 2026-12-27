import { NextResponse } from "next/server";
import { revalidatePath, revalidateTag } from "next/cache";
import { requireAdminAuth } from "@/lib/security";
import { FEATURED_PORTFOLIO_CACHE_TAG, getAdminPortfolioProjects, getPortfolioCategories } from "@/lib/portfolio";
import { saveAdminPortfolioProject } from "@/lib/portfolioAdmin";
import { portfolioProjectSchema } from "@/lib/portfolioValidation";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  const auth = await requireAdminAuth(request);
  if (!auth.authenticated) return auth.errorResponse;
  try {
    const [projects, categories] = await Promise.all([
      getAdminPortfolioProjects(),
      getPortfolioCategories(true),
    ]);
    return NextResponse.json({ success: true, projects, categories }, { headers: { "Cache-Control": "no-store" } });
  } catch (error) {
    console.error("[portfolio admin] List failed:", error);
    return NextResponse.json(
      { success: false, error: error instanceof Error ? error.message : "Could not load portfolio." },
      { status: 503 }
    );
  }
}

export async function POST(request: Request) {
  const auth = await requireAdminAuth(request);
  if (!auth.authenticated) return auth.errorResponse;
  try {
    const body: unknown = await request.json();
    const parsed = portfolioProjectSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ success: false, error: parsed.error.issues[0]?.message || "Invalid project." }, { status: 400 });
    }
    const id = await saveAdminPortfolioProject(undefined, parsed.data);
    revalidateTag(FEATURED_PORTFOLIO_CACHE_TAG, { expire: 0 });
    revalidatePath("/portfolio");
    revalidatePath("/");
    revalidatePath("/sitemap.xml");
    return NextResponse.json({ success: true, id }, { status: 201 });
  } catch (error) {
    console.error("[portfolio admin] Create failed:", error);
    const message = error instanceof Error ? error.message : "Could not create project.";
    return NextResponse.json({ success: false, error: message }, { status: message.includes("not configured") ? 503 : 400 });
  }
}
