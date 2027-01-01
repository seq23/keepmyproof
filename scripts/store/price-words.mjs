// Apple 2.3.7 (1 January 2027): no store screenshot states a price or says anything is free, in any language we list.
// A hard stop on the words of our own pictures, not a reading of what a person meant. Used on the written captions
// (tests/play-listing.test.ts) and on what OCR reads in the finished pictures (scripts/store/check-pictures.mjs).
const CJK = '[\\u3400-\\u9fff\\uac00-\\ud7af]';
// OCR puts spaces between Chinese characters and Korean syllables; the CJK words below are written without spaces.
const joinCjk = s => s.replace(new RegExp(`(?<=${CJK})\\s+(?=${CJK})`, 'g'), '');

const PRICE = [
  // Money next to a number, on one line: a date ending one line and 원 starting the next is not a price.
  // "¥ " with a space is how OCR reads a check mark, so ¥ must touch its number.
  /[$€£₩₹][^\S\n]?\d/, /\d[^\S\n]?[$€£₩₹]/, /¥\d/, /\d[^\S\n]?(?:美元|元|달러|원(?!본))/, /US\$/, /\bUSD\b/,
  // A small ₩ is read as W or \; only a number written in thousands counts after it (W55,000).
  /(?<![A-Za-z])[W\\][^\S\n]?\d{1,3},\d{3}/,
  // English
  /\bfree\b/i, /\bpric(?:e|es|ed|ing)\b/i, /\bdiscount(?:s|ed)?\b/i, /\bsubscriptions?\b/i,
  /\bpay(?:s|ing)?\s+once\b/i, /\bone[-\s]time\s+(?:payment|purchase|fee)\b/i, /\blifetime\b/i,
  // Spanish
  /\bgratis\b/i, /\bgratuit[oa]s?\b/i, /\bprecios?\b/i, /\bdescuentos?\b/i, /\bsuscripci(?:[oó]n|ones)\b/i,
  /\bpago\s+[uú]nico\b/i, /\bpag(?:a|as|ue|ues)\s+una\s+(?:sola\s+)?vez\b/i,
  // Chinese
  /免费/, /免費/, /价格/, /折扣/, /优惠/, /订阅/, /付一次/, /一次付/, /一次性(?:付费|购买|付款)/, /买断/,
  // Korean
  /무료/, /가격/, /할인/, /구독/, /한번(?:만)?(?:결제|구매|지불)/, /평생/,
];

/** The price or "free" words found in a piece of text; empty when there are none. */
export function priceHits(text) {
  const t = joinCjk(String(text));
  return PRICE.flatMap(re => { const m = t.match(re); return m ? [m[0]] : []; });
}

/**
 * The price text on one app screen, from its saved element tree (frames in points), scaled to a picture `ih` pixels
 * high. `cut` is where the picture may start so that text is left out: just over the next thing on screen, so the box
 * the price sits in goes with it and no sliver of it shows. Null when the tree cannot be read.
 */
export function priceFrames(tree, ih) {
  const roots = Array.isArray(tree) ? tree : [tree];
  const points = roots[0]?.frame?.height;
  if (!points) return null;
  const px = ih / points, found = [], tops = [];
  const walk = n => {
    const f = n.frame, text = n.AXLabel || n.title || n.AXValue || '';
    const leaf = f?.height > 0 && !(n.children ?? []).length;
    if (leaf) tops.push(f.y * px);
    if (leaf && f.y < points && priceHits(text).length) found.push({ top: f.y * px, bottom: (f.y + f.height) * px, px });
    (n.children ?? []).forEach(walk);
  };
  roots.forEach(walk);
  return found.map(p => {
    const next = Math.min(...tops.filter(t => t >= p.bottom)), under = p.bottom + 6 * p.px;
    return { ...p, cut: Number.isFinite(next) ? Math.max(next - 8 * p.px, under) : under };
  });
}

// A reader meeting letters its language has no model for (中文 on a Spanish picture) writes junk such as "$3" and says it
// is not sure of it (confidence near 0). A money sign counts only in a word the reader is sure of; the words for "free",
// "price" and the rest count however unsure it is. A price drawn in our own type reads at 80 or more.
const SURE = 40;

/** priceHits on what tesseract read, from its TSV output. Also returns the text, so a caller can check it was read. */
export function pictureHits(tsv) {
  const lines = new Map();
  for (const row of String(tsv).split('\n')) {
    const c = row.split('\t');
    if (c[0] !== '5' || !c[11]?.trim()) continue;
    const key = c.slice(1, 5).join('.');
    lines.set(key, [...(lines.get(key) ?? []), { text: c[11].trim(), conf: Number(c[10]) }]);
  }
  const join = keep => [...lines.values()].map(w => w.filter(keep).map(x => x.text).join(' ')).join('\n');
  const text = join(() => true);
  const hits = [...priceHits(text).filter(h => !/[$€£₩₹¥]|^[W\\]\s?\d/.test(h)), ...priceHits(join(w => w.conf >= SURE))];
  return { text, hits: [...new Set(hits)] };
}
