-- Pin search_path on the updated_at helper
alter function public.set_updated_at() set search_path = public;

-- These two functions are only meant to run as triggers, not be called
-- directly over the REST RPC endpoint. Revoke direct execute from
-- anon/authenticated; trigger invocation is unaffected by this revoke.
revoke execute on function public.check_budget_entry_category_owner() from public, anon, authenticated;
revoke execute on function public.handle_new_user() from public, anon, authenticated;
