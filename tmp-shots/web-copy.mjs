import { readFileSync, writeFileSync } from 'node:fs';
const to = process.argv[2];
const edit = (f, a, b) => { const t = readFileSync(`${to}/${f}`, 'utf8'); if (!t.includes(a)) throw Error(`${f}: ${a}`); writeFileSync(`${to}/${f}`, t.replace(a, b)); };
edit('src/billing/provider.ts', "readonly mode = 'mock';", "readonly mode = 'sandbox';");
edit('src/preview.ts', '  return [\n', "  const more = Number(new URLSearchParams(globalThis.location?.search).get('n') ?? 5) - 5;\n  return [\n    ...Array.from({ length: Math.max(0, more) }, (_, i) => note('workplace-evidence', null, `Pay stub ${i + 1}`, 'Saved from the pay site.', '2026-09-01')),\n");

edit('src/ui.tsx', 'largeText(useWindowDimensions().fontScale)', "largeText(Number(new URLSearchParams(globalThis.location?.search).get('fs')) || 1)");
