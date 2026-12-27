import { z } from "zod";

const secureUrl = z.string().trim().max(2048).refine((value) => {
  if (!value) return true;
  try {
    const url = new URL(value);
    return url.protocol === "https:" && !url.username && !url.password;
  } catch {
    return false;
  }
}, "Use a valid HTTPS URL.");

const mediaSchema = z.object({
  id: z.string().uuid().optional(),
  kind: z.enum(["cover", "client_logo", "desktop", "mobile", "gallery", "video"]),
  storagePath: z.string().regex(/^assets\/[0-9a-f-]{36}\.(jpg|png|webp|avif)$/i).optional(),
  videoUrl: secureUrl.optional(),
  altText: z.string().trim().min(1, "Add alternative text for each media item.").max(300),
  sortOrder: z.number().int().min(0).max(10000).default(0),
  focalX: z.number().min(0).max(100).default(50),
  focalY: z.number().min(0).max(100).default(50),
  zoom: z.number().min(1).max(3).default(1),
}).superRefine((media, ctx) => {
  const valid = media.kind === "video"
    ? Boolean(media.videoUrl) && !media.storagePath
    : Boolean(media.storagePath) && !media.videoUrl;
  if (!valid) ctx.addIssue({ code: "custom", message: "Choose an uploaded image or a valid video URL for each media item." });
});

export const portfolioProjectSchema = z.object({
  title: z.string().trim().min(1).max(180),
  slug: z.string().trim().min(1).max(200).regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, "Slug may contain lowercase letters, numbers, and hyphens."),
  clientName: z.string().trim().min(1).max(180),
  industry: z.string().trim().max(160).default(""),
  categoryId: z.string().uuid(),
  shortDescription: z.string().trim().max(600).default(""),
  detailedDescription: z.string().max(10000).default(""),
  projectStartDate: z.string().date().nullable().optional(),
  completionDate: z.string().date().nullable().optional(),
  status: z.enum(["draft", "published", "archived"]).default("draft"),
  liveWebsiteUrl: secureUrl.default(""),
  clientRequirements: z.string().max(6000).default(""),
  challenges: z.string().max(6000).default(""),
  developmentApproach: z.string().max(6000).default(""),
  solutionsDelivered: z.string().max(6000).default(""),
  clientTestimonial: z.string().max(3000).default(""),
  keyFeatures: z.array(z.string().trim().min(1).max(180)).max(40).default([]),
  servicesProvided: z.array(z.string().trim().min(1).max(180)).max(40).default([]),
  technologies: z.array(z.string().trim().min(1).max(100)).max(40).default([]),
  verifiedResults: z.string().max(6000).default(""),
  seoTitle: z.string().trim().max(180).default(""),
  metaDescription: z.string().trim().max(320).default(""),
  ogImageUrl: z.string().trim().max(2048).default(""),
  canonicalUrl: secureUrl.default(""),
  noIndex: z.boolean().default(false),
  featured: z.boolean().default(false),
  displayOrder: z.number().int().min(0).max(100000).default(0),
  clientPermissionConfirmed: z.boolean().default(false),
  media: z.array(mediaSchema).max(100).default([]),
}).superRefine((project, ctx) => {
  if (project.status === "published" && !project.clientPermissionConfirmed) {
    ctx.addIssue({
      code: "custom",
      path: ["clientPermissionConfirmed"],
      message: "Confirm the client's permission before publishing this project.",
    });
  }
  if (project.status === "published" && !project.media.some((item) => item.kind === "cover")) {
    ctx.addIssue({ code: "custom", path: ["media"], message: "Add a cover image before publishing this project." });
  }
  if (
    project.projectStartDate &&
    project.completionDate &&
    project.completionDate < project.projectStartDate
  ) {
    ctx.addIssue({ code: "custom", path: ["completionDate"], message: "Completion date must not be before the project start date." });
  }
  if (project.ogImageUrl) {
    const isUploadedProjectMedia = project.media.some(
      (item) => item.id && `/api/portfolio/media/${item.id}` === project.ogImageUrl
    );
    if (!isUploadedProjectMedia && !secureUrl.safeParse(project.ogImageUrl).success) {
      ctx.addIssue({ code: "custom", path: ["ogImageUrl"], message: "Use a valid HTTPS URL or an image attached to this project." });
    }
  }
});

export type PortfolioProjectInput = z.infer<typeof portfolioProjectSchema>;
