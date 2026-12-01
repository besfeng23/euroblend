-- Euroblend Concierge: Vault-backed Gemini routing proxy with atomic quota.
-- The Gemini API key stays in Supabase Vault (secret name gemini_api_key) and
-- is only ever placed in an outbound HTTP header. It is never returned, logged
-- or stored. Requires 20261201120000_euroblend_concierge_quota.sql.
-- Rollback: supabase/rollback/20261201130000_euroblend_concierge_route_down.sql
begin;

-- Reservation core shared by the boolean RPC and the routing proxy. Not
-- callable by API roles directly.
create or replace function euroblend_concierge.reserve_core(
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
  delete from euroblend_concierge.quota_counters
  where ctid in (select ctid from euroblend_concierge.quota_counters where expires_at <= v_now limit 50);
  return true;
end;
$$;
revoke all on function euroblend_concierge.reserve_core(text, text, integer, integer, integer) from public, anon, authenticated, service_role;

-- The public boolean RPC keeps its signature and behavior.
create or replace function public.euroblend_concierge_reserve(
  p_token text, p_client text, p_daily integer, p_client_daily integer, p_client_minute integer
)
returns boolean
language sql
volatile
security definer
set search_path = ''
as $$
  select euroblend_concierge.reserve_core(p_token, p_client, p_daily, p_client_daily, p_client_minute);
$$;
revoke all on function public.euroblend_concierge_reserve(text, text, integer, integer, integer) from public, authenticated;
grant execute on function public.euroblend_concierge_reserve(text, text, integer, integer, integer) to anon, service_role;

-- Outbound HTTP call, isolated so tests can substitute a local fixture.
-- Uses the same extensions.http mechanism as Pandora's Gemini transport.
create or replace function euroblend_concierge.gemini_http(p_model text, p_payload text)
returns jsonb
language plpgsql
volatile
security definer
set search_path = ''
as $$
declare
  v_key text;
  v_response record;
  v_body jsonb;
begin
  select s.decrypted_secret into v_key from vault.decrypted_secrets s where s.name = 'gemini_api_key' limit 1;
  if nullif(pg_catalog.btrim(v_key), '') is null then
    return jsonb_build_object('status', 0, 'error', 'credential_unavailable');
  end if;
  -- Below the anon role's 3s statement timeout, so a slow provider returns a
  -- sanitized timeout instead of aborting the reservation transaction.
  perform pg_catalog.set_config('http.curlopt_timeout_ms', '2200', true);
  perform pg_catalog.set_config('http.curlopt_connecttimeout_ms', '1000', true);
  select * into v_response from extensions.http((
    'POST'::extensions.http_method,
    ('https://generativelanguage.googleapis.com/v1beta/models/' || p_model || ':generateContent')::varchar,
    array[
      extensions.http_header('x-goog-api-key', v_key),
      extensions.http_header('content-type', 'application/json'),
      extensions.http_header('user-agent', 'Euroblend-Concierge-Route/1.0')
    ]::extensions.http_header[],
    'application/json'::varchar,
    p_payload::varchar
  )::extensions.http_request);
  v_key := null;
  begin
    v_body := nullif(v_response.content, '')::jsonb;
  exception when others then
    v_body := null;
  end;
  return jsonb_build_object('status', v_response.status, 'body', v_body);
end;
$$;
revoke all on function euroblend_concierge.gemini_http(text, text) from public, anon, authenticated, service_role;

-- Reserve quota, then (only if granted) call Gemini with the minimized routing
-- request. Returns {reserved:false} or {reserved:true,status,body?,error?}.
-- The body is reduced to the fields the API needs; the key is never returned.
create or replace function public.euroblend_concierge_route(
  p_token text,
  p_client text,
  p_daily integer,
  p_client_daily integer,
  p_client_minute integer,
  p_model text,
  p_request jsonb
)
returns jsonb
language plpgsql
volatile
security definer
set search_path = ''
set lock_timeout = '1000ms'
as $$
declare
  v_payload text;
  v_result jsonb;
  v_body jsonb;
  v_candidate jsonb;
begin
  -- Validate the request shape before spending any quota.
  if p_model is null or p_model not in ('gemini-3-flash-preview', 'gemini-3.5-flash-lite')
     or p_request is null or jsonb_typeof(p_request) <> 'object'
     or (select array_agg(k order by k) from jsonb_object_keys(p_request) k) <> array['contents', 'generationConfig', 'systemInstruction']
     or jsonb_typeof(p_request->'contents') <> 'array' or jsonb_array_length(p_request->'contents') <> 1
     or jsonb_typeof(p_request->'generationConfig') <> 'object'
     or coalesce((p_request->'generationConfig'->>'maxOutputTokens')::numeric, 0) not between 1 and 256 then
    return jsonb_build_object('reserved', false, 'error', 'invalid_request');
  end if;
  v_payload := p_request::text;
  if octet_length(v_payload) > 8192 then
    return jsonb_build_object('reserved', false, 'error', 'request_too_large');
  end if;
  if v_payload ~ 'AIza[0-9A-Za-z_-]{20,}'
     or v_payload ~* '"(gemini_api_key|authorization|cookie|private_key|service_role_key)"[[:space:]]*:'
     or v_payload ~ '[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}'
     or v_payload ~ '\+?[0-9][0-9 ()-]{8,}[0-9]' then
    return jsonb_build_object('reserved', false, 'error', 'rejected_content');
  end if;

  if not euroblend_concierge.reserve_core(p_token, p_client, p_daily, p_client_daily, p_client_minute) then
    return jsonb_build_object('reserved', false);
  end if;

  begin
    v_result := euroblend_concierge.gemini_http(p_model, v_payload);
  exception when others then
    -- Timeouts and transport failures keep the reservation (an attempt was made).
    return jsonb_build_object('reserved', true, 'status', 0, 'error', 'provider_unavailable');
  end;

  if coalesce((v_result->>'status')::integer, 0) <> 200 then
    return jsonb_build_object('reserved', true, 'status', coalesce((v_result->>'status')::integer, 0),
      'error', coalesce(v_result->>'error', 'provider_error'));
  end if;
  v_body := v_result->'body';
  v_candidate := v_body->'candidates'->0;
  return jsonb_build_object('reserved', true, 'status', 200, 'body', jsonb_build_object(
    'candidates', case when v_candidate is null then '[]'::jsonb else jsonb_build_array(jsonb_build_object(
      'finishReason', v_candidate->'finishReason',
      'content', jsonb_build_object('parts', coalesce((
        select jsonb_agg(jsonb_strip_nulls(jsonb_build_object('text', p->'text', 'thought', p->'thought')))
        from jsonb_array_elements(case when jsonb_typeof(v_candidate->'content'->'parts') = 'array' then v_candidate->'content'->'parts' else '[]'::jsonb end) p
      ), '[]'::jsonb))
    )) end,
    'modelVersion', v_body->'modelVersion',
    'responseId', v_body->'responseId',
    'usageMetadata', jsonb_build_object('totalTokenCount', v_body->'usageMetadata'->'totalTokenCount')
  ));
end;
$$;
revoke all on function public.euroblend_concierge_route(text, text, integer, integer, integer, text, jsonb) from public, authenticated;
grant execute on function public.euroblend_concierge_route(text, text, integer, integer, integer, text, jsonb) to anon, service_role;

commit;
