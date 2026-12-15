# Working rules

This repository is public. Use invented fixtures only. Never commit credentials,
personal contacts, customer records or private business data.
Read README.md and docs/architecture.md before changing data or billing paths.
Keep approved EN/ES/ZH/KO copy in src/strings.ts and topic definitions in topics.json.
Run `npm run check` once for typecheck, behavior tests and the safety runner.
Staging before production (docs/STAGING.md): the first PR that adds server code (a new Pages Function,
server module, D1 migration, Worker or wrangler config) builds the staging copy and the Actions release in the
same PR; nothing deploys a Worker or production by command (tests/staging-rule.test.ts).
For behavior fixes, demonstrate the regression by breaking the fix, seeing the
relevant test fail, and restoring it. Never pin prose in tests.
No analytics, accounts, automatic sharing, store submission or paid operations.
Only RevenueCat may use the app's network, plus the one Android review-code check in
src/billing/review.android.ts (Google Play's reviewer; Android bundle only); backup uses the system picker/share.
Every build behaves the same: no screenshot block, no review-only or remote-switched feature on iOS. The one
server-set thing is which store prices RevenueCat offers (the launch-week lifetime card, store/review-notes.md).
Keep one safety runner; register every check in validators.registry.json.

## Docs first

Before using a library, framework, API or cloud service, read its current official docs for the version in this repo's lockfile or pins: the vendor's docs site, its `llms.txt` or `--help`; for Anthropic and Claude docs, the Claude Docs MCP when it is connected. Never write against memory of an API. Cite the doc URL in the PR body.
