-- Apply caller permissions and RLS to portfolio public views.
-- Column-level grants preserve curated public reads without exposing private fields.
BEGIN;

ALTER VIEW public.portfolio_public_projects
    SET (security_barrier = true, security_invoker = true);
ALTER VIEW public.portfolio_public_media
    SET (security_barrier = true, security_invoker = true);
ALTER VIEW public.portfolio_public_technologies
    SET (security_barrier = true, security_invoker = true);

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

GRANT SELECT ON public.portfolio_public_projects TO anon, authenticated;
GRANT SELECT ON public.portfolio_public_media TO anon, authenticated;
GRANT SELECT ON public.portfolio_public_technologies TO anon, authenticated;

COMMIT;

NOTIFY pgrst, 'reload schema';
