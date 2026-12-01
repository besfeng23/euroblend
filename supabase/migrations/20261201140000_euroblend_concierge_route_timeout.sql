-- Euroblend Concierge: enforce the Gemini HTTP timeout.
-- Measured 1 Dec 2026 on jcyqixttuebxqqfkjonq: the http extension (1.6) ignores
-- the http.curlopt_timeout_ms GUC (a 1.5 s setting let a 4 s request complete),
-- while http_set_curlopt('CURLOPT_TIMEOUT_MS') is honored (stopped at 1502 ms).
-- Without it, slow provider calls hit the anon role's 3 s statement timeout,
-- which aborts the transaction and rolls back the quota reservation.
-- http_set_curlopt is session-scoped, so options are reset after every call to
-- avoid leaking settings to other workloads on pooled connections.
-- Rollback: supabase/rollback/20261201140000_euroblend_concierge_route_timeout_down.sql
begin;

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
  perform extensions.http_set_curlopt('CURLOPT_TIMEOUT_MS', '1800');
  perform extensions.http_set_curlopt('CURLOPT_CONNECTTIMEOUT_MS', '700');
  begin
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
  exception when others then
    v_key := null;
    perform extensions.http_reset_curlopt();
    return jsonb_build_object('status', 0, 'error', 'provider_unavailable');
  end;
  v_key := null;
  perform extensions.http_reset_curlopt();
  begin
    v_body := nullif(v_response.content, '')::jsonb;
  exception when others then
    v_body := null;
  end;
  return jsonb_build_object('status', v_response.status, 'body', v_body);
end;
$$;
revoke all on function euroblend_concierge.gemini_http(text, text) from public, anon, authenticated, service_role;

commit;
