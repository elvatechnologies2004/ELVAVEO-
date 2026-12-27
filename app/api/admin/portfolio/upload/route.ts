import { NextResponse } from "next/server";
import { randomUUID } from "node:crypto";
import { requireAdminAuth } from "@/lib/security";
import { getPortfolioServerClient } from "@/lib/portfolio";
import { getPortfolioImageType, isValidPortfolioImage } from "@/lib/portfolioImages";
import { checkRateLimit, getClientIp } from "@/lib/rateLimit";

export const runtime = "nodejs";

const MAX_FILE_SIZE = 20 * 1024 * 1024;

export async function POST(request: Request) {
  const auth = await requireAdminAuth(request);
  if (!auth.authenticated) return auth.errorResponse;
  const limit = checkRateLimit(`portfolio-upload:${getClientIp(request)}`, 15, 60);
  if (!limit.success) {
    return NextResponse.json(
      { success: false, error: `Upload limit reached. Try again in ${limit.resetSeconds} seconds.` },
      { status: 429, headers: { "Retry-After": String(limit.resetSeconds) } }
    );
  }

  try {
    const formData = await request.formData();
    const file = formData.get("file");
    if (!(file instanceof File)) {
      return NextResponse.json({ success: false, error: "Select an image file to upload." }, { status: 400 });
    }
    if (file.size === 0 || file.size > MAX_FILE_SIZE) {
      return NextResponse.json({ success: false, error: "Images must be between 1 byte and 20 MB." }, { status: 400 });
    }

    const mime = file.type.toLowerCase();
    const imageType = getPortfolioImageType(mime);
    if (!imageType) {
      return NextResponse.json({ success: false, error: "Only JPEG, PNG, WebP, and AVIF images are accepted." }, { status: 400 });
    }
    const bytes = Buffer.from(await file.arrayBuffer());
    if (!isValidPortfolioImage(mime, bytes)) {
      return NextResponse.json({ success: false, error: "The image content does not match its declared file type." }, { status: 400 });
    }

    const storagePath = `assets/${randomUUID()}.${imageType.extension}`;
    const { error } = await getPortfolioServerClient()
      .storage.from("portfolio-media")
      .upload(storagePath, bytes, { contentType: mime, upsert: false });
    if (error) {
      console.error("[portfolio upload] Storage upload failed:", error.message);
      return NextResponse.json(
        { success: false, error: "Could not save the image. Confirm the portfolio migration and private storage bucket are installed." },
        { status: 503 }
      );
    }
    return NextResponse.json({ success: true, storagePath }, { status: 201 });
  } catch (error) {
    console.error("[portfolio upload] Upload failed:", error);
    return NextResponse.json({ success: false, error: "Portfolio image upload failed." }, { status: 500 });
  }
}

export async function DELETE(request: Request) {
  const auth = await requireAdminAuth(request);
  if (!auth.authenticated) return auth.errorResponse;
  try {
    const body: unknown = await request.json();
    if (
      !body ||
      typeof body !== "object" ||
      !("storagePath" in body) ||
      typeof body.storagePath !== "string" ||
      !/^assets\/[0-9a-f-]{36}\.(jpg|png|webp|avif)$/i.test(body.storagePath)
    ) {
      return NextResponse.json({ success: false, error: "Invalid portfolio storage path." }, { status: 400 });
    }
    const { error } = await getPortfolioServerClient()
      .storage.from("portfolio-media").remove([body.storagePath]);
    if (error) {
      console.error("[portfolio upload] Private image deletion failed:", error.message);
      return NextResponse.json({ success: false, error: "Could not delete uploaded image." }, { status: 503 });
    }
    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("[portfolio upload] Image deletion failed:", error);
    return NextResponse.json({ success: false, error: "Could not delete uploaded image." }, { status: 503 });
  }
}
