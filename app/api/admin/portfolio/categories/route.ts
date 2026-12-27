import { NextResponse } from "next/server";
import { z } from "zod";
import { requireAdminAuth } from "@/lib/security";
import { getPortfolioCategories, getPortfolioServerClient } from "@/lib/portfolio";

const categorySchema = z.object({
  name: z.string().trim().min(2).max(100),
  slug: z.string().trim().min(2).max(120).regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/),
});

export async function GET(request: Request) {
  const auth = await requireAdminAuth(request);
  if (!auth.authenticated) return auth.errorResponse;
  try {
    return NextResponse.json({ success: true, categories: await getPortfolioCategories(true) }, {
      headers: { "Cache-Control": "no-store" },
    });
  } catch (error) {
    console.error("[portfolio admin] Category list failed:", error);
    return NextResponse.json({ success: false, error: "Could not load categories." }, { status: 503 });
  }
}

export async function POST(request: Request) {
  const auth = await requireAdminAuth(request);
  if (!auth.authenticated) return auth.errorResponse;
  try {
    const parsed = categorySchema.safeParse(await request.json());
    if (!parsed.success) {
      return NextResponse.json({ success: false, error: parsed.error.issues[0]?.message || "Invalid category." }, { status: 400 });
    }
    const { data, error } = await getPortfolioServerClient()
      .from("portfolio_categories")
      .insert({ ...parsed.data, sort_order: 100 })
      .select("id,name,slug,is_active,sort_order")
      .single();
    if (error) return NextResponse.json({ success: false, error: error.message }, { status: 400 });
    return NextResponse.json({ success: true, category: data }, { status: 201 });
  } catch (error) {
    console.error("[portfolio admin] Category create failed:", error);
    return NextResponse.json({ success: false, error: "Could not create category." }, { status: 503 });
  }
}
