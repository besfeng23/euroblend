# Euro Blend — Ube Collection

Production: https://euroblend.vercel.app/  
Source: https://github.com/besfeng23/euroblend

## Current release direction (1 December 2026)

Euro Blend is a Philippine-market beverage presentation. The static Vercel site includes the collection, eight product pages, trade information, a printable trade sheet, a privacy notice and an enquiry composer. Customers choose flavors, review a message and copy or share it with the official contact. The website does not transmit orders, take payment or persist customer leads.

### Canonical eight product names

1. Ube Macchiato
2. Ube Criollo Cacao
3. Ube Criollo with Salted Caramel
4. Salted Caramel Latte
5. Vanilla Latte
6. Classic Ube Latte
7. Deep Ube Latte
8. Ube Milk

The owner-approved 29 November list supersedes older abbreviated names. `catalogue.js` is the shared source for product keys, names, slugs, groups, safe descriptions and verified image paths. Legacy names are accepted only as input aliases. Light Lavender identifies Ube Milk, never a ninth product. Product names alone do not prove ingredients, taste, caffeine, nutrition or provenance.

### Locked branding and public claims

- Use **EURO BLEND**. Do not reintroduce the retired numeric prefix, invented packaging, unsupported prepared-drink colors, a new logo or a replacement contact email.
- Preserve Joevy’s approved packaging colors and artwork. The four existing packaging reference families remain available; the four missing photographic sets use name cards. Do not confuse a design proof with an approved real-product photograph or editable production master.
- The working website address is `euroblend.vercel.app`. The custom `.com` domain redirected to an unrelated sale listing during the 1 December audit; it is not an owned/connected contact destination. Domain acquisition and packaging-master corrections require their own verified inputs.
- Official owner-supplied Facebook contact: https://www.facebook.com/share/1deLJW2QHp/ . Phone: +63 917 100 8669. Opening Facebook does not transmit a message.
- Prices, ingredients, allergens, nutrition, caffeine, preparation, availability, certification, weights, pack quantities, shipping and commercial terms remain unpublished until authoritative product evidence is supplied.
- Product structured data includes only known names, brand, URLs and reference images. It does not invent offers, availability, ratings or certification.

### Source media

The supplied `videos/euroblend-clean.mp4` master remains unchanged. The website uses a 527,699-byte silent hero loop and a 1,557,961-byte silent web film. Legacy pack and domain shots were excluded from the web derivatives, with a factual current-URL endcard. The edit is approximately 9.5 seconds and is not presented as the original full audiovisual commercial. See [media provenance](videos/MEDIA-NOTES.md) for cuts, hashes and reproduction steps.

Small screens, reduced-motion preferences and data-saving connections start from the poster. Background motion has a separate control and pauses when out of view or the page is hidden. The full web edit loads on demand.

## Enquiries and privacy

Selected product keys (up to three), personal/business goal and a bounded quantity may persist in the current tab’s session storage. Edited message text, names and contact details are not persisted. Copying and native sharing are explicit user actions with reviewable text and failure/cancellation feedback. No success state claims a lead was received. Deep links accept approved product keys or slugs; individual product pages have canonical URLs.

Vercel Web Analytics was enabled on the existing Hobby plan for production page views. The integration drops query strings, fragments and unknown page paths, respects Do Not Track / Global Privacy Control, and does not load in previews. Custom-event hooks accept only fixed event names and approved flavor/goal identifiers, but **paid custom-event collection remains disabled**. No plan upgrade, advertising tracker or new database is part of this release. Analytics activation must be verified after deployment before claiming measured traffic.

## Concierge

`concierge-knowledge.js` uses the shared catalogue and returns bilingual approved templates. It preserves validated product, topic, purchase goal, preference, quantity, pending question and bounded recent topics in the current page. Clear chat resets the state.

The API accepts bounded JSON input and checks method, content type, body size and same-origin browser requests. Missing configuration, unsafe provider output, unavailable quota service, exhausted limits or provider failure returns the local guide.

AI assistance is **intent routing only**. Gemini receives fixed semantic category IDs, approved product identifiers and validated conversational choices, never the raw question, free text, names, addresses, phone numbers or email addresses. Its output must be exactly the allowed `{topics, productKey}` structure. Any generated reply/prose or unapproved field rejects the response. Every displayed answer is composed from local templates. A mock test is not production model-activation proof.

### Optional AI activation and quota requirements

