// Apple 2.3.7 (1 January 2027): no store screenshot states a price or says anything is free, in any language we list.
// A hard stop on the words of our own pictures, not a reading of what a person meant. Used on the written captions
// (tests/play-listing.test.ts) and on what OCR reads in the finished pictures (scripts/store/check-pictures.mjs).
const CJK = '[\\u3400-\\u9fff\\uac00-\\ud7af]';
// OCR puts spaces between Chinese characters and Korean syllables; the CJK words below are written without spaces.
const joinCjk = s => s.replace(new RegExp(`(?<=${CJK})\\s+(?=${CJK})`, 'g'), '');

const PRICE = [
  // Money next to a number. "¥ " with a space is how OCR reads a check mark, so ¥ must touch its number.
  /[$€£₩₹]\s?\d/, /\d\s?[$€£₩₹]/, /¥\d/, /\d\s?(?:美元|元|달러|원(?!본))/, /US\$/, /\bUSD\b/,
  // English
  /\bfree\b/i, /\bpric(?:e|es|ed|ing)\b/i, /\bdiscount(?:s|ed)?\b/i, /\bsubscriptions?\b/i,
  /\bpay(?:s|ing)? once\b/i, /\bone[- ]time (?:payment|purchase|fee)\b/i, /\blifetime\b/i,
  // Spanish
  /\bgratis\b/i, /\bgratuit[oa]s?\b/i, /\bprecios?\b/i, /\bdescuentos?\b/i, /\bsuscripci(?:[oó]n|ones)\b/i,
  /\bpago [uú]nico\b/i, /\bpag(?:a|as|ue|ues) una (?:sola )?vez\b/i,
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
