# App Review notes (App Store Connect › App Review Information › Notes)

Paste the block below as it stands. It describes the build submitted, which is the build everyone gets.
`tests/store-build.test.ts` checks it exists and stays in the shipped build's terms; `tests/store-truth.test.ts`
counts Home's folders from `src/core/model.ts` (`appFolders`) and checks the products and prices it names.
Nothing here is sent by an agent.

Before pasting (App Store Connect, done by the owner or coordinator, never an agent):
- Version: the build is 1.0.2 (`app.config.ts`). It can only be created in App Store Connect once 1.0.1 has been
  released (Apple allows one version in progress at a time). Its build can be uploaded to TestFlight before that;
  uploading does not touch the submission waiting for review.
- In-app purchases: if 1.0.1 was approved and released, `kmp_plus_lifetime` is already approved, so attach nothing.
  If 1.0.1 was rejected, attach `kmp_plus_lifetime` only to 1.0.2. Leave `kmp_plus_annual` and
  `kmp_plus_lifetime_launch` off either way: the app never shows or sells them (her ruling 29 Nov 2026,
  free + $39.99 lifetime only), and App Review would read an unfindable purchase.
- RevenueCat: keep `default` the current offering while a version is in review, so the Plus screen shows the one price below.
- What's New: the four lines in `store/app-store-release-notes.json`.
- The listing for 1.0.2: the descriptions and pictures in this folder (`store/<lang>.md`, `store/app-store/<lang>/`).

---

Version 1.0.2.

KeepMyProof keeps copies of a person's own papers (photos, files, notes) on the device, encrypted, in folders with suggested checklists. There is no account, no sign-in and no server for papers.

Getting in: on first launch choose a language, then any 6-digit passcode (for example 135790), write down the 12 recovery words, and type them back. Home shows eight folders: seven with suggested checklists, and Private.

Free features: open a folder, + Add something (Take a photo, Choose photos, Choose a file, or a note), with the date it happened; Make a PDF of this folder (or, on an item, Make a PDF of this item), and Also save the original files; Backup › Back up now, then Check the saved backup; Restore a backup; Settings (Also open with Face ID, Change passcode, Make new recovery words, Erase everything on this device). Free covers 25 items.

Plus (one in-app purchase, tested with a Sandbox Apple Account): Home shows the plan in a card at the top ("Free plan: 0 of 25 items used."); its Get unlimited items · $39.99 once › button (also in Settings) opens the Plus screen: Buy lifetime for $39.99, then Restore purchases. Plus is one payment for life, with no subscription. Once Plus is on, the plan card turns green ("Plus is on"), and the Plus screen says so and shows no buy button. Plus adds unlimited items; your own folders (Home › Make your own folder, the last card under Your folders, or Settings › + Create your own folder); tags on any item (the Tags box on the add screen; a folder with tagged items shows a tag filter above its items); your own lines on any checklist (in a folder: + Add a line, under the checklist); and a PDF of a date range with a cover page (in a folder: Make a PDF of this folder › Choose dates and a cover page).

Folders on Home: Settings › Folders on Home has one switch per folder. Switching one off only takes it off Home; everything in it stays in the app, and switching it back on shows it again. Nothing is hidden anywhere else.

Screenshots and screen recording work on every screen. When the app leaves the foreground it locks, and the App Switcher shows a blurred snapshot instead of the papers; nothing else changes.

This is the same build that goes to customers. There is no review mode, no test account, no review code and no hidden feature: everything above is in the app as submitted. We do not hide or unlock any feature remotely: Plus comes only from an App Store purchase, checked through RevenueCat. Plus is the one in-app purchase above, the lifetime purchase (kmp_plus_lifetime); its price comes from the App Store through RevenueCat. The app's only network connections are RevenueCat and the App Store, for Plus.
