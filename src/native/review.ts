import Constants from 'expo-constants';
import * as StoreReview from 'expo-store-review';
import { askForRating, type RatingTrigger } from '../core/ratingPrompt';
import { ratingStore } from './storage';

/** The one store rating ask after a real win (src/core/ratingPrompt.ts holds the rules). */
// Two wins close together share one ask, so the cap cannot race.
let inFlight: ReturnType<typeof askForRating> | undefined;

export function askForRatingAfterWin(trigger: RatingTrigger) {
  return (inFlight ??= (async () => {
    try {
      const version = Constants.expoConfig?.version ?? '0.0.0';
      return await askForRating({ store: ratingStore, sheet: StoreReview, version }, trigger);
    } catch {
      return 'failed' as const;
    } finally {
      inFlight = undefined;
    }
  })());
}
