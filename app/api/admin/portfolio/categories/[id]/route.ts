import { NextResponse } from "next/server";
import { z } from "zod";
import { requireAdminAuth } from "@/lib/security";
import { getPortfolioServerClient } from "@/lib/portfolio";

type RouteContext = { params: Promise<{ id: string }> };

export async function PATCH(request: Request, { params }: RouteContext) {
  const auth = await requireAdminAuth(request);
  if (!auth.authenticated) return auth.errorResponse;
  try {
    const { id } = await params;
    const body = z.object({ isActive: z.boolean() }).safeParse(await request.json());
    if (!body.success) return NextResponse.json({ success: false, error: "A valid active state is required." }, { status: 400 });
    const { error } = await getPortfolioServerClient()
      .from("portfolio_categories")
      .update({ is_active: body.data.isActive })
      .eq("id", id);
    if (error) return NextResponse.json({ success: false, error: error.message }, { status: 400 });
    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("[portfolio admin] Category update failed:", error);
    return NextResponse.json({ success: false, error: "Could not update category." }, { status: 503 });
  }
}
