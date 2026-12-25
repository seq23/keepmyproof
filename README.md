# KeepMyProof

Private papers, photos and notes, organized on your phone. No account, ads,
analytics, AI processing, inbox access or automatic sharing. English, US Spanish,
Simplified Chinese and Korean (all written for US residents) follow the phone until
a language is picked on the first screen or in Settings; the pick is kept. All seven
launch folders and suggested checklists come from **topics.json**, the single topic
catalog. Spanish, Chinese and Korean launch as written, without a native reader
(owner ruling 2 Nov 2026; `language_status` in topics.json); `tests/strings.test.ts` fails if any string, folder
name or checklist line is missing in any language, or would overflow a 390pt phone.
Chinese and Korean use the system fonts (no serif headings); Korean wraps by word.

**Take a photo** (on the Add screen, any folder) opens the camera straight into the vault. The camera
permission is asked only on that tap; the photo is never saved to Photos and nothing is uploaded. Its dates
are recorded exactly as an imported photo's (`src/core/camera.ts`): "saved" by the vault, "taken" from the
photo's own EXIF time. Camera turned off or missing: the app says so and opens the photo library instead.

Free includes 25 items, app lock, both dates, checklist ticks, full-folder PDF,
original-file export, encrypted backup and restore. The limit stops **adding**.
Plus adds unlimited items, custom folders, tags and PDFs selected by item or date.
The US list price is $39.99 once, for life; there is no subscription. Nothing here
charges money; purchases use a sandbox provider or the non-purchasing mock.

## Run

Use Node 24 LTS and npm. Expo SDK 58.0.22 uses stable React Native 0.88.1
(the installed Expo compatibility table supplies module versions).

```sh
npm ci --no-audit --no-fund
npm run check
npm run ios       # local development build; requires Xcode
# or: npm run android  # requires Android SDK / emulator or a connected phone
npm start         # offline Metro, after the development build is installed
```

This is a native app; use a development build rather than a browser or Expo Go.
To see every screen without a Mac or store account, see [preview](docs/preview.md).
The app's only server code is the Google Play review-code route (`site/functions/api/review`). Its SQLite database holds
only authenticated ciphertext; file bytes and metadata are encrypted together.
The device key lives in the platform secure store. See [architecture](docs/architecture.md).

## Backup, restore and exports

Setup shows a random 12-word recovery phrase once and requires the full phrase
again before finishing. The phrase is never saved or sent. Record it away from
the phone. Losing both the phone and phrase makes the encrypted backup unusable.

Backup creates a new encrypted `.kmp` file. Save it through the system share sheet
to your own iCloud Drive or Google Drive. In Backup, tap **Check the saved backup**,
choose that file, then tap the check button
to verify it. Sharing alone never sets “last backup checked.” Every file hash and
the complete current snapshot must match before that date changes.

A fresh install can restore directly from the first screen with just the backup,
its phrase and a new app passcode. An existing installation merges missing items
without duplicates. Conflicting versions stop the entire restore so neither copy
is silently overwritten. Existing installations keep their own confirmed recovery
phrase for future backups. Wrong phrases, corrupt data and failed commits leave
live data untouched. Backups are separate files; a restore never rewrites one.

PDFs contain a cover/index, both dates, notes and earlier note versions, page
numbers, complete PDF attachments and photo pages. Other file formats are listed
and exported in the originals ZIP, whose file bytes are unchanged. Exported PDFs
and originals are readable by their recipients. Sharing requires your action.

V0 keeps a snapshot in memory and rewrites its encrypted blob transactionally.
Each imported file is limited to 25 MB; large total vaults need device memory
profiling before release. This is a source implementation, not a device-certified
or store-ready release.

## EAS build (no store submission)

The development, preview and production profiles in `eas.json` follow the same
profile structure as the reference app, without its server or validator kit.
An authorized operator with an **existing** Expo account and signing credentials
can link the project and run:

```sh
npx eas-cli build --profile development --platform android
npx eas-cli build --profile preview --platform ios
# Once release gates below are resolved:
npx eas-cli build --profile production --platform all
```

Production auto-increments build numbers. These commands build binaries; there is
no submission workflow. This job has not created any accounts, uploaded binaries,
registered bundle IDs, configured store products, or invoked EAS. Do not choose
a paid build option. Local native builds avoid hosted build usage.

## Purchases

