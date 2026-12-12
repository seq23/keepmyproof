# Staging

Staging: not built — KeepMyProof has no server worth a staging copy yet. Its only server code is the store-review
route (Cloudflare Pages Functions `site/functions/api/review/`, `site/server/review.mjs`, D1 migration
`site/migrations/0001_review.sql`), and the app keeps everything on the phone (no accounts, no server).

## The rule

Every server change runs on a staging copy before production, the same as ApprovalPrep (`approvalprep`
`docs/STAGING.md`, #254) and Peace Be Still (`peace-be-still` `docs/STAGING.md`, #232). Changing the review route
is fine (`tests/review-unlock.test.ts` covers it). **The first PR that adds server code builds staging in the same
PR:**

- any new Pages Function, server module or D1 migration, a Worker, or a `wrangler.toml`/`wrangler.jsonc`;
- a staging copy with its own D1 (and KV/R2), TEST/sandbox keys only (RevenueCat Test Store or Stripe TEST; the
  server refuses a live key on staging with a named stop), never a production secret;
- production deployed only by a GitHub Actions release (`scripts/deploy/release.mjs`): staging, a marked TEST smoke
  on staging, then production. The Cloudflare token lives only in a GitHub environment secret set from the vault by
  name, never in a Pages or Worker variable;
- a staging flag goes on one step, never a whole job (Dream Wedding #326);
- then this file's first line becomes `Staging: built — ...` and `tests/staging-rule.test.ts` is replaced by the
  release test.

## The check

`tests/staging-rule.test.ts` (runs in `npm run check`, every PR):

- fails when tracked server code grows beyond the review route without staging built;
- fails when any workflow or script deploys a Worker, or deploys the production branch by command (Pages builds
  `main` itself; `scripts/preview/host.mjs` publishes previews only).
