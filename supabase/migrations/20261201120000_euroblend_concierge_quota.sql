-- Euroblend Concierge: atomic Gemini routing quota (Supabase alternative to Upstash).
-- Not applied automatically. Applying this to any production database requires
-- explicit owner authorization. Rollback: supabase/rollback/20261201120000_euroblend_concierge_quota_down.sql
begin;

create schema if not exists euroblend_concierge;
revoke all on schema euroblend_concierge from public;

-- One row per issued runtime token. Only the SHA-256 verifier is stored.
-- The namespace isolates counters (for example 'preview' vs 'production'),
-- so a preview token can never consume or observe production allowance.
create table if not exists euroblend_concierge.runtime_tokens (
  token_sha256 bytea primary key check (octet_length(token_sha256) = 32),
  namespace text not null check (namespace ~ '^[a-z][a-z0-9-]{1,31}$'),
  active boolean not null default true,
  created_at timestamptz not null default now()
);

create table if not exists euroblend_concierge.quota_counters (
  namespace text not null,
  bucket text not null check (bucket ~ '^(global:[0-9]{4}-[0-9]{2}-[0-9]{2}|client:[0-9]{4}-[0-9]{2}-[0-9]{2}:[a-f0-9]{64}|minute:[0-9]{1,12}:[a-f0-9]{64})$'),
  count integer not null check (count >= 0),
  expires_at timestamptz not null,
  primary key (namespace, bucket)
);
create index if not exists quota_counters_expires_at on euroblend_concierge.quota_counters (expires_at);

revoke all on all tables in schema euroblend_concierge from public, anon, authenticated;
alter table euroblend_concierge.runtime_tokens enable row level security;
alter table euroblend_concierge.quota_counters enable row level security;

-- Checks all three caps before changing any counter, inside one transaction
-- guarded by a per-namespace advisory lock. Returns true only when a model
-- attempt may proceed. Every invalid input returns false (fail closed).
create or replace function public.euroblend_concierge_reserve(
  p_token text,
  p_client text,
  p_daily integer,
  p_client_daily integer,
  p_client_minute integer
)
returns boolean
language plpgsql
volatile
security definer
set search_path = ''
as $$
declare
  v_namespace text;
  v_now timestamptz := clock_timestamp();
  v_day text;
  v_minute bigint;
  v_keys text[];
  v_limits integer[];
  v_expiry timestamptz[];
  v_current integer;
  i integer;
begin
  if p_token is null or p_token !~ '^[A-Za-z0-9_-]{43,128}$'
     or p_client is null or p_client !~ '^[a-f0-9]{64}$'
     or p_daily is null or p_daily < 1 or p_daily > 500
     or p_client_daily is null or p_client_daily < 1 or p_client_daily > 100
     or p_client_minute is null or p_client_minute < 1 or p_client_minute > 10 then
    return false;
  end if;

  select t.namespace into v_namespace
  from euroblend_concierge.runtime_tokens t
  where t.token_sha256 = pg_catalog.sha256(pg_catalog.convert_to(p_token, 'UTF8')) and t.active;
  if v_namespace is null then
    return false;
  end if;

  v_day := to_char(v_now at time zone 'UTC', 'YYYY-MM-DD');
  v_minute := floor(extract(epoch from v_now) / 60)::bigint;
  v_keys := array['global:' || v_day, 'client:' || v_day || ':' || p_client, 'minute:' || v_minute || ':' || p_client];
  v_limits := array[p_daily, least(p_daily, p_client_daily), least(p_daily, p_client_daily, p_client_minute)];
  v_expiry := array[v_now + interval '48 hours', v_now + interval '48 hours', v_now + interval '120 seconds'];

  -- Serialize reservations per namespace so check-then-increment is atomic.
  perform pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtextextended('euroblend_concierge:' || v_namespace, 0));

  for i in 1..3 loop
    select c.count into v_current
    from euroblend_concierge.quota_counters c
    where c.namespace = v_namespace and c.bucket = v_keys[i] and c.expires_at > v_now;
    if coalesce(v_current, 0) >= v_limits[i] then
      return false;
    end if;
  end loop;

  for i in 1..3 loop
    insert into euroblend_concierge.quota_counters as c (namespace, bucket, count, expires_at)
    values (v_namespace, v_keys[i], 1, v_expiry[i])
    on conflict (namespace, bucket) do update
      set count = case when c.expires_at > v_now then c.count + 1 else 1 end,
          expires_at = case when c.expires_at > v_now then c.expires_at else excluded.expires_at end;
  end loop;

  -- Bounded housekeeping; counters never hold raw addresses or messages.
  delete from euroblend_concierge.quota_counters
  where ctid in (select ctid from euroblend_concierge.quota_counters where expires_at <= v_now limit 50);

  return true;
end;
$$;

revoke all on function public.euroblend_concierge_reserve(text, text, integer, integer, integer) from public, authenticated;
grant execute on function public.euroblend_concierge_reserve(text, text, integer, integer, integer) to anon, service_role;

commit;
