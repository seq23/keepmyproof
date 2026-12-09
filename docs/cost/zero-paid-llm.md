# Zero paid LLM — keepmyproof

Owner policy: nothing paid. The app makes no model calls at all (papers never leave the phone).

| Call site | What it does | Models | Guard |
|---|---|---|---|
| `scripts/translate-facts.mjs` (run by hand) | Translates verified state facts into Chinese and Korean | the model plan's kind 4 (public writing in bulk), $0 lanes only, read by `search-loop/free-reader` | a reported cost or an answer from a model off the plan throws `PaidCostError` and the run stops |
| Search Loop (`.github/workflows/search-loop.yml`, engine `seq23/search-loop`) | Drafts question pages | the engine's own $0 lanes (OpenRouter `:free`, Gemini no-billing project, Workers AI inside its free daily allowance) | the engine fails closed on any unknown cost |

`config/llm_routing.json` holds only the policy (`max_cost_usd: 0`, no paid fallback). The models and
their order live in ONE place, boss-os `src/shared/models/chains.json`; this repo keeps no list.
`npm run validate` runs search-loop's `model-call-check`, which fails on any model id or provider call
outside `model-plan.allow.json`.