- AI remains off unless `CONCIERGE_AI_ENABLED=true`, the approved `GEMINI_MODEL`, Vault-injected `GEMINI_API_KEY` and an authorized working quota store are configured server-side. Never commit or expose credentials.
- The existing limiter supports approved Upstash REST endpoints through `CONCIERGE_REDIS_URL` and `CONCIERGE_REDIS_TOKEN`. This release does not create a store or purchase a plan.
- Alternatively, an existing authorized Supabase database can enforce the same caps through `supabase/migrations/20261201120000_euroblend_concierge_quota.sql` (rollback in `supabase/rollback/`). Configure `CONCIERGE_QUOTA_SUPABASE_URL` (project root URL), `CONCIERGE_QUOTA_SUPABASE_KEY` (the public anon/publishable key) and `CONCIERGE_QUOTA_TOKEN` (a single-purpose random token whose SHA-256 verifier is stored in `euroblend_concierge.runtime_tokens` with a `preview` or `production` namespace). Configure exactly one backend; configuring both fails closed. The anon role can only execute `public.euroblend_concierge_reserve`; it cannot read either table. The database derives the UTC day/minute itself and serializes check-then-increment with a per-namespace transaction lock. The migration is not applied automatically and needs explicit owner approval for any production database.
- **Vault proxy mode (preferred):** set `CONCIERGE_GEMINI_PROXY=supabase` and leave `GEMINI_API_KEY` unset. The API then calls `public.euroblend_concierge_route` (migration `20261201130000`). In one transaction the function checks the model allowlist, request shape (exact keys, ≤8 KB, output cap ≤256) and rejects emails, phone numbers and key material. It then reserves quota atomically and, only if granted, calls Gemini through `extensions.http` with the Vault secret `gemini_api_key`. It returns only the candidate parts, finish reason, model version, response ID and token count. Setting both a key and the proxy fails closed. Concurrent calls in a namespace are serialized; a waiter gives up after 1 s (`lock_timeout`) and the API falls back to guide mode.
- Gemini 3 models think by default. With the 128-token routing cap, default thinking ended responses with `MAX_TOKENS` (measured 1 December 2026), which silently produced guide mode. Gemini 3 routing requests therefore set `thinkingLevel: minimal`.
- `CONCIERGE_DAILY_LIMIT` must be an integer from 1 to 500. Optional `CONCIERGE_CLIENT_DAILY_LIMIT` is 1–100 (default min(global,20)); `CONCIERGE_CLIENT_MINUTE_LIMIT` is 1–10 (default min(clientDaily,4)). Caps cannot exceed the global allowance.
- One atomic Lua reservation checks all three caps before incrementing any counter. A blocked client cannot consume the shared allowance.
- Client identity uses the trusted Vercel network header and a daily rotating keyed digest. IPv6 is normalized to its /64 network. Raw addresses are not written into counters. Daily counters expire within 48 hours and minute counters within 120 seconds. Configure provider-side billing/quota controls before activation.
- The app does not persist chat transcripts. Hosting/security logs are governed by the hosting provider. The public privacy notice describes the application behavior without promising that hosting logs do not exist.

## Build, verification and delivery

Node.js **24.x** is pinned in `package.json`, CI and the Vercel project. There are no application npm dependencies.

```sh
npm ci --ignore-scripts
npm run build
npm run check
```

The quota database tests need a disposable PostgreSQL 17 database: set `CONCIERGE_QUOTA_TEST_PG` to its connection string (never a shared or production database). CI provides one and sets `CI_REQUIRE_PG=1`, so the tests cannot be skipped there.

The build regenerates product pages, the privacy notice, printable trade sheet, branded 404, sitemap and exact CSP hashes from reviewed templates/catalogue. Commit generated outputs. CI fails on generated-file drift, product-name drift, broken local assets/links/fragments, private analytics payloads, unsafe API behavior and media budgets. GitHub Actions are pinned to immutable SHAs. The old unauthenticated gateway probe was removed because an HTTP error response did not establish authenticated AI readiness.

All changes go through a reviewed GitHub PR with a preview; do not merge without Mark’s approval. The 1 December remediation was requested by Mark after the full audit. Validate the exact candidate in a browser, including narrow/high-zoom layouts, keyboard focus, all product states, both pack modes, enquiry selection/quantity/reload, copy/share cancellation, chat context and API fallback. Obtain substantive different-vendor review, verify the actual deployed source and retain a rollback target. Do not claim unperformed mobile hardware, production Redis, AI-provider or end-to-end lead-receipt tests.

See [remediation envelope](docs/audit-remediation-2026-12-01.md) for scope and remaining evidence dependencies. Preserve existing unrelated PRs and source history. No unapproved spending, new database, checkout, domain purchase or message sending is part of this change.
