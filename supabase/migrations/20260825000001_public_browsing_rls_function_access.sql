-- Existing SELECT policies also invoke these role helpers. Anonymous callers
-- receive false/null from them, but need EXECUTE permission for policy checks.
GRANT EXECUTE ON FUNCTION public.get_user_role() TO anon;
GRANT EXECUTE ON FUNCTION public.is_active_user() TO anon;
GRANT EXECUTE ON FUNCTION public.is_committee_or_admin() TO anon;
GRANT EXECUTE ON FUNCTION public.is_admin() TO anon;
GRANT EXECUTE ON FUNCTION public.get_own_role_id() TO anon;
