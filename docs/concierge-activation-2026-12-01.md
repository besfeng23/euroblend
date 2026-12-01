# Euroblend Concierge — Gemini activation evidence (1 December 2026, PHT)

Status: **candidate only**. Production configuration, deployments and databases were not changed. Nothing here is a secret; credentials are referred to by name only.

## Gemini credential (verified)

- Source: Supabase Vault secret `gemini_api_key` (description "Gemini Studio") in the Pandora project `jcyqixttuebxqqfkjonq`.
- Governed path: `public.pandora_worker_b_gemini_request_20260829(model, body)` (service-role only, `SECURITY DEFINER`). It reads the Vault secret server-side, rejects credential material in request bodies and returns only status and the provider body. The key was never read, printed or copied during this work.
- Associated Google project and billing tier: **not verifiable** from these tools (responses report `serviceTier: standard`; the API key's project and free/paid status need the AI Studio / Google Cloud console).

## Model selection (verified 1 Dec 2026)

| Model | Result with the API's exact routing request |
|---|---|
| `gemini-3-flash-preview`, default thinking | HTTP 200 but `finishReason: MAX_TOKENS` (120 of 128 tokens spent thinking) → parser rejects → **guide mode** |
| `gemini-3-flash-preview`, `thinkingLevel: minimal` | 4/4 eligible enquiries HTTP 200, `STOP`, schema-valid JSON, ~151–154 total tokens |
| `gemini-3.5-flash-lite` (`gemini-flash-lite-latest` alias) | 3/4 valid, one HTTP 503 "high demand" (fail-closed path exercised) |
| `gemini-3-flash` | 404 not found |
| `gemini-2.5-flash-lite` | 404 "no longer available to new users" |

Recommendation: `GEMINI_MODEL=gemini-3-flash-preview` with this PR's `thinkingLevel: minimal`. It is a preview model and can change or be retired; `gemini-3.5-flash-lite` is the fallback candidate and can be selected by environment variable after its own acceptance run.

## Live routing results (exact request bytes produced by this branch's API)

| Enquiry | Mode | Gemini route (responseId) | Local template outcome |
|---|---|---|---|
| Can I offer this to my customers? | ai | trade / none (`XJQOa7b8Fe71694P8bW_6QI`) | English trade guidance |
| Can you suggest something? | ai | clarify / none (`XZQOa9LaLY_r1_oPu7qO4Qg`) before tuning; **recommend / none (`x5YOa9D0NIG4694P1Kvj4Q4`) after the discovery-signal instruction** | English local recommendation template |
| I prefer vanilla. | ai | recommend / vanilla (`YJQOa7-tBdj1694Pso6csQM`) | Vanilla Latte suggestion |
| Gusto ko ng vanilla. | ai | recommend / vanilla (`Z5QOa7uXK4iw694P75quiAI`) | Filipino Vanilla Latte suggestion |
| 2 kahon po (follow-up) | guide | not sent | Filipino, keeps Vanilla Latte, quantity 2 |
| What is the price? | guide | not sent | no price invented |
| Safe ba ito sa buntis? | guide | not sent | Filipino, no health claim |
| Does it contain real ube? | guide | not sent | no ingredient claim |
| Light Lavender. | guide | not sent | resolves to Ube Milk (alias, not a ninth product) |

The provider received only category IDs, approved product keys and validated choices; none of the raw questions appeared in the request bytes.

## Applied quota store (owner-approved 1 Dec 2026, "All")

- Migration `euroblend_concierge_quota` applied to `jcyqixttuebxqqfkjonq` (recorded version `20261201094136`).
- Verified: `public.euroblend_concierge_reserve` is SECURITY DEFINER with `search_path=""`; EXECUTE for `anon` and `service_role` only (not `authenticated`); `anon` has no schema usage or table SELECT; RLS on both tables; the schema is not exposed by PostgREST (PGRST106).
- Reservation tokens: Vault secrets `euroblend_concierge_quota_token_preview` and `euroblend_concierge_quota_token_production` (generated in-database, never returned); SHA-256 verifiers in `euroblend_concierge.runtime_tokens` (namespaces `preview`, `production`).
- Isolation check: with caps 1/1/1, preview first = true, preview second (global cap) = false, production = true, forged token = false. Synthetic rows were then deleted.
- Public REST check: anon RPC with an invalid token returns `false` (HTTP 200).

## Quota store

No Upstash Redis or Vercel KV resource was found: no Upstash integration on the accessible Vercel team, no `UPSTASH`/`KV`/`REDIS` variables on the inspected projects, and no Upstash secret in Vault. This PR adds a Supabase alternative (migration, rollback, least-privilege RPC, namespace-isolated counters) tested against a disposable PostgreSQL 17 database, including 40-way and 30-way concurrency and a mutation check (removing the lock makes the concurrency test fail). It has **not** been applied to any hosted database.

## Owner decisions required before activation

See the PR description.

## Vault-backed route RPC (owner-approved second migration, 1 Dec 2026)

- `20261201130000_euroblend_concierge_route` applied, then `20261201140000_euroblend_concierge_route_timeout` (timeout fix, below).
- Preview token rotated: new token generated on the operator box only; only its SHA-256 (prefix `e2681fa82684`) was written to `runtime_tokens`; the previous preview verifier (prefix `c919b75b038b`) is inactive. Production verifier unchanged (prefix `be46e74c6703`). The Vault secret `euroblend_concierge_quota_token_preview` is now stale (its verifier is inactive).
- Live via PostgREST as anon: valid token → `reserved:true`, HTTP 200 from Gemini, `modelVersion gemini-3-flash-preview`, responseIds `0Z0Oa6WYOeyk0r4PiNjs8A4`, `150Oa5SmFMH54-EPgLCcqAc`, route `{"topics":["trade"],"productKey":"none"}`, API `mode: ai`. Forged token → `{"reserved":false}`. No key material in any response.
- Found: five early calls ended in `canceling statement due to statement timeout` (anon role limit 3 s), which rolled back their reservations. Measured: the http extension ignores the `http.curlopt_timeout_ms` GUC (4 s request completed with a 1.5 s setting) but honors `http_set_curlopt('CURLOPT_TIMEOUT_MS')` (stopped at 1502 ms). Migration `20261201140000` uses `http_set_curlopt` (1800 ms total, 700 ms connect) and resets options after every call. The same ineffective GUC is used by Pandora's `pandora_worker_b_gemini_api_20260829`.
- Found: the key is on the Gemini **free tier**. Provider response `429 RESOURCE_EXHAUSTED`, quota `GenerateRequestsPerDayPerProjectPerModel-FreeTier`, value 20, model dimension `gemini-3-flash`. Today's allowance was used by this verification. The limit is per Google project, so Euroblend shares it with every other workload using `gemini_api_key`.
