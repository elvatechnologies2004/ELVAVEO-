-- Client portfolio data is isolated from the existing ELVAVEO product catalog.
-- This migration only adds new objects and inserts seed rows when absent.

CREATE TABLE IF NOT EXISTS public.portfolio_categories (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    name VARCHAR(100) NOT NULL UNIQUE,
    slug VARCHAR(120) NOT NULL UNIQUE,
    is_active BOOLEAN NOT NULL DEFAULT true,
    sort_order INTEGER NOT NULL DEFAULT 0,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.portfolio_projects (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    category_id UUID NOT NULL REFERENCES public.portfolio_categories(id) ON DELETE RESTRICT,
    title VARCHAR(180) NOT NULL,
    slug VARCHAR(200) NOT NULL UNIQUE,
    client_name VARCHAR(180) NOT NULL,
    client_logo_url TEXT,
    industry VARCHAR(160) NOT NULL DEFAULT '',
    short_description VARCHAR(600) NOT NULL DEFAULT '',
    detailed_description TEXT NOT NULL DEFAULT '',
    project_start_date DATE,
    completion_date DATE,
    status VARCHAR(20) NOT NULL DEFAULT 'draft'
        CHECK (status IN ('draft', 'published', 'archived')),
    live_website_url TEXT,
    client_requirements TEXT NOT NULL DEFAULT '',
    challenges TEXT NOT NULL DEFAULT '',
    development_approach TEXT NOT NULL DEFAULT '',
    solutions_delivered TEXT NOT NULL DEFAULT '',
    client_testimonial TEXT NOT NULL DEFAULT '',
    key_features JSONB NOT NULL DEFAULT '[]'::jsonb
        CHECK (jsonb_typeof(key_features) = 'array'),
    services_provided JSONB NOT NULL DEFAULT '[]'::jsonb
        CHECK (jsonb_typeof(services_provided) = 'array'),
    verified_results TEXT NOT NULL DEFAULT '',
    seo_title VARCHAR(180),
    meta_description VARCHAR(320),
    og_image_url TEXT,
    canonical_url TEXT,
    no_index BOOLEAN NOT NULL DEFAULT false,
    featured BOOLEAN NOT NULL DEFAULT false,
    display_order INTEGER NOT NULL DEFAULT 0,
    client_permission_confirmed BOOLEAN NOT NULL DEFAULT false,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    CONSTRAINT portfolio_published_requires_permission
        CHECK (status <> 'published' OR client_permission_confirmed = true)
);

CREATE INDEX IF NOT EXISTS portfolio_projects_public_order_idx
    ON public.portfolio_projects (status, featured DESC, display_order, created_at DESC);
CREATE INDEX IF NOT EXISTS portfolio_projects_category_status_idx
    ON public.portfolio_projects (category_id, status);

CREATE TABLE IF NOT EXISTS public.portfolio_media (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    project_id UUID NOT NULL REFERENCES public.portfolio_projects(id) ON DELETE CASCADE,
    kind VARCHAR(20) NOT NULL
        CHECK (kind IN ('cover', 'client_logo', 'desktop', 'mobile', 'gallery', 'video')),
    storage_path TEXT,
    video_url TEXT,
    alt_text VARCHAR(300) NOT NULL DEFAULT '',
    sort_order INTEGER NOT NULL DEFAULT 0,
    focal_x NUMERIC(5,2) NOT NULL DEFAULT 50 CHECK (focal_x BETWEEN 0 AND 100),
    focal_y NUMERIC(5,2) NOT NULL DEFAULT 50 CHECK (focal_y BETWEEN 0 AND 100),
    zoom NUMERIC(4,2) NOT NULL DEFAULT 1 CHECK (zoom BETWEEN 1 AND 3),
    created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    CONSTRAINT portfolio_media_asset_required
        CHECK (
            (kind = 'video' AND video_url IS NOT NULL AND storage_path IS NULL)
            OR (kind <> 'video' AND storage_path IS NOT NULL AND video_url IS NULL)
        )
);

CREATE INDEX IF NOT EXISTS portfolio_media_project_order_idx
    ON public.portfolio_media (project_id, kind, sort_order);

CREATE TABLE IF NOT EXISTS public.portfolio_technologies (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    name VARCHAR(100) NOT NULL UNIQUE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.portfolio_project_technologies (
    project_id UUID NOT NULL REFERENCES public.portfolio_projects(id) ON DELETE CASCADE,
    technology_id UUID NOT NULL REFERENCES public.portfolio_technologies(id) ON DELETE RESTRICT,
    PRIMARY KEY (project_id, technology_id)
);

CREATE OR REPLACE FUNCTION public.set_portfolio_updated_at()
RETURNS TRIGGER
LANGUAGE plpgsql
SET search_path = pg_catalog, public
AS $$
BEGIN
    NEW.updated_at = now();
    RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS portfolio_categories_set_updated_at ON public.portfolio_categories;
CREATE TRIGGER portfolio_categories_set_updated_at
    BEFORE UPDATE ON public.portfolio_categories
    FOR EACH ROW EXECUTE FUNCTION public.set_portfolio_updated_at();

DROP TRIGGER IF EXISTS portfolio_projects_set_updated_at ON public.portfolio_projects;
CREATE TRIGGER portfolio_projects_set_updated_at
    BEFORE UPDATE ON public.portfolio_projects
    FOR EACH ROW EXECUTE FUNCTION public.set_portfolio_updated_at();

ALTER TABLE public.portfolio_categories ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.portfolio_categories FORCE ROW LEVEL SECURITY;
ALTER TABLE public.portfolio_projects ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.portfolio_projects FORCE ROW LEVEL SECURITY;
ALTER TABLE public.portfolio_media ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.portfolio_media FORCE ROW LEVEL SECURITY;
ALTER TABLE public.portfolio_technologies ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.portfolio_technologies FORCE ROW LEVEL SECURITY;
ALTER TABLE public.portfolio_project_technologies ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.portfolio_project_technologies FORCE ROW LEVEL SECURITY;

-- Views run with caller privileges and RLS. Keep direct reads column-scoped so
-- anon/authenticated callers cannot retrieve unpublished or private columns.
REVOKE ALL ON public.portfolio_categories FROM PUBLIC, anon, authenticated;
REVOKE ALL ON public.portfolio_projects FROM PUBLIC, anon, authenticated;
REVOKE ALL ON public.portfolio_media FROM PUBLIC, anon, authenticated;
REVOKE ALL ON public.portfolio_technologies FROM PUBLIC, anon, authenticated;
REVOKE ALL ON public.portfolio_project_technologies FROM PUBLIC, anon, authenticated;

GRANT INSERT, UPDATE, DELETE ON public.portfolio_categories TO authenticated;
GRANT INSERT, UPDATE, DELETE ON public.portfolio_projects TO authenticated;
GRANT INSERT, UPDATE, DELETE ON public.portfolio_media TO authenticated;
GRANT INSERT, UPDATE, DELETE ON public.portfolio_technologies TO authenticated;
GRANT INSERT, UPDATE, DELETE ON public.portfolio_project_technologies TO authenticated;

GRANT SELECT (id, name, slug, is_active, sort_order)
    ON public.portfolio_categories TO anon, authenticated;
GRANT SELECT (
    id, title, slug, client_name, industry, category_id, short_description,
    detailed_description, project_start_date, completion_date, status,
    live_website_url, solutions_delivered, key_features, services_provided,
    verified_results, client_testimonial, seo_title, meta_description,
    og_image_url, canonical_url, created_at, updated_at,
    client_permission_confirmed
) ON public.portfolio_projects TO anon, authenticated;
GRANT SELECT (
    id, project_id, kind, video_url, alt_text, sort_order, focal_x, focal_y,
    zoom, created_at
) ON public.portfolio_media TO anon, authenticated;
GRANT SELECT (id, name)
    ON public.portfolio_technologies TO anon, authenticated;
GRANT SELECT (project_id, technology_id)
    ON public.portfolio_project_technologies TO anon, authenticated;

CREATE OR REPLACE VIEW public.portfolio_public_projects
WITH (security_barrier = true, security_invoker = true)
AS
SELECT
    p.id,
    p.title,
    p.slug,
    p.client_name,
    p.industry,
    c.name AS category_name,
    c.slug AS category_slug,
    p.short_description,
    p.detailed_description,
    p.project_start_date,
    p.completion_date,
    p.live_website_url,
    p.solutions_delivered,
    p.key_features,
    p.services_provided,
    p.verified_results,
    p.client_testimonial,
    p.seo_title,
    p.meta_description,
    p.og_image_url,
    p.canonical_url,
    p.created_at,
    p.updated_at
FROM public.portfolio_projects p
JOIN public.portfolio_categories c ON c.id = p.category_id
WHERE p.status = 'published'
  AND p.client_permission_confirmed = true;

CREATE OR REPLACE VIEW public.portfolio_public_media
WITH (security_barrier = true, security_invoker = true)
AS
SELECT
    m.id,
    m.project_id,
    m.kind,
    m.video_url,
    m.alt_text,
    m.sort_order,
    m.focal_x,
    m.focal_y,
    m.zoom,
    m.created_at
FROM public.portfolio_media m
JOIN public.portfolio_projects p ON p.id = m.project_id
WHERE p.status = 'published'
  AND p.client_permission_confirmed = true;

CREATE OR REPLACE VIEW public.portfolio_public_technologies
WITH (security_barrier = true, security_invoker = true)
AS
SELECT DISTINCT t.id, t.name
FROM public.portfolio_technologies t
JOIN public.portfolio_project_technologies pt ON pt.technology_id = t.id
JOIN public.portfolio_projects p ON p.id = pt.project_id
WHERE p.status = 'published'
  AND p.client_permission_confirmed = true;

GRANT SELECT ON public.portfolio_public_projects TO anon, authenticated;
GRANT SELECT ON public.portfolio_public_media TO anon, authenticated;
GRANT SELECT ON public.portfolio_public_technologies TO anon, authenticated;

DROP POLICY IF EXISTS "Portfolio categories public read" ON public.portfolio_categories;
CREATE POLICY "Portfolio categories public read"
    ON public.portfolio_categories FOR SELECT TO anon, authenticated
    USING (is_active = true);
DROP POLICY IF EXISTS "Portfolio categories admin manage" ON public.portfolio_categories;
CREATE POLICY "Portfolio categories admin manage"
    ON public.portfolio_categories FOR ALL TO authenticated
    USING (
        (auth.jwt() ->> 'role') IN ('admin', 'superadmin')
        OR lower(coalesce(auth.jwt() ->> 'email', '')) IN
            ('admin@elvaveo.com', 'elvatechnologies01@gmail.com',
             'syedhussainali@elvaveo.com', 'founder@elvaveo.ai')
    )
    WITH CHECK (
        (auth.jwt() ->> 'role') IN ('admin', 'superadmin')
        OR lower(coalesce(auth.jwt() ->> 'email', '')) IN
            ('admin@elvaveo.com', 'elvatechnologies01@gmail.com',
             'syedhussainali@elvaveo.com', 'founder@elvaveo.ai')
    );

DROP POLICY IF EXISTS "Portfolio projects public read" ON public.portfolio_projects;
CREATE POLICY "Portfolio projects public read"
    ON public.portfolio_projects FOR SELECT TO anon, authenticated
    USING (status = 'published' AND client_permission_confirmed = true);
DROP POLICY IF EXISTS "Portfolio projects admin manage" ON public.portfolio_projects;
CREATE POLICY "Portfolio projects admin manage"
    ON public.portfolio_projects FOR ALL TO authenticated
    USING (
        (auth.jwt() ->> 'role') IN ('admin', 'superadmin')
        OR lower(coalesce(auth.jwt() ->> 'email', '')) IN
            ('admin@elvaveo.com', 'elvatechnologies01@gmail.com',
             'syedhussainali@elvaveo.com', 'founder@elvaveo.ai')
    )
    WITH CHECK (
        (auth.jwt() ->> 'role') IN ('admin', 'superadmin')
        OR lower(coalesce(auth.jwt() ->> 'email', '')) IN
            ('admin@elvaveo.com', 'elvatechnologies01@gmail.com',
             'syedhussainali@elvaveo.com', 'founder@elvaveo.ai')
    );

DROP POLICY IF EXISTS "Portfolio media public read" ON public.portfolio_media;
CREATE POLICY "Portfolio media public read"
    ON public.portfolio_media FOR SELECT TO anon, authenticated
    USING (
        EXISTS (
            SELECT 1 FROM public.portfolio_projects p
            WHERE p.id = portfolio_media.project_id
              AND p.status = 'published'
              AND p.client_permission_confirmed = true
        )
    );
DROP POLICY IF EXISTS "Portfolio media admin manage" ON public.portfolio_media;
CREATE POLICY "Portfolio media admin manage"
    ON public.portfolio_media FOR ALL TO authenticated
    USING (
        (auth.jwt() ->> 'role') IN ('admin', 'superadmin')
        OR lower(coalesce(auth.jwt() ->> 'email', '')) IN
            ('admin@elvaveo.com', 'elvatechnologies01@gmail.com',
             'syedhussainali@elvaveo.com', 'founder@elvaveo.ai')
    )
    WITH CHECK (
        (auth.jwt() ->> 'role') IN ('admin', 'superadmin')
        OR lower(coalesce(auth.jwt() ->> 'email', '')) IN
            ('admin@elvaveo.com', 'elvatechnologies01@gmail.com',
             'syedhussainali@elvaveo.com', 'founder@elvaveo.ai')
    );

DROP POLICY IF EXISTS "Portfolio technologies public read" ON public.portfolio_technologies;
CREATE POLICY "Portfolio technologies public read"
    ON public.portfolio_technologies FOR SELECT TO anon, authenticated
    USING (
        EXISTS (
            SELECT 1
            FROM public.portfolio_project_technologies pt
            JOIN public.portfolio_projects p ON p.id = pt.project_id
            WHERE pt.technology_id = portfolio_technologies.id
              AND p.status = 'published'
              AND p.client_permission_confirmed = true
        )
    );
DROP POLICY IF EXISTS "Portfolio technologies admin manage" ON public.portfolio_technologies;
CREATE POLICY "Portfolio technologies admin manage"
    ON public.portfolio_technologies FOR ALL TO authenticated
    USING (
        (auth.jwt() ->> 'role') IN ('admin', 'superadmin')
        OR lower(coalesce(auth.jwt() ->> 'email', '')) IN
            ('admin@elvaveo.com', 'elvatechnologies01@gmail.com',
             'syedhussainali@elvaveo.com', 'founder@elvaveo.ai')
    )
    WITH CHECK (
        (auth.jwt() ->> 'role') IN ('admin', 'superadmin')
        OR lower(coalesce(auth.jwt() ->> 'email', '')) IN
            ('admin@elvaveo.com', 'elvatechnologies01@gmail.com',
             'syedhussainali@elvaveo.com', 'founder@elvaveo.ai')
    );

DROP POLICY IF EXISTS "Portfolio project technologies public read" ON public.portfolio_project_technologies;
CREATE POLICY "Portfolio project technologies public read"
    ON public.portfolio_project_technologies FOR SELECT TO anon, authenticated
    USING (
        EXISTS (
            SELECT 1 FROM public.portfolio_projects p
            WHERE p.id = portfolio_project_technologies.project_id
              AND p.status = 'published'
              AND p.client_permission_confirmed = true
        )
    );
DROP POLICY IF EXISTS "Portfolio project technologies admin manage" ON public.portfolio_project_technologies;
CREATE POLICY "Portfolio project technologies admin manage"
    ON public.portfolio_project_technologies FOR ALL TO authenticated
    USING (
        (auth.jwt() ->> 'role') IN ('admin', 'superadmin')
        OR lower(coalesce(auth.jwt() ->> 'email', '')) IN
            ('admin@elvaveo.com', 'elvatechnologies01@gmail.com',
             'syedhussainali@elvaveo.com', 'founder@elvaveo.ai')
    )
    WITH CHECK (
        (auth.jwt() ->> 'role') IN ('admin', 'superadmin')
        OR lower(coalesce(auth.jwt() ->> 'email', '')) IN
            ('admin@elvaveo.com', 'elvatechnologies01@gmail.com',
             'syedhussainali@elvaveo.com', 'founder@elvaveo.ai')
    );

-- Portfolio files remain private. Public media is served through an application
-- route that checks the linked project's publication permission before download.
INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES (
    'portfolio-media',
    'portfolio-media',
    false,
    5242880,
    ARRAY['image/jpeg', 'image/png', 'image/webp']
)
ON CONFLICT (id) DO UPDATE
SET public = false,
    file_size_limit = EXCLUDED.file_size_limit,
    allowed_mime_types = EXCLUDED.allowed_mime_types;

DROP POLICY IF EXISTS "Portfolio media storage admin read" ON storage.objects;
CREATE POLICY "Portfolio media storage admin read"
    ON storage.objects FOR SELECT TO authenticated
    USING (
        bucket_id = 'portfolio-media'
        AND (
            (auth.jwt() ->> 'role') IN ('admin', 'superadmin')
            OR lower(coalesce(auth.jwt() ->> 'email', '')) IN
                ('admin@elvaveo.com', 'elvatechnologies01@gmail.com',
                 'syedhussainali@elvaveo.com', 'founder@elvaveo.ai')
        )
    );
DROP POLICY IF EXISTS "Portfolio media storage admin insert" ON storage.objects;
CREATE POLICY "Portfolio media storage admin insert"
    ON storage.objects FOR INSERT TO authenticated
    WITH CHECK (
        bucket_id = 'portfolio-media'
        AND (
            (auth.jwt() ->> 'role') IN ('admin', 'superadmin')
            OR lower(coalesce(auth.jwt() ->> 'email', '')) IN
                ('admin@elvaveo.com', 'elvatechnologies01@gmail.com',
                 'syedhussainali@elvaveo.com', 'founder@elvaveo.ai')
        )
    );
DROP POLICY IF EXISTS "Portfolio media storage admin update" ON storage.objects;
CREATE POLICY "Portfolio media storage admin update"
    ON storage.objects FOR UPDATE TO authenticated
    USING (
        bucket_id = 'portfolio-media'
        AND (
            (auth.jwt() ->> 'role') IN ('admin', 'superadmin')
            OR lower(coalesce(auth.jwt() ->> 'email', '')) IN
                ('admin@elvaveo.com', 'elvatechnologies01@gmail.com',
                 'syedhussainali@elvaveo.com', 'founder@elvaveo.ai')
        )
    )
    WITH CHECK (
        bucket_id = 'portfolio-media'
        AND (
            (auth.jwt() ->> 'role') IN ('admin', 'superadmin')
            OR lower(coalesce(auth.jwt() ->> 'email', '')) IN
                ('admin@elvaveo.com', 'elvatechnologies01@gmail.com',
                 'syedhussainali@elvaveo.com', 'founder@elvaveo.ai')
        )
    );
DROP POLICY IF EXISTS "Portfolio media storage admin delete" ON storage.objects;
CREATE POLICY "Portfolio media storage admin delete"
    ON storage.objects FOR DELETE TO authenticated
    USING (
        bucket_id = 'portfolio-media'
        AND (
            (auth.jwt() ->> 'role') IN ('admin', 'superadmin')
            OR lower(coalesce(auth.jwt() ->> 'email', '')) IN
                ('admin@elvaveo.com', 'elvatechnologies01@gmail.com',
                 'syedhussainali@elvaveo.com', 'founder@elvaveo.ai')
        )
    );

INSERT INTO public.portfolio_categories (name, slug, sort_order)
VALUES
    ('Website Development', 'website-development', 1),
    ('Web Applications', 'web-applications', 2),
    ('Mobile Applications', 'mobile-applications', 3),
    ('Custom Software', 'custom-software', 4),
    ('CRM & ERP', 'crm-erp', 5),
    ('AI & Automation', 'ai-automation', 6),
    ('E-commerce', 'e-commerce', 7)
ON CONFLICT (slug) DO NOTHING;

INSERT INTO public.portfolio_projects (
    category_id, title, slug, client_name, industry,
    short_description, services_provided, status, live_website_url,
    client_permission_confirmed
)
SELECT
    c.id,
    'VAM Reality',
    'vam-reality',
    'VAM Reality',
    'Multimedia Design & Execution',
    '',
    '["Website Development", "Responsive UI", "Portfolio Management", "CMS", "Admin Portal"]'::jsonb,
    'draft',
    'https://www.vamreality.pro',
    false
FROM public.portfolio_categories c
WHERE c.slug = 'website-development'
ON CONFLICT (slug) DO NOTHING;

INSERT INTO public.portfolio_projects (
    category_id, title, slug, client_name, industry,
    short_description, services_provided, status, client_permission_confirmed
)
SELECT
    c.id,
    'SUNDERWALA Real Estate',
    'sunderwala-real-estate',
    'SUNDERWALA Real Estate',
    'Real Estate',
    '',
    '["Website Development", "Custom Digital Solutions"]'::jsonb,
    'draft',
    false
FROM public.portfolio_categories c
WHERE c.slug = 'website-development'
ON CONFLICT (slug) DO NOTHING;
