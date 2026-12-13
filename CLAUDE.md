# keepmyproof

Read AGENTS.md first: it holds the working rules for this repository.
Read [DESIGN.md](DESIGN.md) before changing any app screen or website page.

- Model use: nothing paid. Every model call goes through the one model plan (boss-os
  `src/shared/models/chains.json`) via `search-loop/free-reader`, $0 lanes only; no model id is
  written in this repo (`model-plan.allow.json` lists the exceptions, checked by `npm run validate`).
  See `docs/cost/zero-paid-llm.md`.
- Website: `site/` (static, Cloudflare Pages). Landing pages and the /vault hub: `site/landings.mjs`.
  Identity and sameAs: `site/data/entity.json`.
- Search data: `data/search-console/` is written daily by `.github/workflows/search-console-daily.yml`.

## Company brain

Read `~/Brains/keepmyproof.md` (this app's facts, priorities, voice and settled decisions) and `~/Brains/spry.md` (what every Spry Labs app shares) before any work. New business facts go to the brain via Boss OS, not into this repo or memory. Repo how-tos stay in `docs/`.