`src/billing/provider.ts` is the only purchases interface. Without a key, the UI
previews the normal price, disables the buy button, and restore cannot grant Plus.
Keys come from `EXPO_PUBLIC_KMP_REVENUECAT_IOS_KEY` / `..._ANDROID_KEY` (EAS
secrets, never git): `test_` (RevenueCat Test Store) in any build, `appl_` on iOS,
`goog_` on Android. Diagnostics and device identifier collection are off.

**One product: `kmp_plus_lifetime`, $39.99 once** (her ruling 29 Nov 2026: free for
25 items plus a lifetime option, no yearly plan and no launch price). The app reads
the `default` offering and shows only the lifetime package; a yearly, monthly or
launch package left in RevenueCat is never shown or sold. The USD price must be
$39.99. Every Buy outcome is said under the button (`buyResult`: Plus on, cancelled
and not charged, pending approval, already owned, failed with its store code), and
Restore names the Apple ID or Google account it checked. Home, Settings and the Plus
page show the plan in a banner: light yellow "Free plan: n of 25 items used", amber
with a countdown from 20 items, green "Plus is on" (`planBanner`).

## Checks and review

`npm run check` batches typecheck, behavior unit tests and the single safety runner.
CI runs it on PRs and main with a five-minute job limit. The restore round-trip test
runs in that suite: encrypted backup → wiped instance → phrase-only restore →
byte-for-byte comparison → restore again. Tests also inject disk failure,
interruption, corrupt/missing bytes and wrong phrases, and upgrade the v0 format.

`node scripts/prove-regressions.mjs` temporarily removes behavioral guards, demands
a failing test, and restores each source file in `finally`. See the recorded local
[verification evidence](docs/verification.md). It is a local proof tool, not another
CI validator. Safety checks live in `scripts/validate.mjs`, registered in
`validators.registry.json`; the central review matrix receives the same entries.
Private identity fingerprints and email/credential checks help prevent accidental
public disclosures. Human review must still reject real people/customer fixtures.

## Website (keepmyproof.com)

`site/` builds the static site with plain Node and no network: `node site/build.mjs`
writes `site/dist/`. Hosting is the Cloudflare Pages git project `keepmyproof`
(root `site`, build `node build.mjs`, output `dist`): every push to main deploys,
www redirects to the apex. Never a bare `wrangler deploy`.

What it publishes, and from where:
- Home, Terms, Privacy, Support (EN `/`, ES `/es/`): `topics.json`, `store/*.md`.
- Seven folder hubs (one per launch folder in `topics.json`) with printable checklist PDFs in English, Spanish, Chinese
  (`/zh/`) and Korean (`/ko/`): `site/data/hubs.json`, `site/copy-cjk.mjs`,
  `site/pdf.mjs` (no email gate). Free checklists page: `/checklists`.
