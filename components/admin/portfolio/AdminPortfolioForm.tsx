"use client";

import { useEffect, useMemo, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowDown, ArrowUp, Eye, ImagePlus, Plus, Save, Trash2, Upload } from "lucide-react";
import PortfolioCard from "@/components/portfolio/PortfolioCard";
import type { PortfolioCategory, PortfolioMediaKind, PortfolioProject } from "@/types/portfolio";
import type { PortfolioProjectInput } from "@/lib/portfolioValidation";

type MediaDraft = PortfolioProjectInput["media"][number];

const blankProject = (categoryId = ""): PortfolioProjectInput => ({
  title: "",
  slug: "",
  clientName: "",
  industry: "",
  categoryId,
  shortDescription: "",
  detailedDescription: "",
  projectStartDate: null,
  completionDate: null,
  status: "draft",
  liveWebsiteUrl: "",
  clientRequirements: "",
  challenges: "",
  developmentApproach: "",
  solutionsDelivered: "",
  clientTestimonial: "",
  keyFeatures: [],
  servicesProvided: [],
  technologies: [],
  verifiedResults: "",
  seoTitle: "",
  metaDescription: "",
  ogImageUrl: "",
  canonicalUrl: "",
  noIndex: false,
  featured: false,
  displayOrder: 0,
  clientPermissionConfirmed: false,
  media: [],
});

function slugify(value: string) {
  return value.toLowerCase().trim().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
}

function fieldClass() {
  return "mt-1.5 min-h-11 w-full rounded-xl border border-line bg-white px-3.5 py-2.5 text-sm text-navy outline-none transition focus:border-blue focus:ring-2 focus:ring-blue/10";
}

function Field({
  label,
  children,
  hint,
}: {
  label: string;
  children: React.ReactNode;
  hint?: string;
}) {
  return (
    <label className="block text-xs font-bold text-navy">
      {label}
      {children}
      {hint && <span className="mt-1 block text-[11px] font-normal leading-relaxed text-muted">{hint}</span>}
    </label>
  );
}

