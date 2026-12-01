-- Rollback for 20261201130000_euroblend_concierge_route.sql.
-- Set CONCIERGE_AI_ENABLED=false and redeploy first. Removes the Vault-backed
-- routing proxy. public.euroblend_concierge_reserve keeps working: it is
-- restored to its self-contained 20261201120000 definition before the shared
-- core is dropped.
begin;
drop function if exists public.euroblend_concierge_route(text, text, integer, integer, integer, text, jsonb);
drop function if exists euroblend_concierge.gemini_http(text, text);
commit;
\ir ../migrations/20261201120000_euroblend_concierge_quota.sql
drop function if exists euroblend_concierge.reserve_core(text, text, integer, integer, integer);