- State pages, one per state and subtopic: `site/data/facts/<folder>/*.json`
  (research files) + `site/data/verified/<folder>.json`. A fact is published only if
  `scripts/verify-facts.mjs` found its quote on the official source (one plain
  curl, never posing as a browser; a page that refuses it is listed in the weekly run's
  summary to open by hand and keeps its last date; tags stripped, whitespace normalised; 10 sources at
  once, at most 2 per host, 30 s a request, 25 minutes in all). A state page
  publishes only with ≥3 verified facts, ≥2 of them state-specific (a claim no other
  state's page repeats; a state office's name and contact details count once),
  and no banned claim word (`site/lib/gate.mjs`). Spanish twins always; Chinese
  for divorce and Korean for executor once `scripts/translate-facts.mjs` (the model
  plan's $0 lanes only) has translated the facts. A translation that changes a
  number or leaves English words untranslated never publishes.
- Free tools (`/tools`, `/es/herramientas`; all in the browser, nothing uploaded):
  photo location removal and redaction, photos into one dated PDF, deadline
  calculators built only from verified facts (`site/tools.mjs`,
  `site/data/tool-facts.json`), printable logs.
- KeepMyProof facts page (`/facts`), "alternative to" pages from counted review
  complaints (`scripts/measure-complaints.mjs` -> `site/data/alternatives.json`;
  competitor names on the website only), `llms.txt`, sitemaps split by folder
  (`/sitemap.xml` is the index), robots.
- Single-state pages in search: the groups listed in
  `site/lib/indexed-states.mjs`, plus every page with a click or 20 views in
  `data/search-console/pages_90d.json` (list written by
  `scripts/kept-state-pages.mjs`); the rest stay live and linked with
  `noindex,follow`. That file has the one-line undo.
- Search-loop question pages (`site/questions/`, written by the shared engine,
  `search-loop.config.json`): published only if they pass the legal and VA gate
  in `site/build.mjs` (`questionGate`).

The one store switch is `SITE.stores` in `site/config.mjs`: until a URL is set,
every page says "Coming soon to Google Play" and shows no store link, offer or
rating; set it and every page shows the store button and the app schema gains
offers.

Jobs: `facts-refresh.yml` (weekly re-check of every source), `monthly-watch.yml`
(Vaultaire sitemap diff -> search-loop seeds; competitor review counts),
`ping-search.yml` (after a deploy is live: IndexNow, Bing, Search Console sitemap
submission through `scripts/ping-search.mjs`), `search-loop.yml` (daily pages).
`npm run validate` (`verified-facts`) and `tests/facts-gate.test.ts` guard the
gate; `tests/site.test.ts` checks canonicals, hreflang twins, sitemaps, store
switch and prices.

## Named stops

Store builds are refused in code until these clear: `npm run release-gate` (also
run by EAS through `eas-build-pre-install` on every build a store can review:
`testflight` and `production`, and any store profile eas.json adds; `gateFor` in
`scripts/release-gate.mjs`) prints each `NAMED STOP [CODE]` and exits 2.

- **REVENUECAT_KEY_MISSING**: no `appl_` / `goog_` RevenueCat keys. Needs the
  RevenueCat project and the App Store / Play accounts (the owner's $99 + $25).
- **DEVICE_RELEASE_GATE_PENDING**: `release/device-gate.json` must record every
  Simulator check in `scripts/release-gate.mjs` (`SIMULATOR_CHECKS`) as passed for the
  current version, and the device it ran on. The Simulator run
  (`.github/workflows/device-gate.yml`, `docs/device-gate.md`; runs when the app changes (once on a finished pull request, started by `land`, which will not merge without a green result on that exact commit (by hand: `gh workflow run device-gate.yml --ref <branch>`), and on a merge to main, when the change touches the workflow's `paths`: the build paths, the gate's own folder and the workflow file; a push to a pull request starts no test and only cancels the older commit's unfinished one), by hand before each store build, or a push to a `device-gate/mutate*` branch; never on a timer (her ruling 10 Dec 2026: no daily rerun of unchanged code)) writes `result.json`;
  `node scripts/device-gate/record.mjs <result.json> <run url>`
  turns a run whose Simulator checks and store-build smoke check all passed into the record. That is enough for an
  EAS store build (the TestFlight upload); the store purchase check stays pending.
- **TESTFLIGHT_PURCHASE_UNRECORDED** (submit only): `store-sandbox-purchase-and-restore`
  is met by the owner's TestFlight sandbox Buy + Restore on a real iPhone, recorded with
  `node scripts/device-gate/record.mjs --purchase --build <n> --date <YYYY-MM-DD> --by "<who tapped>" --restored`.
  Before Submit for Review, run `npm run submit-gate -- <build being submitted>`: it
  exits 2 until that record names that same build.
- **PRICE_RECHECK_PENDING / PRICED_BELOW_INCUMBENT**: `release/price-check.json`
  must hold the incumbent's App Store lifetime price, checked in the last 7 days;
  ours stays $39.99 even when theirs is higher (her ruling, 22 Dec 2026), and may
  never drop under $39.99 while theirs is higher.
- **LEGAL_URLS_UNREACHABLE**: keepmyproof.com/terms and /privacy must answer 200
  (probed live on every run). The website publishes them from `store/`.
- **SUPPORT_ADDRESS_NOT_ON_DOMAIN**: `site/config.mjs` `supportEmail` must be an
  `@keepmyproof.com` address and the domain must have MX records (live lookup).
  support@keepmyproof.com forwards through Cloudflare Email Routing (set up 2 Nov 2026).

Without a key the app runs on the mock, which throws `REVENUECAT_KEY_MISSING` on
any purchase. Nothing here creates accounts or submits to App Store review.

TestFlight: EAS project `seq23/keepmyproof`, `eas build -p ios --profile testflight`
(the iOS store build workflow) uploads to App Store Connect app 6834891698. iOS has
no tester-only binary: that upload is the build App Review gets, so it runs the full
list above. The only tester build is the Android `internal` profile (a draft on
Play's internal testing track): its gate (`betaStops`) needs only the `goog_` key and
no preview switch.
