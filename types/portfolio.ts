export type PortfolioStatus = "draft" | "published" | "archived";

export type PortfolioMediaKind =
  | "cover"
  | "client_logo"
  | "desktop"
  | "mobile"
  | "gallery"
  | "video";

export interface PortfolioCategory {
  id: string;
  name: string;
  slug: string;
  isActive: boolean;
  sortOrder: number;
}

export interface PortfolioMedia {
  id: string;
  kind: PortfolioMediaKind;
  storagePath?: string;
  videoUrl?: string;
  altText: string;
  sortOrder: number;
  focalX: number;
  focalY: number;
  zoom: number;
  url: string;
}

export interface PortfolioProject {
  id: string;
  title: string;
  slug: string;
  clientName: string;
  industry: string;
  category: PortfolioCategory;
  shortDescription: string;
  detailedDescription: string;
  projectStartDate: string | null;
  completionDate: string | null;
  status: PortfolioStatus;
  liveWebsiteUrl: string | null;
  clientRequirements: string;
  challenges: string;
  developmentApproach: string;
  solutionsDelivered: string;
  clientTestimonial: string;
  keyFeatures: string[];
  servicesProvided: string[];
  technologies: string[];
  verifiedResults: string;
  seoTitle: string | null;
  metaDescription: string | null;
  ogImageUrl: string | null;
  canonicalUrl: string | null;
  noIndex: boolean;
  featured: boolean;
  displayOrder: number;
  clientPermissionConfirmed: boolean;
  clientLogoUrl: string | null;
  media: PortfolioMedia[];
  createdAt: string;
  updatedAt: string;
}
