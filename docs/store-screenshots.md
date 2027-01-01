# Store screenshots

Her rule (29 Nov 2026): "make as many screenshots as the app store allows for all apps fill it up to max and put our
best foot forward -----always use the POV of an expert marketer". So: **10 per App Store device size (iPhone 6.9" and
iPad 13") and 8 for Google Play phones, in every listed language (EN, ES, ZH, KO)**.

## Where they are

| Store | Files | Size | Count |
|---|---|---|---|
| App Store, iPhone 6.9" | `store/app-store/<lang>/iphone-01.png` … `-10` | 1320 x 2868 | 10 per language |
| App Store, iPad 13" | `store/app-store/<lang>/ipad-01.png` … `-10` | 2048 x 2732 | 10 per language |
| Google Play, phone | `store/play/<lang>/phone-01.png` … `-08` | 1080 x 1920 | 8 per language |
| Google Play, feature graphic | `store/play/feature-graphic.png` | 1024 x 500 | 1 (unchanged) |

The old 3-shot set was replaced in both stores on 29 Nov 2026 and deleted from the repo.

## Storyboard (EN; translations in `scripts/store/shot-copy.mjs`)

Shots 1–3 sell on their own: a full vault, the photo vault, the folders. No empty state, no warning banner.

| # | Headline | Line under it | Screen |
|---|---|---|---|
| 1 | Your private vault for photos and papers. | Locked, encrypted and kept on your phone. | Home, full vault |
| 2 | Your phone becomes the vault. | Save a photo, then choose to delete the original. (Play: Kept on your phone, locked behind your own passcode. Android keeps the original.) | Private folder with photos |
| 3 | Every paper in its place. | Folders and checklists for custody, renting, VA claims, IEPs and more. | Co-parenting folder, checklist ticked |
| 4 | The day it happened, next to the day you saved it. | Your dates and notes, with every change kept. | A photo's detail page |
| 5 | Snap it straight into the vault. | Take a photo, pick a file or write a note. | Add (App Store only) |
| 6 | Find any paper in seconds. | Search every folder at once. | Home search: "receipt" |
| 7 | One dated PDF, ready to share. | Choose what goes in. Send it to whoever needs it. | Folder PDF |
| 8 | Your passcode locks it. Face ID is optional. | A 6-digit passcode only you know. | Lock screen (App Store only) |
| 9 | Back up with 12 words. | The same recovery-phrase standard crypto wallets use. Encrypted, to your own drive. (BIP39, src/core/crypto.ts) | Backup |
| 10 | No account. No sign-up. | Your own passcode locks it · Backup goes to your own drive · Works offline · No ads, no analytics · One dated PDF when you need it · English · Español · 中文 · 한국어 | Settings |

Claims checked against `store/en.md` and the risk brain: no competitor named, no "best", "most secure", "bank-level" or
"military-grade", no legal outcome.

## No price and no "free" in a picture (Apple 2.3.7, refused 1 January 2027)

Apple refused 1.0.1: "The screenshots mention the price of the app or its service. Mentions of free or discounted
services also count as price references." That covers our captions **and the app's own words inside the screen**, in
every language. The price stays in the description and in the app.

- Words: `scripts/store/price-words.mjs` (four languages). `tests/play-listing.test.ts` runs them over the captions.
- Pictures: `scripts/store/check-pictures.mjs` reads every file in `store/app-store/` and `store/play/` with OCR; the
  `pictures` job in `check.yml` runs it on every pull request. A picture it cannot read, a missing picture or a new
  language folder is red, not a pass.
- The screenshot vault owns Plus, and a Plus phone reads the PDF and backup screens without the free-plan sentences
  (`pdfIntroPlus`, `restoreSafetyPlus`), so the pictures show real screens.

### What the category does (free sources, 29 Nov 2026)

The leading photo-vault listings sell on a lock screen, an album grid and "military-grade encryption", and charge by
subscription (one leading vault's App Store page lists $9.99 a month and $23.99 a year, with a private cloud and an
account to sync). Our open lane, said without naming anyone: **one price once, no account, nothing leaves the phone,
and folders and dates for life's paperwork that no photo vault has**. Shot 10 says the parts a picture may say (no
account, your own drive, works offline); the price itself is said in the description.

## How they are made

1. `node scripts/store/demo-art.mjs` (Mac, light): the invented papers in `scripts/store/demo/` (sources and licences in
   `scripts/store/demo/SOURCES.md`; every name and number is made up).
2. **GitHub, never the Mac:** `.github/workflows/store-shots.yml` (by hand, or a push to a `store-shots/*` branch) builds
   the gate build of the commit, fills it with the invented vault (`scripts/store/demo-vault.ts`, Plus shown as owned
   through the gate seam: `src/gate.ts` `plus`) and walks the screens in each language (`scripts/store/shots.ts`) on an
   iPhone Pro Max and an iPad Pro 13" Simulator. Artifacts: `store-shots-iphone`, `store-shots-ipad`.
3. The same run's `compose` job runs `scripts/store/compose-shots.mjs`: headline + screen in the KeepMyProof look.
   Artifact `store-shots-composed` holds the finished `store/app-store/` and `store/play/` picture folders; commit them.

The store build never carries any of this: the gate seam is folded out of every store bundle (`scripts/bundle-scan.ts`,
`tests/store-build.test.ts`), and the release gate refuses a store build with `EXPO_PUBLIC_KMP_GATE` set.

## Uploading (her yes, 29 Nov 2026)

Both read-only with `status`, write with `upload`; keys from the Boss OS vault (`cd ~/GitHub/boss-os && npm run -s vault:run -- node <repo>/scripts/store/<script> <mode>`).
Neither submits for review, makes a release or changes a price.

- **App Store:** `scripts/store/asc-shots.mjs` replaces the `APP_IPHONE_67` (6.9") and `APP_IPAD_PRO_3GEN_129` (13") sets on
  the editable version (default 1.0.1) for every language, waits until Apple has processed each one (COMPLETE) and checks
  MD5 and order. A language missing on Apple is added only from the App Store fields in `store/<lang>.md` (zh and ko have
  them; es has none, so Spanish is not on the App Store yet).
- **Google Play:** `scripts/store/play-shots.mjs` replaces the phone screenshots of every Play listing language in one edit
  and reads them back by SHA-256. `play-release.mjs send` compares the same per-language sets.
