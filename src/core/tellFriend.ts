// "Tell a friend" in Settings: opens the phone's own share sheet with one line and the plain site address.
// The app sends nothing itself, the link carries no tag, and nothing about the vault is in the words.
import { copy } from '../strings';
import type { Lang } from './model';
export const FRIEND_LINK = 'https://keepmyproof.com';
export const friendMessage = (lang: Lang) => `${copy(lang)('friendMessage')} ${FRIEND_LINK}`;
