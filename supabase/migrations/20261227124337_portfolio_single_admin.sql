CREATE OR REPLACE FUNCTION public.is_portfolio_admin()
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY INVOKER
SET search_path = ''
AS $function$
    SELECT lower(coalesce(auth.jwt() ->> 'email', '')) = 'hussain.ali@elvaveo.com';
$function$;

REVOKE ALL ON FUNCTION public.is_portfolio_admin() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.is_portfolio_admin() TO authenticated;

DROP POLICY IF EXISTS "Portfolio categories admin manage" ON public.portfolio_categories;
CREATE POLICY "Portfolio categories admin manage"
    ON public.portfolio_categories FOR ALL TO authenticated
    USING (public.is_portfolio_admin())
    WITH CHECK (public.is_portfolio_admin());

DROP POLICY IF EXISTS "Portfolio projects admin manage" ON public.portfolio_projects;
CREATE POLICY "Portfolio projects admin manage"
    ON public.portfolio_projects FOR ALL TO authenticated
    USING (public.is_portfolio_admin())
    WITH CHECK (public.is_portfolio_admin());

DROP POLICY IF EXISTS "Portfolio media admin manage" ON public.portfolio_media;
CREATE POLICY "Portfolio media admin manage"
    ON public.portfolio_media FOR ALL TO authenticated
    USING (public.is_portfolio_admin())
    WITH CHECK (public.is_portfolio_admin());

DROP POLICY IF EXISTS "Portfolio technologies admin manage" ON public.portfolio_technologies;
CREATE POLICY "Portfolio technologies admin manage"
    ON public.portfolio_technologies FOR ALL TO authenticated
    USING (public.is_portfolio_admin())
    WITH CHECK (public.is_portfolio_admin());

DROP POLICY IF EXISTS "Portfolio project technologies admin manage" ON public.portfolio_project_technologies;
CREATE POLICY "Portfolio project technologies admin manage"
    ON public.portfolio_project_technologies FOR ALL TO authenticated
    USING (public.is_portfolio_admin())
    WITH CHECK (public.is_portfolio_admin());

DROP POLICY IF EXISTS "Portfolio media storage admin read" ON storage.objects;
CREATE POLICY "Portfolio media storage admin read"
    ON storage.objects FOR SELECT TO authenticated
    USING (bucket_id = 'portfolio-media' AND public.is_portfolio_admin());

DROP POLICY IF EXISTS "Portfolio media storage admin insert" ON storage.objects;
CREATE POLICY "Portfolio media storage admin insert"
    ON storage.objects FOR INSERT TO authenticated
    WITH CHECK (bucket_id = 'portfolio-media' AND public.is_portfolio_admin());

DROP POLICY IF EXISTS "Portfolio media storage admin update" ON storage.objects;
CREATE POLICY "Portfolio media storage admin update"
    ON storage.objects FOR UPDATE TO authenticated
    USING (bucket_id = 'portfolio-media' AND public.is_portfolio_admin())
    WITH CHECK (bucket_id = 'portfolio-media' AND public.is_portfolio_admin());

DROP POLICY IF EXISTS "Portfolio media storage admin delete" ON storage.objects;
CREATE POLICY "Portfolio media storage admin delete"
    ON storage.objects FOR DELETE TO authenticated
    USING (bucket_id = 'portfolio-media' AND public.is_portfolio_admin());

NOTIFY pgrst, 'reload schema';
