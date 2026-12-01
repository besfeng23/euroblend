-- Rollback for 20261201120000_euroblend_concierge_quota.sql.
-- Removes only Euroblend Concierge quota objects. Set CONCIERGE_AI_ENABLED=false
-- (the persistent kill switch) and redeploy before running this.
begin;
drop function if exists public.euroblend_concierge_reserve(text, text, integer, integer, integer);
drop schema if exists euroblend_concierge cascade;
commit;
