-- Rollback for 20261201140000: restore the 20261201130000 definition of
-- euroblend_concierge.gemini_http by re-applying that migration (idempotent).
\ir ../migrations/20261201130000_euroblend_concierge_route.sql