export default function AdminPortfolioForm({ projectId }: { projectId?: string }) {
  const router = useRouter();
  const [form, setForm] = useState<PortfolioProjectInput>(blankProject());
  const [categories, setCategories] = useState<PortfolioCategory[]>([]);
  const [localPreviews, setLocalPreviews] = useState<Record<string, string>>({});
  const [slugEdited, setSlugEdited] = useState(false);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [showPreview, setShowPreview] = useState(false);
  const [mediaKind, setMediaKind] = useState<Exclude<PortfolioMediaKind, "video">>("cover");
  const [videoUrl, setVideoUrl] = useState("");
  const [videoLabel, setVideoLabel] = useState("");
  const [dragIndex, setDragIndex] = useState<number | null>(null);

  useEffect(() => {
    let active = true;
    async function load() {
      setLoading(true);
      try {
        const categoryResponse = await fetch("/api/admin/portfolio/categories", { cache: "no-store" });
        const categoryData = await categoryResponse.json();
        if (!categoryResponse.ok || !categoryData.success) throw new Error(categoryData.error || "Could not load project categories.");
        if (active) setCategories(categoryData.categories || []);
        if (projectId) {
          const response = await fetch(`/api/admin/portfolio/${projectId}`, { cache: "no-store" });
          const data = await response.json();
          if (!response.ok || !data.success || !data.project) throw new Error(data.error || "Could not load project.");
          if (active) {
            const project = data.project as PortfolioProject;
            setForm({
              title: project.title,
              slug: project.slug,
              clientName: project.clientName,
              industry: project.industry,
              categoryId: project.category.id,
              shortDescription: project.shortDescription,
              detailedDescription: project.detailedDescription,
              projectStartDate: project.projectStartDate,
              completionDate: project.completionDate,
              status: project.status,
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
              seoTitle: project.seoTitle || "",
              metaDescription: project.metaDescription || "",
              ogImageUrl: project.ogImageUrl || "",
              canonicalUrl: project.canonicalUrl || "",
              noIndex: project.noIndex,
              featured: project.featured,
              displayOrder: project.displayOrder,
              clientPermissionConfirmed: project.clientPermissionConfirmed,
              media: project.media.map(({ id, kind, storagePath, videoUrl, altText, sortOrder, focalX, focalY, zoom }) => ({
                id, kind, storagePath, videoUrl, altText, sortOrder, focalX, focalY, zoom,
              })),
            });
            setSlugEdited(true);
          }
        } else if (active && categoryData.categories?.[0]) {
          setForm((previous) => ({ ...previous, categoryId: categoryData.categories[0].id }));
        }
      } catch (loadError) {
        if (active) setError(loadError instanceof Error ? loadError.message : "Could not load the project form.");
      } finally {
        if (active) setLoading(false);
      }
    }
    void load();
    return () => { active = false; };
  }, [projectId]);

  const cover = useMemo(() => form.media.find((item) => item.kind === "cover"), [form.media]);
  const coverPreviewUrl = cover?.storagePath && localPreviews[cover.storagePath]
    ? localPreviews[cover.storagePath]
    : cover?.id ? `/api/portfolio/media/${cover.id}` : "";
  const activeCategories = categories.filter((category) => category.isActive || category.id === form.categoryId);

  function setValue<K extends keyof PortfolioProjectInput>(key: K, value: PortfolioProjectInput[K]) {
    setForm((previous) => ({ ...previous, [key]: value }));
  }

  function updateMedia(index: number, changes: Partial<MediaDraft>) {
    setForm((previous) => ({
      ...previous,
      media: previous.media.map((item, itemIndex) => itemIndex === index ? { ...item, ...changes } : item),
    }));
  }

  async function uploadImage(event: React.ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) return;
    setUploading(true);
    setError("");
    try {
      const body = new FormData();
      body.append("file", file);
      const response = await fetch("/api/admin/portfolio/upload", { method: "POST", body });
      const result = await response.json();
      if (!response.ok || !result.success || typeof result.storagePath !== "string") {
        throw new Error(result.error || "Could not upload image.");
      }
      const newPreview = URL.createObjectURL(file);
      const existingIndex = form.media.findIndex((item) => item.kind === mediaKind);
      if (existingIndex >= 0 && (mediaKind === "cover" || mediaKind === "client_logo")) {
        setLocalPreviews((current) => ({ ...current, [result.storagePath]: newPreview }));
        setForm((current) => ({
          ...current,
          media: current.media.map((item, index) => index === existingIndex
            ? { ...item, storagePath: result.storagePath, altText: file.name.replace(/\.[^.]+$/, "") }
            : item),
        }));
      } else {
        setLocalPreviews((current) => ({ ...current, [result.storagePath]: newPreview }));
        setForm((current) => ({
          ...current,
          media: [...current.media, {
            kind: mediaKind,
            storagePath: result.storagePath,
            altText: file.name.replace(/\.[^.]+$/, ""),
            sortOrder: current.media.filter((item) => item.kind === mediaKind).length,
            focalX: 50,
            focalY: 50,
            zoom: 1,
          }],
        }));
      }
      setNotice("Image uploaded. Save the project to attach it to this case study.");
    } catch (uploadError) {
      setError(uploadError instanceof Error ? uploadError.message : "Could not upload image.");
    } finally {
      setUploading(false);
    }
  }

  async function removeMedia(index: number) {
    const item = form.media[index];
    if (!item) return;
    if (item.storagePath && !item.id) {
      const response = await fetch("/api/admin/portfolio/upload", {
        method: "DELETE",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ storagePath: item.storagePath }),
      });
      if (!response.ok) {
        const result = await response.json().catch(() => ({}));
        setError(result.error || "Could not delete the uploaded image.");
        return;
      }
    }
    setForm((previous) => ({ ...previous, media: previous.media.filter((_, itemIndex) => itemIndex !== index) }));
  }

  function reorderMedia(from: number, to: number) {
    if (from === to || from < 0 || to < 0) return;
    setForm((previous) => {
      const ordered = [...previous.media];
      const [moved] = ordered.splice(from, 1);
      ordered.splice(to, 0, moved);
      return { ...previous, media: ordered.map((item, sortOrder) => ({ ...item, sortOrder })) };
    });
    setDragIndex(null);
  }

  function addVideo() {
    const value = videoUrl.trim();
    try {
      if (new URL(value).protocol !== "https:") throw new Error();
    } catch {
      setError("Enter a valid HTTPS video URL.");
      return;
    }
    setForm((previous) => ({
      ...previous,
      media: [...previous.media, {
        kind: "video",
        videoUrl: value,
        altText: videoLabel.trim() || "Project video",
        sortOrder: previous.media.filter((item) => item.kind === "video").length,
        focalX: 50,
        focalY: 50,
        zoom: 1,
      }],
    }));
    setVideoUrl("");
    setVideoLabel("");
    setError("");
  }

  async function save(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSaving(true);
    setError("");
    setNotice("");
    try {
      const response = await fetch(projectId ? `/api/admin/portfolio/${projectId}` : "/api/admin/portfolio", {
        method: projectId ? "PATCH" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(form),
      });
      const result = await response.json();
      if (!response.ok || !result.success) throw new Error(result.error || "Could not save project.");
      setNotice("Project saved successfully.");
      if (projectId) router.push("/admin/portfolio");
      else router.push(`/admin/portfolio/${result.id}/edit`);
      router.refresh();
    } catch (saveError) {
      setError(saveError instanceof Error ? saveError.message : "Could not save project.");
      setSaving(false);
    }
  }

  const previewProject = useMemo<PortfolioProject | null>(() => {
    const category = categories.find((item) => item.id === form.categoryId);
    if (!category) return null;
    const media = form.media.map((item, index) => ({
      ...item,
      id: item.id || `preview-${index}`,
      url: item.videoUrl || (item.storagePath
        ? item.id ? `/api/portfolio/media/${item.id}` : localPreviews[item.storagePath] || ""
        : ""),
    }));
    return {
      id: projectId || "preview",
      title: form.title || "Project title",
      slug: form.slug || "preview",
      clientName: form.clientName || "Client name",
      industry: form.industry,
      category,
      shortDescription: form.shortDescription || "A short description of the client project will appear here.",
      detailedDescription: form.detailedDescription,
      projectStartDate: form.projectStartDate || null,
      completionDate: form.completionDate || null,
      status: form.status,
      liveWebsiteUrl: form.liveWebsiteUrl || null,
      clientRequirements: form.clientRequirements,
      challenges: form.challenges,
      developmentApproach: form.developmentApproach,
      solutionsDelivered: form.solutionsDelivered,
      clientTestimonial: form.clientTestimonial,
      keyFeatures: form.keyFeatures,
      servicesProvided: form.servicesProvided,
      technologies: form.technologies,
      verifiedResults: form.verifiedResults,
      seoTitle: form.seoTitle || null,
      metaDescription: form.metaDescription || null,
      ogImageUrl: form.ogImageUrl || null,
      canonicalUrl: form.canonicalUrl || null,
      noIndex: form.noIndex,
      featured: form.featured,
      displayOrder: form.displayOrder,
      clientPermissionConfirmed: form.clientPermissionConfirmed,
      clientLogoUrl: null,
      media,
      createdAt: "",
      updatedAt: "",
    };
  }, [categories, form, localPreviews, projectId]);

  if (loading) return <div className="rounded-2xl border border-line bg-white p-10 text-center text-sm text-muted">Loading project editor…</div>;

  const sectionClass = "rounded-2xl border border-line bg-white p-5 shadow-sm sm:p-6";
  const multiLine = (values: string[]) => values.join("\n");
  const parseLines = (value: string) => value.split("\n").map((item) => item.trim()).filter(Boolean);

  return (
    <div>
      <div className="mb-6 flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <Link href="/admin/portfolio" className="inline-flex min-h-10 items-center text-xs font-bold text-blue hover:text-violet">← Back to portfolio</Link>
          <p className="eyebrow mt-4 text-[10px]">Client Project</p>
          <h1 className="mt-2 text-3xl font-extrabold text-navy">{projectId ? "Edit Project" : "Create Project"}</h1>
          <p className="mt-2 text-sm text-muted">Drafts remain private. Publishing requires a cover image and confirmed client permission.</p>
        </div>
        <button type="button" onClick={() => setShowPreview((value) => !value)} className="inline-flex min-h-11 items-center justify-center gap-2 rounded-full border border-line bg-white px-5 text-sm font-bold text-navy hover:border-blue/40">
          <Eye size={16} aria-hidden="true" /> {showPreview ? "Hide Preview" : "Preview"}
        </button>
      </div>

      {error && <div role="alert" className="mb-5 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-900">{error}</div>}
      {notice && <div role="status" className="mb-5 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-900">{notice}</div>}

      {showPreview && previewProject && (
        <section className="mb-6 rounded-2xl border border-blue/20 bg-blue/[0.03] p-4 sm:p-6" aria-label="Public project card preview">
          <div className="mb-3 flex items-center justify-between gap-3">
            <div><h2 className="font-bold text-navy">Public Card Preview</h2><p className="mt-1 text-xs text-muted">Cover preview uses the same 16:10 frame and crop settings as the public site.</p></div>
            <button type="button" onClick={() => setShowPreview(false)} className="min-h-10 rounded-full px-3 text-xs font-bold text-blue hover:bg-white">Close</button>
          </div>
          <div className="max-w-xl"><div className="relative mb-3 aspect-[16/10] overflow-hidden rounded-2xl border border-line bg-gradient-to-br from-blue/10 via-cyan/10 to-violet/10">
            {cover && coverPreviewUrl ? (
              <Image src={coverPreviewUrl} alt={cover.altText || "Project cover preview"} fill unoptimized sizes="(max-width: 639px) 100vw, 576px" className="object-cover" style={{ objectPosition: `${cover.focalX}% ${cover.focalY}%`, transform: `scale(${cover.zoom})` }} />
            ) : <span className="absolute inset-0 flex items-center justify-center text-xl font-bold text-blue">{form.clientName || "Client project"}</span>}
            <span className="absolute left-3 top-3 rounded-full bg-white/90 px-3 py-1 text-[10px] font-bold uppercase tracking-widest text-blue">Client Project</span>
          </div>
          <PortfolioCard project={previewProject} /></div>
        </section>
      )}

      <form onSubmit={save} className="space-y-5">
        <section className={sectionClass}>
          <h2 className="text-lg font-extrabold text-navy">Basic Information</h2>
          <div className="mt-4 grid gap-4 sm:grid-cols-2">
            <Field label="Project title"><input required maxLength={180} value={form.title} onChange={(event) => {
              const title = event.target.value;
              setForm((previous) => ({ ...previous, title, ...(!slugEdited ? { slug: slugify(title) } : {}) }));
            }} className={fieldClass()} /></Field>
            <Field label="URL slug" hint="Lowercase letters, numbers, and hyphens."><input required pattern="[a-z0-9]+(?:-[a-z0-9]+)*" maxLength={200} value={form.slug} onChange={(event) => { setSlugEdited(true); setValue("slug", slugify(event.target.value)); }} className={fieldClass()} /></Field>
            <Field label="Client name"><input required maxLength={180} value={form.clientName} onChange={(event) => setValue("clientName", event.target.value)} className={fieldClass()} /></Field>
            <Field label="Industry"><input maxLength={160} value={form.industry} onChange={(event) => setValue("industry", event.target.value)} className={fieldClass()} /></Field>
            <Field label="Project category"><select required value={form.categoryId} onChange={(event) => setValue("categoryId", event.target.value)} className={fieldClass()}><option value="">Select category</option>{activeCategories.map((category) => <option key={category.id} value={category.id}>{category.name}{category.isActive ? "" : " (Hidden)"}</option>)}</select></Field>
            <Field label="Live website URL" hint="HTTPS links only. Leave blank if not public."><input type="url" maxLength={2048} value={form.liveWebsiteUrl} onChange={(event) => setValue("liveWebsiteUrl", event.target.value)} placeholder="https://example.com" className={fieldClass()} /></Field>
            <Field label="Project start date"><input type="date" value={form.projectStartDate || ""} onChange={(event) => setValue("projectStartDate", event.target.value || null)} className={fieldClass()} /></Field>
            <Field label="Completion date"><input type="date" value={form.completionDate || ""} onChange={(event) => setValue("completionDate", event.target.value || null)} className={fieldClass()} /></Field>
            <div className="sm:col-span-2"><Field label="Short description" hint="Used on project cards and social previews."><textarea required maxLength={600} rows={3} value={form.shortDescription} onChange={(event) => setValue("shortDescription", event.target.value)} className={fieldClass()} /></Field></div>
            <div className="sm:col-span-2"><Field label="Detailed description"><textarea rows={5} maxLength={10000} value={form.detailedDescription} onChange={(event) => setValue("detailedDescription", event.target.value)} className={fieldClass()} /></Field></div>
          </div>
        </section>

        <section className={sectionClass}>
          <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
            <div><h2 className="text-lg font-extrabold text-navy">Media Management</h2><p className="mt-1 text-xs text-muted">Private storage; images become available publicly only when the project is published.</p></div>
            <div className="flex flex-wrap gap-2">
              <label className="sr-only" htmlFor="portfolio-media-kind">Image type</label>
              <select id="portfolio-media-kind" value={mediaKind} onChange={(event) => setMediaKind(event.target.value as Exclude<PortfolioMediaKind, "video">)} className="h-11 rounded-xl border border-line bg-white px-3 text-xs font-semibold text-navy">
                <option value="cover">Cover image</option><option value="client_logo">Client logo</option><option value="desktop">Desktop screenshot</option><option value="mobile">Mobile screenshot</option><option value="gallery">Gallery image</option>
              </select>
              <label className={`inline-flex min-h-11 cursor-pointer items-center gap-2 rounded-xl bg-blue px-4 text-xs font-bold text-white hover:bg-navy ${uploading ? "pointer-events-none opacity-60" : ""}`}>
                {uploading ? <span className="animate-pulse">Uploading…</span> : <><Upload size={15} aria-hidden="true" /> Upload image</>}
                <input type="file" accept="image/jpeg,image/png,image/webp,image/avif" disabled={uploading} onChange={(event) => void uploadImage(event)} className="sr-only" />
              </label>
            </div>
          </div>
          <div className="mt-4 grid gap-4 sm:grid-cols-[1.2fr_0.8fr]">
            <Field label="Add project video URL" hint="Use a direct HTTPS link; the public case study renders it as a safe external link.">
              <div className="mt-1.5 flex flex-col gap-2 sm:flex-row">
                <input type="url" value={videoUrl} onChange={(event) => setVideoUrl(event.target.value)} placeholder="https://…" className="min-h-11 min-w-0 flex-1 rounded-xl border border-line px-3 text-sm font-normal outline-none focus:border-blue" />
                <button type="button" onClick={addVideo} className="inline-flex min-h-11 items-center justify-center gap-1.5 rounded-xl border border-line px-4 text-xs font-bold text-navy hover:border-blue/40"><Plus size={15} aria-hidden="true" /> Add video</button>
              </div>
            </Field>
            <Field label="Video accessible label"><input maxLength={300} value={videoLabel} onChange={(event) => setVideoLabel(event.target.value)} placeholder="Project walkthrough" className={fieldClass()} /></Field>
          </div>

          {form.media.length > 0 ? (
            <ul className="mt-5 space-y-3" aria-label="Project media items">
              {form.media.map((item, index) => {
                const previewUrl = item.videoUrl || (item.storagePath && localPreviews[item.storagePath]) || (item.id ? `/api/portfolio/media/${item.id}` : "");
                return (
                  <li
                    key={item.id || item.storagePath || `${item.kind}-${index}`}
                    draggable
                    onDragStart={() => setDragIndex(index)}
                    onDragOver={(event) => event.preventDefault()}
                    onDrop={(event) => { event.preventDefault(); if (dragIndex !== null) reorderMedia(dragIndex, index); }}
                    onDragEnd={() => setDragIndex(null)}
                    className={`grid gap-4 rounded-xl border border-line bg-ice/50 p-3 sm:grid-cols-[180px_minmax(0,1fr)] sm:p-4 ${dragIndex === index ? "opacity-50" : ""}`}
                  >
                    {item.kind === "video" ? (
                      <a href={item.videoUrl} target="_blank" rel="noopener noreferrer" className="flex aspect-[16/10] items-center justify-center rounded-lg border border-line bg-white px-3 text-center text-xs font-semibold text-blue">Open video link</a>
                    ) : (
                      <div className="relative aspect-[16/10] overflow-hidden rounded-lg border border-line bg-white">
                        {previewUrl ? <Image src={previewUrl} alt={item.altText} fill unoptimized sizes="180px" className="object-cover" style={{ objectPosition: `${item.focalX}% ${item.focalY}%`, transform: `scale(${item.zoom})` }} /> : <span className="absolute inset-0 flex items-center justify-center text-xs text-muted">Image pending upload</span>}
                        <span className="absolute left-2 top-2 rounded-full bg-white/90 px-2 py-1 text-[9px] font-bold uppercase tracking-wider text-blue">{item.kind.replace("_", " ")}</span>
                      </div>
                    )}
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <p className="text-xs font-bold uppercase tracking-wider text-navy">{item.kind.replace("_", " ")} · Drag to reorder</p>
                        <div className="flex gap-1">
                          <button type="button" disabled={index === 0} onClick={() => reorderMedia(index, index - 1)} aria-label="Move media up" className="flex h-9 w-9 items-center justify-center rounded-lg border border-line bg-white text-navy disabled:opacity-40"><ArrowUp size={14} aria-hidden="true" /></button>
                          <button type="button" disabled={index === form.media.length - 1} onClick={() => reorderMedia(index, index + 1)} aria-label="Move media down" className="flex h-9 w-9 items-center justify-center rounded-lg border border-line bg-white text-navy disabled:opacity-40"><ArrowDown size={14} aria-hidden="true" /></button>
                          <button type="button" onClick={() => void removeMedia(index)} aria-label={`Delete ${item.kind.replace("_", " ")}`} className="flex h-9 w-9 items-center justify-center rounded-lg border border-rose-200 bg-white text-rose-700 hover:bg-rose-50"><Trash2 size={14} aria-hidden="true" /></button>
                        </div>
                      </div>
                      <label className="mt-3 block text-[11px] font-semibold text-muted">Image alternative text<input required minLength={1} maxLength={300} value={item.altText} onChange={(event) => updateMedia(index, { altText: event.target.value })} className="mt-1 h-10 w-full rounded-lg border border-line bg-white px-3 text-xs font-normal text-navy" /></label>
                      {item.kind !== "video" && (
                        <div className="mt-3 grid gap-3 sm:grid-cols-3">
                          <label className="text-[10px] font-semibold text-muted">Horizontal position · {item.focalX}%<input type="range" min="0" max="100" value={item.focalX} onChange={(event) => updateMedia(index, { focalX: Number(event.target.value) })} className="mt-2 block w-full accent-blue" /></label>
                          <label className="text-[10px] font-semibold text-muted">Vertical position · {item.focalY}%<input type="range" min="0" max="100" value={item.focalY} onChange={(event) => updateMedia(index, { focalY: Number(event.target.value) })} className="mt-2 block w-full accent-blue" /></label>
                          <label className="text-[10px] font-semibold text-muted">Zoom · {item.zoom.toFixed(1)}×<input type="range" min="1" max="3" step="0.1" value={item.zoom} onChange={(event) => updateMedia(index, { zoom: Number(event.target.value) })} className="mt-2 block w-full accent-blue" /></label>
                        </div>
                      )}
                    </div>
                  </li>
                );
              })}
            </ul>
          ) : (
            <div className="mt-5 rounded-xl border border-dashed border-blue/25 bg-ice/50 px-5 py-8 text-center">
              <ImagePlus size={22} className="mx-auto text-blue" aria-hidden="true" />
              <p className="mt-2 text-sm font-bold text-navy">No project media added</p>
              <p className="mt-1 text-xs text-muted">A cover image is required before publishing.</p>
            </div>
          )}
        </section>

        <section className={sectionClass}>
          <h2 className="text-lg font-extrabold text-navy">Case Study Information</h2>
          <div className="mt-4 grid gap-4 sm:grid-cols-2">
            <Field label="Client requirements"><textarea rows={4} maxLength={6000} value={form.clientRequirements} onChange={(event) => setValue("clientRequirements", event.target.value)} className={fieldClass()} /></Field>
            <Field label="Challenges"><textarea rows={4} maxLength={6000} value={form.challenges} onChange={(event) => setValue("challenges", event.target.value)} className={fieldClass()} /></Field>
            <Field label="Development approach"><textarea rows={4} maxLength={6000} value={form.developmentApproach} onChange={(event) => setValue("developmentApproach", event.target.value)} className={fieldClass()} /></Field>
            <Field label="Solutions delivered"><textarea rows={4} maxLength={6000} value={form.solutionsDelivered} onChange={(event) => setValue("solutionsDelivered", event.target.value)} className={fieldClass()} /></Field>
            <Field label="Client testimonial" hint="Use only a testimonial provided and approved by the client."><textarea rows={4} maxLength={3000} value={form.clientTestimonial} onChange={(event) => setValue("clientTestimonial", event.target.value)} className={fieldClass()} /></Field>
            <Field label="Key features" hint="One feature per line."><textarea rows={4} value={multiLine(form.keyFeatures)} onChange={(event) => setValue("keyFeatures", parseLines(event.target.value))} className={fieldClass()} /></Field>
            <Field label="Services provided" hint="One service per line."><textarea rows={4} value={multiLine(form.servicesProvided)} onChange={(event) => setValue("servicesProvided", parseLines(event.target.value))} className={fieldClass()} /></Field>
            <Field label="Technologies used" hint="One technology per line."><textarea rows={4} value={multiLine(form.technologies)} onChange={(event) => setValue("technologies", parseLines(event.target.value))} className={fieldClass()} /></Field>
            <Field label="Verified project results" hint="Only enter outcomes that are verified and approved for publication."><textarea rows={4} maxLength={6000} value={form.verifiedResults} onChange={(event) => setValue("verifiedResults", event.target.value)} className={fieldClass()} /></Field>
          </div>
        </section>

        <section className={sectionClass}>
          <h2 className="text-lg font-extrabold text-navy">SEO Settings</h2>
          <div className="mt-4 grid gap-4 sm:grid-cols-2">
            <Field label="SEO title"><input maxLength={180} value={form.seoTitle} onChange={(event) => setValue("seoTitle", event.target.value)} className={fieldClass()} /></Field>
            <Field label="Canonical URL" hint="Leave blank to use this project's canonical URL."><input type="url" maxLength={2048} value={form.canonicalUrl} onChange={(event) => setValue("canonicalUrl", event.target.value)} className={fieldClass()} /></Field>
            <div className="sm:col-span-2"><Field label="Meta description"><textarea rows={2} maxLength={320} value={form.metaDescription} onChange={(event) => setValue("metaDescription", event.target.value)} className={fieldClass()} /></Field></div>
            <Field label="Open Graph image URL" hint="Use an uploaded image URL or a trusted HTTPS image."><input maxLength={2048} value={form.ogImageUrl} onChange={(event) => setValue("ogImageUrl", event.target.value)} className={fieldClass()} /></Field>
            <label className="flex min-h-11 items-center gap-3 self-end rounded-xl border border-line bg-ice/60 px-3.5 py-2.5 text-xs font-semibold text-navy">
              <input type="checkbox" checked={form.noIndex} onChange={(event) => setValue("noIndex", event.target.checked)} className="h-4 w-4 accent-blue" />
              Exclude this project from search indexing and sitemap
            </label>
          </div>
        </section>

        <section className={sectionClass}>
          <h2 className="text-lg font-extrabold text-navy">Publishing Settings</h2>
          <div className="mt-4 grid gap-4 sm:grid-cols-2">
            <Field label="Project status"><select value={form.status} onChange={(event) => setValue("status", event.target.value as PortfolioProjectInput["status"])} className={fieldClass()}><option value="draft">Draft</option><option value="published">Published</option><option value="archived">Archived</option></select></Field>
            <Field label="Display order" hint="Lower values appear first."><input type="number" min="0" max="100000" value={form.displayOrder} onChange={(event) => setValue("displayOrder", Number(event.target.value) || 0)} className={fieldClass()} /></Field>
            <label className="flex min-h-12 items-start gap-3 rounded-xl border border-line bg-ice/60 p-3.5 text-xs font-semibold leading-relaxed text-navy">
              <input type="checkbox" checked={form.featured} onChange={(event) => setValue("featured", event.target.checked)} className="mt-0.5 h-4 w-4 accent-blue" />
              Feature this project in the homepage Selected Client Projects section
            </label>
            <label className="flex min-h-12 items-start gap-3 rounded-xl border border-amber-200 bg-amber-50 p-3.5 text-xs font-semibold leading-relaxed text-amber-950">
              <input type="checkbox" checked={form.clientPermissionConfirmed} onChange={(event) => setValue("clientPermissionConfirmed", event.target.checked)} className="mt-0.5 h-4 w-4 accent-blue" />
              I confirm the client has approved publication of this project and its included information/media.
            </label>
          </div>
          <div className="mt-5 flex flex-col-reverse gap-3 border-t border-line pt-5 sm:flex-row sm:items-center sm:justify-between">
            <p className="text-xs leading-relaxed text-muted">Rich-text fields are plain text to prevent unsafe HTML injection. Results and testimonials should be added only when verified and approved.</p>
            <button type="submit" disabled={saving || uploading || !form.categoryId} className="inline-flex min-h-12 shrink-0 items-center justify-center gap-2 rounded-full bg-blue px-6 text-sm font-bold text-white shadow-sm hover:bg-navy disabled:cursor-not-allowed disabled:opacity-50">
              {saving ? <span className="animate-pulse">Saving…</span> : <><Save size={16} aria-hidden="true" /> Save Project</>}
            </button>
          </div>
        </section>
      </form>
    </div>
  );
}
