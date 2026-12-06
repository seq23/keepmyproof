/**
 * Linear-time HTML plain-text extractor (no regex HTML-tag stripping).
 * Skips comments and the full contents of `skipElements` (case-insensitively),
 * drops `inlineTags` without inserting a separator, and replaces other tags with `tagJoiner`.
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
  const input = String(html ?? '');
  const skipSet = new Set(skipElements.map((t) => t.toLowerCase()));
  const inlineSet = new Set(inlineTags.map((t) => t.toLowerCase()));
  const out = [];
  let i = 0;
  const n = input.length;
  while (i < n) {
    if (input.startsWith('<!--', i)) {
      const end = input.indexOf('-->', i + 4);
      if (commentJoiner) out.push(commentJoiner);
      if (end < 0) break;
      i = end + 3;
      continue;
    }
    if (input[i] === '<') {
      const gt = input.indexOf('>', i + 1);
      if (gt < 0) break;
      const raw = input.slice(i + 1, gt).trim();
      const isClose = raw.startsWith('/');
      const nameBody = isClose ? raw.slice(1).trim() : raw;
      let j = 0;
      while (j < nameBody.length && /[A-Za-z0-9:-]/.test(nameBody[j])) j += 1;
      const tagName = nameBody.slice(0, j).toLowerCase();
      if (!isClose && tagName && skipSet.has(tagName)) {
        const lower = input.toLowerCase();
        let pos = gt + 1;
        let closed = false;
        while (pos < n) {
          const closeIdx = lower.indexOf(`</${tagName}`, pos);
          if (closeIdx < 0) break;
          const afterName = closeIdx + 2 + tagName.length;
          const ch = lower[afterName];
          if (ch === '>' || ch === ' ' || ch === '\t' || ch === '\n' || ch === '\r' || ch === '/') {
            const closeGt = input.indexOf('>', afterName);
            if (closeGt >= 0) {
              i = closeGt + 1;
              closed = true;
              break;
            }
          }
          pos = closeIdx + 2;
        }
        if (skipJoiner) out.push(skipJoiner);
        if (!closed) break;
        continue;
      }
      if (tagName && inlineSet.has(tagName)) {
        // Inline tag: omit without adding a separator.
      } else if (tagJoiner) {
        out.push(tagJoiner);
      }
      i = gt + 1;
      continue;
    }
    const nextLt = input.indexOf('<', i);
    if (nextLt < 0) {
      out.push(input.slice(i));
      break;
    }
    out.push(input.slice(i, nextLt));
    i = nextLt;
  }
  return out.join('');
}
