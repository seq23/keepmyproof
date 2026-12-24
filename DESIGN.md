# KeepMyProof design

KeepMyProof should feel like a calm archive box for the photos and papers you already have. Use this guide for the app and keepmyproof.com. The `design-keepmyproof` skill records the approved brand. The sources below show how each surface implements it today.

## Tokens

### Colour

The app follows the device appearance via `usePalette()`. The site follows `prefers-color-scheme`. [App palette](src/ui.tsx#L6-L24) · [Site variables](site/build.mjs#L74-L81)

| Role | Light | Dark | App / site token |
|---|---|---|---|
| Archive background | `#F3F4F1` | `#121615` | `bg` / `--bg` |
| Graphite text | `#1E2326` | `#EEF0EC` | `fg` / `--fg` |
| Muted text | `#5B6266` | `#A9B0AC` | `muted` / `--mut` |
| Card surface | `#FFFFFF` | `#1B201F` | `card` / `--card` |
| Hairline | `#D9DDD8` | `#2E3533` | `line` / `--line` |
| Lockbox green | `#0B6E4F` | `#4FC197` | `ok` / `--ok` |
| Text on filled green | `#FFFFFF` | `#0B1F17` | `onOk` / `--onok` |
| Soft green | `#E3F1EA` | `#16291F` | `okbg`, `tile` / `--okbg` |
| Brass accent | `#D9A441` | `#E2B65E` on the site | Seal and stamp edge in the skill / `--brass` |
| Brass ink / soft brass | `#7A5512` / `#F6EBD3` | `#F0CF8A` / `#33290F` | `gold`, `goldbg` / `--brassink`, `--brassbg` |
| Deadline red | `#B42318` | `#FF8A80` | `red` / `--red` |
| Soft red | `#FBE9E7` | `#3A1C19` | App `redbg` |

### Type

| Role | App | Site |
|---|---|---|
| Heading | Noto Serif 700 for EN/ES. Screen title 21/28, section 18/24. | Noto Serif 700 for EN/ES H1 and H2. H1 is 30 px (36 px from 900 px), H2 is 21 px. H3 uses Noto Sans 600 at 18 px. |
| Body and controls | Noto Sans 400 at 15/22. Muted text 13/22. Standard buttons use Noto Sans 600 at 16/20. | Noto Sans 400 at 16 px with 1.6 line height. Buttons use Noto Sans 600 at 16/20. |
| Dates | The approved stamp specifies Noto Sans Mono. Item detail currently uses the shared `P` body style for dates. | `time` uses self-hosted Noto Sans Mono 500 via `--mono`. |

For Chinese and Korean, the app uses system CJK fonts and the site uses its sans fallback stack for headings. Preserve Korean word wrapping. [App fonts](app/_layout.tsx#L6-L12) · [App text styles](src/ui.tsx#L13-L43) · [Item dates](app/index.tsx#L461-L463) · [Site typography](site/build.mjs#L74-L95)

On Android, a phone with its text turned up gets no fixed line height (`useLine` in `src/ui.tsx`), because Android 14 grows a line height less than small text and then cuts the letters. Write every app `lineHeight` as `line(n)`, at least 1.2 times its size.

### Spacing and radius

| | App (pt) | Site (px) |
|---|---|---|
| Spacing | 16 screen inset, 12 scroll gap, 12 card padding with an 8 gap, 4 between field label and input. | 16 page inset, 16 card padding, 12 grid gap. |
| Radius | 12 for cards, tiles and buttons, 16 for large folder rows, 6 for fields. | 12 for cards, buttons and FAQ panels, 6 for fields, 999 for chips. |
| Targets | Buttons and fields at least 48. | Buttons and FAQ summaries at least 48. Header links and fields at least 44. |

[App primitives](src/ui.tsx#L37-L49) · [App fields and layout](src/ui.tsx#L105-L138) · [Site layout and controls](site/build.mjs#L85-L116)

## Components in use

- **Mark.** Use the brass seal ring and keyhole on a green tile. The site pairs it with the KeepMyProof wordmark, with “Proof” in green, and serves a dark variant. The app uses the tile as its icon. [Site mark](site/build.mjs#L119-L121) · [App icon](app.config.ts#L3-L10)
- **Actions.** Use one filled lockbox-green action per screen or page. Use outlined secondary buttons, with a soft green selection state where the app needs one. The site uses `.btn.primary` for the lead action and `.btn` for secondary actions, including store links. [App Button](src/ui.tsx#L32-L44) · [Site buttons](site/build.mjs#L96-L98) · [Store links](site/build.mjs#L127-L134)
- **Folders and checklists.** Use the app’s `BigButton` folder rows with checklist and item counts when present. The site groups checklists in `.box` cards and uses `details` / `summary` for FAQs. [App home](app/index.tsx#L395-L407) · [Site checklists](site/build.mjs#L703) · [Site FAQ](site/build.mjs#L155)
- **Status cards.** Use the app’s `Card` tones for backup nudges, near-limit warnings, Plus and failures. Keep labels explicit so colour supports the message. [App Card](src/ui.tsx#L46-L49) · [Plan and backup cards](app/index.tsx#L385-L390)
- **Dates.** Keep the user-entered event date separate from the device’s save date. For a designed stamp, the skill uses brass and “Saved on this phone · Fri 6 Nov 2026”. The app currently shows the dates as separate text rows. [App item detail](app/index.tsx#L461-L463) · [Site date explanation](site/copy.mjs#L54)

## Voice

Write calmly and plainly about a private vault for photos and papers on your phone, with dates and checklists that help you find what you kept. [Live homepage](https://keepmyproof.com/)

## Do / don’t

| Do | Don’t |
|---|---|
| Use Archive and Graphite for the reading surface, Lockbox Green for actions, and brass for the seal, stamp edge and gentle nudges. Reserve deadline red for failures or destructive actions. | Bring in scanner blue or invent new palette values. |
| Say “Free for your first 25 items” where the app introduces the free plan. Use the site’s configured text links for available stores. | Add launch-week pricing or graphical store badges to the site. |
| Say what happened on the phone and use invented records in examples. Preserve approved H1s, H2s, definitions, FAQs and link wording. | Label a save stamp “KEPT”, “Proof” or “Verified”. Use real names on samples, “Black-owned”, “bank-level”, “military-grade”, “100% secure”, legal advice or promised outcomes. |

Source for the editorial rules is the `design-keepmyproof` skill. [App free-plan wording](src/strings.ts#L247) · [Site store configuration](site/config.mjs)

## Where to look

- **Approved brand.** `design-keepmyproof` skill, approved 6 Nov 2026. [Design system](https://claude.ai/artifact/MEf4smnGyZ6yHs3yYHdZKX)
- **App screens and copy.** [Shared UI](src/ui.tsx) · [Screens](app/index.tsx) · [EN/ES/ZH/KO strings](src/strings.ts) · [Topic definitions](topics.json)
- **Site styles and copy.** [Shared CSS and page templates](site/build.mjs) · [Homepage copy](site/copy.mjs) · [Landing page definitions](site/landings.mjs) · [Logo assets](assets/site/) · [Live site](https://keepmyproof.com/)
