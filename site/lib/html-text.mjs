import { Parser } from 'htmlparser2';

/**
 * HTML plain-text extractor on htmlparser2 (a maintained tokenizer; engfix #136 replaced the hand-written one).
 * Skips comments and the full contents of `skipElements` (case-insensitively),
 * drops `inlineTags` without inserting a separator, and replaces other tags with `tagJoiner`.
 * Entities are left as written; callers decode.
 *
 * @param {string} html
 * @param {{ skipElements?: string[], inlineTags?: string[], tagJoiner?: string, skipJoiner?: string, commentJoiner?: string }} [options]
 * @returns {string}
 */
export function extractHtmlText(
  html,
  {
    skipElements = ['script', 'style'],
    inlineTags = [],
    tagJoiner = ' ',
    skipJoiner = ' ',
    commentJoiner = ' ',
  } = {},
) {
  const skipSet = new Set(skipElements.map((t) => t.toLowerCase()));
  const inlineSet = new Set(inlineTags.map((t) => t.toLowerCase()));
  const out = [];
  let skipping = 0;
  const parser = new Parser({
    onopentag(name) {
      if (skipping) { if (skipSet.has(name)) skipping += 1; return; }
      if (skipSet.has(name)) { skipping = 1; return; }
      if (!inlineSet.has(name) && tagJoiner) out.push(tagJoiner);
    },
    onclosetag(name, implied) {
      if (skipping) {
        if (skipSet.has(name)) { skipping -= 1; if (!skipping && skipJoiner) out.push(skipJoiner); }
        return;
      }
      if (implied && /^(br|img|hr|input|meta|link|source|wbr)$/.test(name)) return; // a void tag already joined on open
      if (!inlineSet.has(name) && tagJoiner) out.push(tagJoiner);
    },
    ontext(text) { if (!skipping) out.push(text); },
    oncomment() { if (!skipping && commentJoiner) out.push(commentJoiner); },
  }, { decodeEntities: false, lowerCaseTags: true });
  parser.write(String(html ?? ''));
  parser.end();
  return out.join('');
}
