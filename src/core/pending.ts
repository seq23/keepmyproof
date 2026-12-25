// What is on the Add screen and not saved yet: photos picked, and what was typed beside them. A lock, a restart or the phone closing the app must not lose them, and
// nothing may be dropped without saying so. Each photo is sealed with this phone's own vault key before it
// touches the disk, and nothing here is read back to the screen before an unlock.
import { decode, open, seal, utf8, type Random } from './crypto';
import type { Picked, Unread } from './camera';
import type { Draft } from './vault';

/** Where the sealed rows live: a table in the vault's own database (memory in the web preview). */
export interface HeldRows {
  /** Replaces the whole batch and takes the picking mark off, in one transaction. row(i) is asked for one at
   *  a time, so only one sealed photo is built at once. */
  replace(count: number, row: (i: number) => string): Promise<void>;
  read(): Promise<string[]>;
  /** The batch, the mark and the form. */
  clear(): Promise<void>;
  /** What was typed, one sealed row beside the batch; null takes it off. replace leaves it where it is, and every
   *  write of the vault takes it off in the same step, so a saved item never comes back as an unsaved one. */
  form(row: string | null): Promise<void>;
  readForm(): Promise<string | null>;
  /** On while the phone's photo or file screen is open: says "something was being chosen", never what. */
  mark(on: boolean): Promise<void>;
  marked(): Promise<boolean>;
  /** True the first time it is asked about a batch, false after; replace and clear start it over. */
  tellOnce(): Promise<boolean>;
}
/** item: set when the one file held is the replacement chosen while changing that item. */
export interface Held { folder: string; photos: Picked[]; unread: Unread[]; item?: string }
/** What the person typed or chose on the Add screen, as it stands in its boxes. item: the one being changed, or null. */
export interface HeldForm { item: string | null; folder: string; checklist: string | null; kind: Draft['kind']; title: string; note: string;
  date: string; time: string; unknown: boolean; tags: string }
/** held, form: what comes back. lost: something was being chosen, or was kept, and cannot be brought back. */
export interface Found { held: Held | null; lost: boolean; form?: HeldForm }

const PURPOSE = 'held-v1';

export class HeldBatch {
  private queue: Promise<unknown> = Promise.resolve();
  constructor(private rows: () => Promise<HeldRows>, private key: () => Promise<Uint8Array>, private random: Random) {}
  // One at a time, in the order asked: a drop after a save can never be overtaken by the hold before it.
  // Erase everything waits its turn here too, so a hold still queued can never write after the erase.
  inTurn<T>(job: () => Promise<T>): Promise<T> {
    const result = this.queue.then(job); this.queue = result.catch(() => {}); return result;
  }
  choosing(on: boolean): Promise<void> { return this.inTurn(async () => (await this.rows()).mark(on)); }
  hold({ folder, photos, unread, item }: Held): Promise<void> {
    return this.inTurn(async () => {
      const rows = await this.rows(), key = await this.key();
      await rows.replace(photos.length + 1, i => seal(utf8(JSON.stringify(i ? photos[i - 1] : { folder, unread, item })), key, PURPOSE, this.random));
    });
  }
  holdForm(form: HeldForm | null): Promise<void> {
    return this.inTurn(async () => {
      const rows = await this.rows();
      await rows.form(form && seal(utf8(JSON.stringify(form)), await this.key(), PURPOSE, this.random));
    });
  }
  drop(): Promise<void> { return this.inTurn(async () => (await this.rows()).clear()); }
  /** A failed read of the store or the key throws (unknown, never "nothing there"). Rows that cannot be opened
   *  are reported once and left where they are. */
  find(): Promise<Found> {
    return this.inTurn(async () => {
      const rows = await this.rows(), marked = await rows.marked(), sealed = await rows.read(), typed = await rows.readForm();
      let held: Held | null = null, form: HeldForm | undefined, lost = marked;
      if (sealed.length || typed) {
        const key = await this.key();
        try {
          if (typed) form = JSON.parse(decode(open(typed, key, PURPOSE)));
        } catch { if (await rows.tellOnce()) lost = true; }
        if (sealed.length) try {
          const [head, ...photos] = sealed.map(s => JSON.parse(decode(open(s, key, PURPOSE))));
          held = { folder: head.folder, unread: head.unread, photos, item: head.item };
        } catch { if (await rows.tellOnce()) lost = true; }
      }
      if (marked) await rows.mark(false);
      return { held, lost, form };
    });
  }
}
