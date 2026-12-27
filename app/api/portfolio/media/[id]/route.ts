import { NextResponse } from "next/server";
import { ADMIN_COOKIE_NAME, requireAdminAuth } from "@/lib/security";
import { getPortfolioMediaForDelivery } from "@/lib/portfolio";

type RouteContext = { params: Promise<{ id: string }> };
const PRIVATE_NO_STORE = { "Cache-Control": "private, no-store" };

export async function GET(request: Request, { params }: RouteContext) {
  const { id } = await params;
  if (!/^[0-9a-f-]{36}$/i.test(id)) {
    return new NextResponse("Not found", { status: 404, headers: PRIVATE_NO_STORE });
  }

  const hasAdminCookie = (request.headers.get("cookie") || "").split(";").some((part) =>
    part.trim().startsWith(`${ADMIN_COOKIE_NAME}=`)
  );
  const auth = hasAdminCookie ? await requireAdminAuth(request) : null;
  const allowDraft = auth?.authenticated === true;

  try {
    const file = await getPortfolioMediaForDelivery(id, allowDraft);
    if (!file) return new NextResponse("Not found", { status: 404, headers: PRIVATE_NO_STORE });
    const type = file.type.toLowerCase();
    if (!["image/jpeg", "image/png", "image/webp", "image/avif"].includes(type)) {
      return new NextResponse("Unsupported media", { status: 415, headers: PRIVATE_NO_STORE });
    }
    return new NextResponse(await file.arrayBuffer(), {
      headers: {
        "Content-Type": type,
        "Content-Length": String(file.size),
        "Content-Disposition": "inline",
        "X-Content-Type-Options": "nosniff",
        "Cache-Control": "private, no-store",
      },
    });
  } catch (error) {
    console.error("[portfolio media] Delivery failed:", error);
    return NextResponse.json({ error: "Portfolio media is temporarily unavailable." }, { status: 503, headers: PRIVATE_NO_STORE });
  }
}
