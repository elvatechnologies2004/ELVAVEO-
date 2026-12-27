"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { Archive, Check, Copy, Edit3, ExternalLink, Plus, Search, Star, Trash2 } from "lucide-react";
import PortfolioCard from "@/components/portfolio/PortfolioCard";
import type { PortfolioCategory, PortfolioProject, PortfolioStatus } from "@/types/portfolio";

type ListResponse = { success: boolean; projects?: PortfolioProject[]; categories?: PortfolioCategory[]; error?: string };

function toPayload(project: PortfolioProject, status = project.status) {
  return {
    ...project,
    categoryId: project.category.id,
    status,
    media: project.media.map(({ id, kind, storagePath, videoUrl, altText, sortOrder, focalX, focalY, zoom }) => ({
      id, kind, storagePath, videoUrl, altText, sortOrder, focalX, focalY, zoom,
    })),
  };
}

const statusStyles: Record<PortfolioStatus, string> = {
  draft: "bg-amber-100 text-amber-900",
  published: "bg-emerald-100 text-emerald-900",
  archived: "bg-slate-100 text-slate-700",
};

export default function AdminPortfolioDashboard() {
  const [projects, setProjects] = useState<PortfolioProject[]>([]);
  const [categories, setCategories] = useState<PortfolioCategory[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [query, setQuery] = useState("");
  const [categoryFilter, setCategoryFilter] = useState("all");
  const [statusFilter, setStatusFilter] = useState("all");
  const [sort, setSort] = useState("order");
  const [page, setPage] = useState(1);
  const [busyId, setBusyId] = useState("");
  const [preview, setPreview] = useState<PortfolioProject | null>(null);
  const previewTrigger = useRef<HTMLButtonElement | null>(null);
  const [categoryName, setCategoryName] = useState("");
  const pageSize = 10;

  const refresh = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const response = await fetch("/api/admin/portfolio", { cache: "no-store" });
      const data = (await response.json()) as ListResponse;
      if (!response.ok || !data.success) throw new Error(data.error || "Could not load portfolio projects.");
      setProjects(data.projects || []);
      setCategories(data.categories || []);
    } catch (loadError) {
      setError(loadError instanceof Error ? loadError.message : "Could not load portfolio projects.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { void refresh(); }, [refresh]);

  useEffect(() => {
    if (!preview) return;
    function onKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") setPreview(null);
    }
    window.addEventListener("keydown", onKeyDown);
    return () => {
      window.removeEventListener("keydown", onKeyDown);
      previewTrigger.current?.focus();
    };
  }, [preview]);

  const filtered = useMemo(() => {
    const normalized = query.trim().toLowerCase();
    const items = projects.filter((project) => {
      const matchesSearch = !normalized || [project.title, project.clientName, project.industry, project.slug].some((value) => value.toLowerCase().includes(normalized));
      return matchesSearch
        && (categoryFilter === "all" || project.category.id === categoryFilter)
        && (statusFilter === "all" || project.status === statusFilter);
    });
    return items.sort((a, b) => {
      if (sort === "title") return a.title.localeCompare(b.title);
      if (sort === "updated") return b.updatedAt.localeCompare(a.updatedAt);
      return a.displayOrder - b.displayOrder || a.title.localeCompare(b.title);
    });
  }, [projects, query, categoryFilter, statusFilter, sort]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / pageSize));
  const visible = filtered.slice((page - 1) * pageSize, page * pageSize);
  const counts = {
    total: projects.length,
    published: projects.filter((project) => project.status === "published").length,
    drafts: projects.filter((project) => project.status === "draft").length,
    featured: projects.filter((project) => project.featured).length,
    archived: projects.filter((project) => project.status === "archived").length,
  };

  async function updateProject(project: PortfolioProject, changes: Partial<PortfolioProject> = {}) {
    setBusyId(project.id);
    setError("");
    try {
      const next = { ...project, ...changes };
      const response = await fetch(`/api/admin/portfolio/${project.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(toPayload(next)),
      });
      const result = await response.json();
      if (!response.ok || !result.success) throw new Error(result.error || "Could not update project.");
      await refresh();
    } catch (updateError) {
      setError(updateError instanceof Error ? updateError.message : "Could not update project.");
    } finally {
      setBusyId("");
    }
  }

  async function duplicateProject(project: PortfolioProject) {
    setBusyId(project.id);
    setError("");
    try {
      const response = await fetch(`/api/admin/portfolio/${project.id}/duplicate`, { method: "POST" });
      const result = await response.json();
      if (!response.ok || !result.success) throw new Error(result.error || "Could not duplicate project.");
      await refresh();
    } catch (duplicateError) {
      setError(duplicateError instanceof Error ? duplicateError.message : "Could not duplicate project.");
    } finally {
      setBusyId("");
    }
  }

  async function deleteProject(project: PortfolioProject) {
    if (!window.confirm(`Permanently delete "${project.title}" and its private portfolio media?`)) return;
    setBusyId(project.id);
    setError("");
    try {
      const response = await fetch(`/api/admin/portfolio/${project.id}`, { method: "DELETE" });
      const result = await response.json();
      if (!response.ok || !result.success) throw new Error(result.error || "Could not delete project.");
      await refresh();
    } catch (deleteError) {
      setError(deleteError instanceof Error ? deleteError.message : "Could not delete project.");
    } finally {
      setBusyId("");
    }
  }

  async function createCategory(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const name = categoryName.trim();
    if (!name) return;
    const slug = name.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
    try {
      const response = await fetch("/api/admin/portfolio/categories", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name, slug }),
      });
      const result = await response.json();
      if (!response.ok || !result.success) throw new Error(result.error || "Could not create category.");
      setCategoryName("");
      await refresh();
    } catch (categoryError) {
      setError(categoryError instanceof Error ? categoryError.message : "Could not create category.");
    }
  }

  async function setCategoryActive(category: PortfolioCategory) {
    try {
      const response = await fetch(`/api/admin/portfolio/categories/${category.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ isActive: !category.isActive }),
      });
      const result = await response.json();
      if (!response.ok || !result.success) throw new Error(result.error || "Could not update category.");
      await refresh();
    } catch (categoryError) {
      setError(categoryError instanceof Error ? categoryError.message : "Could not update category.");
    }
  }

  const statCards = [
    ["Total projects", counts.total],
    ["Published", counts.published],
    ["Drafts", counts.drafts],
    ["Featured", counts.featured],
    ["Archived", counts.archived],
  ] as const;

  return (
    <div>
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="eyebrow text-[10px]">Client Work</p>
          <h1 className="mt-2 text-3xl font-extrabold tracking-tight text-navy">Portfolio Management</h1>
          <p className="mt-2 max-w-2xl text-sm leading-relaxed text-muted">Manage client case studies separately from ELVAVEO-owned software products.</p>
        </div>
        <Link href="/admin/portfolio/new" className="inline-flex min-h-11 items-center justify-center gap-2 rounded-full bg-blue px-5 text-sm font-bold text-white shadow-sm hover:bg-navy">
          <Plus size={17} aria-hidden="true" /> Create Project
        </Link>
      </div>

      <section aria-label="Portfolio project totals" className="mt-6 grid grid-cols-2 gap-3 sm:grid-cols-3 xl:grid-cols-5">
        {statCards.map(([label, value]) => (
          <div key={label} className="rounded-2xl border border-line bg-white p-4 shadow-sm">
            <p className="text-xs font-semibold text-muted">{label}</p>
            <p className="mt-2 text-2xl font-extrabold text-navy">{value}</p>
          </div>
        ))}
      </section>

      {error && <div role="alert" className="mt-5 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-900">{error}</div>}

      <section className="mt-6 rounded-2xl border border-line bg-white p-4 shadow-sm sm:p-5">
        <div className="grid gap-3 md:grid-cols-[minmax(0,1fr)_190px_160px_170px]">
          <label className="relative block">
            <span className="sr-only">Search projects</span>
            <Search size={17} className="absolute left-3 top-1/2 -translate-y-1/2 text-muted" aria-hidden="true" />
            <input value={query} onChange={(event) => { setQuery(event.target.value); setPage(1); }} placeholder="Search projects, clients, industries…" className="h-11 w-full rounded-xl border border-line bg-white pl-10 pr-3 text-sm outline-none focus:border-blue" />
          </label>
          <label className="text-xs font-semibold text-muted">
            <span className="sr-only">Filter by category</span>
            <select value={categoryFilter} onChange={(event) => { setCategoryFilter(event.target.value); setPage(1); }} className="h-11 w-full rounded-xl border border-line bg-white px-3 text-sm font-medium text-navy">
              <option value="all">All categories</option>
              {categories.map((category) => <option key={category.id} value={category.id}>{category.name}</option>)}
            </select>
          </label>
          <label className="text-xs font-semibold text-muted">
            <span className="sr-only">Filter by status</span>
            <select value={statusFilter} onChange={(event) => { setStatusFilter(event.target.value); setPage(1); }} className="h-11 w-full rounded-xl border border-line bg-white px-3 text-sm font-medium text-navy">
              <option value="all">All statuses</option>
              <option value="draft">Draft</option>
              <option value="published">Published</option>
              <option value="archived">Archived</option>
            </select>
          </label>
          <label>
            <span className="sr-only">Sort projects</span>
            <select value={sort} onChange={(event) => setSort(event.target.value)} className="h-11 w-full rounded-xl border border-line bg-white px-3 text-sm font-medium text-navy">
              <option value="order">Display order</option>
              <option value="title">Title</option>
              <option value="updated">Recently updated</option>
            </select>
          </label>
        </div>
      </section>

      {loading ? (
        <div className="mt-6 rounded-2xl border border-line bg-white p-10 text-center text-sm text-muted">Loading portfolio…</div>
      ) : visible.length ? (
        <div className="mt-5 space-y-3">
          {visible.map((project) => (
            <article key={project.id} className="rounded-2xl border border-line bg-white p-4 shadow-sm sm:p-5">
              <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <h2 className="text-lg font-extrabold text-navy">{project.title}</h2>
                    <span className={`rounded-full px-2.5 py-1 text-[10px] font-bold uppercase ${statusStyles[project.status]}`}>{project.status}</span>
                    {project.featured && <span className="inline-flex items-center gap-1 rounded-full bg-amber-50 px-2.5 py-1 text-[10px] font-bold text-amber-800"><Star size={11} aria-hidden="true" /> Featured</span>}
                    {!project.clientPermissionConfirmed && <span className="rounded-full bg-rose-50 px-2.5 py-1 text-[10px] font-bold text-rose-800">Permission pending</span>}
                  </div>
                  <p className="mt-1 text-sm text-muted">{project.clientName} · {project.industry || "Industry not set"} · {project.category.name}</p>
                  <p className="mt-1 line-clamp-2 max-w-3xl text-xs leading-relaxed text-muted">{project.shortDescription || "No short description yet."}</p>
                  <p className="mt-2 text-[11px] text-muted">Slug: /portfolio/{project.slug} · Order: {project.displayOrder}</p>
                </div>
                <div className="flex flex-wrap gap-2">
                  <button type="button" onClick={(event) => { previewTrigger.current = event.currentTarget; setPreview(project); }} className="inline-flex min-h-10 items-center gap-1.5 rounded-lg border border-line px-3 text-xs font-bold text-navy hover:border-blue/40"><ExternalLink size={14} aria-hidden="true" /> Preview</button>
                  <Link href={`/admin/portfolio/${project.id}/edit`} className="inline-flex min-h-10 items-center gap-1.5 rounded-lg border border-line px-3 text-xs font-bold text-navy hover:border-blue/40"><Edit3 size={14} aria-hidden="true" /> Edit</Link>
                  <button type="button" disabled={busyId === project.id} onClick={() => void updateProject(project, { featured: !project.featured })} aria-label={project.featured ? "Remove featured status" : "Mark featured"} className="inline-flex min-h-10 items-center gap-1.5 rounded-lg border border-line px-3 text-xs font-bold text-navy hover:border-blue/40 disabled:opacity-50"><Star size={14} aria-hidden="true" /> Feature</button>
                  {project.status === "published" ? (
                    <button type="button" disabled={busyId === project.id} onClick={() => void updateProject(project, { status: "draft" })} className="inline-flex min-h-10 items-center gap-1.5 rounded-lg border border-line px-3 text-xs font-bold text-navy hover:border-blue/40 disabled:opacity-50">Unpublish</button>
                  ) : project.status === "archived" ? (
                    <button type="button" disabled={busyId === project.id} onClick={() => void updateProject(project, { status: "draft" })} className="inline-flex min-h-10 items-center gap-1.5 rounded-lg border border-line px-3 text-xs font-bold text-navy hover:border-blue/40 disabled:opacity-50"><Check size={14} aria-hidden="true" /> Restore</button>
                  ) : (
                    <button type="button" disabled={busyId === project.id} onClick={() => void updateProject(project, { status: "published" })} className="inline-flex min-h-10 items-center gap-1.5 rounded-lg bg-emerald-600 px-3 text-xs font-bold text-white hover:bg-emerald-700 disabled:opacity-50"><Check size={14} aria-hidden="true" /> Publish</button>
                  )}
                  {project.status !== "archived" && <button type="button" disabled={busyId === project.id} onClick={() => void updateProject(project, { status: "archived" })} className="inline-flex min-h-10 items-center gap-1.5 rounded-lg border border-line px-3 text-xs font-bold text-navy hover:border-blue/40 disabled:opacity-50"><Archive size={14} aria-hidden="true" /> Archive</button>}
                  <button type="button" disabled={busyId === project.id} onClick={() => void duplicateProject(project)} className="inline-flex min-h-10 items-center gap-1.5 rounded-lg border border-line px-3 text-xs font-bold text-navy hover:border-blue/40 disabled:opacity-50"><Copy size={14} aria-hidden="true" /> Duplicate</button>
                  <button type="button" disabled={busyId === project.id} onClick={() => void deleteProject(project)} className="inline-flex min-h-10 items-center gap-1.5 rounded-lg border border-rose-200 px-3 text-xs font-bold text-rose-700 hover:bg-rose-50 disabled:opacity-50"><Trash2 size={14} aria-hidden="true" /> Delete</button>
                </div>
              </div>
            </article>
          ))}
        </div>
      ) : (
        <div className="mt-5 rounded-2xl border border-dashed border-blue/25 bg-white px-6 py-14 text-center">
          <h2 className="text-lg font-bold text-navy">{projects.length ? "No projects match these filters" : "No portfolio projects yet"}</h2>
          <p className="mt-2 text-sm text-muted">{projects.length ? "Adjust the search or filters to see other projects." : "Create a project or apply the portfolio migration to load the initial drafts."}</p>
          {!projects.length && <Link href="/admin/portfolio/new" className="mt-5 inline-flex min-h-11 items-center gap-2 rounded-full bg-blue px-5 text-sm font-bold text-white"><Plus size={16} aria-hidden="true" /> Create Project</Link>}
        </div>
      )}

      <div className="mt-5 flex items-center justify-between gap-3">
        <p className="text-xs text-muted">Showing {filtered.length ? (page - 1) * pageSize + 1 : 0}–{Math.min(page * pageSize, filtered.length)} of {filtered.length}</p>
        <div className="flex gap-2">
          <button type="button" disabled={page <= 1} onClick={() => setPage((value) => Math.max(1, value - 1))} className="min-h-10 rounded-lg border border-line bg-white px-4 text-xs font-bold text-navy disabled:opacity-40">Previous</button>
          <span className="flex min-h-10 items-center px-2 text-xs font-semibold text-muted">Page {page} of {totalPages}</span>
          <button type="button" disabled={page >= totalPages} onClick={() => setPage((value) => Math.min(totalPages, value + 1))} className="min-h-10 rounded-lg border border-line bg-white px-4 text-xs font-bold text-navy disabled:opacity-40">Next</button>
        </div>
      </div>

      <section className="mt-8 rounded-2xl border border-line bg-white p-5 shadow-sm">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
          <div>
            <h2 className="text-lg font-extrabold text-navy">Project Categories</h2>
            <p className="mt-1 text-sm text-muted">Add or temporarily hide portfolio categories. Existing project records are retained.</p>
          </div>
          <form onSubmit={createCategory} className="flex w-full max-w-lg gap-2">
            <label className="sr-only" htmlFor="portfolio-category-name">New category name</label>
            <input id="portfolio-category-name" value={categoryName} onChange={(event) => setCategoryName(event.target.value)} maxLength={100} placeholder="e.g. Data Platforms" className="h-11 min-w-0 flex-1 rounded-xl border border-line px-3 text-sm outline-none focus:border-blue" />
            <button type="submit" className="inline-flex min-h-11 items-center gap-1.5 rounded-xl bg-navy px-4 text-xs font-bold text-white hover:bg-blue"><Plus size={15} aria-hidden="true" /> Add</button>
          </form>
        </div>
        <div className="mt-4 flex flex-wrap gap-2">
          {categories.map((category) => (
            <button key={category.id} type="button" onClick={() => void setCategoryActive(category)} className={`min-h-10 rounded-full border px-3.5 text-xs font-semibold ${category.isActive ? "border-blue/20 bg-blue/5 text-navy" : "border-line bg-slate-50 text-muted"}`} aria-pressed={category.isActive}>
              {category.name} · {category.isActive ? "Active" : "Hidden"}
            </button>
          ))}
        </div>
      </section>

      {preview && (
        <div className="fixed inset-0 z-[70] flex items-center justify-center overflow-y-auto bg-navy/60 p-4" role="dialog" aria-modal="true" aria-labelledby="portfolio-preview-title" onMouseDown={(event) => { if (event.target === event.currentTarget) setPreview(null); }}>
          <div className="w-full max-w-2xl rounded-3xl bg-white p-5 shadow-2xl sm:p-7">
            <div className="mb-4 flex items-center justify-between gap-4">
              <div><p className="text-[10px] font-bold uppercase tracking-widest text-blue">Admin Preview</p><h2 id="portfolio-preview-title" className="mt-1 text-lg font-extrabold text-navy">{preview.title}</h2></div>
              <button type="button" autoFocus onClick={() => setPreview(null)} className="min-h-11 rounded-full border border-line px-4 text-sm font-bold text-navy">Close</button>
            </div>
            <PortfolioCard project={preview} />
            {preview.status !== "published" && <p className="mt-3 text-center text-xs font-semibold text-amber-800">This project is not publicly visible until approved and published.</p>}
          </div>
        </div>
      )}
    </div>
  );
}
