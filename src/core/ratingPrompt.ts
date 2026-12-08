// The one native store rating ask. Uses only the platform's own sheet (expo-store-review:
// SKStoreReviewController on iOS, Play In-App Review on Android), which decides itself whether to
// show and caps how often. On top of that:
// - follows a real win only: saving at least 3 items in the vault, or exporting a PDF;
// - never on app open, and never on the web preview (isAvailableAsync() is false there);
// - never more than once per 90 days AND never more than once per app version;
// - zero network calls, zero analytics, zero tracking — state stays in local device storage only;
// - no satisfaction question before the sheet (review gating is banned by Google Play policy and the FTC).

export const MIN_ITEMS_FOR_REVIEW = 3;
export const REVIEW_COOLDOWN_MS = 90 * 86_400_000;

export interface ReviewSheet {
  isAvailableAsync(): Promise<boolean>;
  requestReview(): Promise<void>;
}

export interface RatingStore {
  read(): Promise<string | null>;
  write(value: string): Promise<void>;
}

export type RatingTrigger =
  | { kind: 'save'; itemCount: number }
  | { kind: 'pdf' };

export type RatingResult =
  | 'asked'
  | 'not-ready'
  | 'already-asked'
  | 'unavailable'
  | 'failed';

export interface RatingRecord {
  askedAt: string;
  version: string;
}

export function parseRatingRecord(raw: string | null): RatingRecord | null {
  if (!raw) return null;
  try {
    const parsed = JSON.parse(raw) as Partial<RatingRecord>;
    if (typeof parsed.askedAt !== 'string' || !Number.isFinite(Date.parse(parsed.askedAt))) return null;
    if (typeof parsed.version !== 'string' || !parsed.version) return null;
    return { askedAt: parsed.askedAt, version: parsed.version };
  } catch {
    return null;
  }
}

/** Call only after a real win succeeds. Never throws: a rating ask must not spoil a save or export. */
export async function askForRating(
  deps: { store: RatingStore; sheet: ReviewSheet; version: string },
  trigger: RatingTrigger,
  now = new Date(),
): Promise<RatingResult> {
  try {
    if (trigger.kind === 'save' && trigger.itemCount < MIN_ITEMS_FOR_REVIEW) return 'not-ready';
    const prev = parseRatingRecord(await deps.store.read());
    if (prev) {
      if (prev.version === deps.version) return 'already-asked';
      if (now.getTime() - Date.parse(prev.askedAt) < REVIEW_COOLDOWN_MS) return 'already-asked';
    }
    if (!(await deps.sheet.isAvailableAsync())) return 'unavailable';
    // Marked before the sheet opens, so a crash or throw mid-sheet can never lead to a second ask.
    await deps.store.write(JSON.stringify({ askedAt: now.toISOString(), version: deps.version }));
    await deps.sheet.requestReview();
    return 'asked';
  } catch {
    return 'failed';
  }
}
