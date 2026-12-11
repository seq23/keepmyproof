// Legal safety text (disclose sweep, 11 Dec 2026, Constance's counsel read): KeepMyProof is a storage app, not a lawyer,
// a law firm or a VA representative, and it promises no result. Pinned word for word where a person relies on it: every
// site footer (EN and ES), the published Terms (built from store/<lang>.md) and the Play listing.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { COPY } from '../site/copy.mjs';
import { legalSections } from '../site/build.mjs';
import play from '../store/google-play.json';

const terms = (lang: string) => legalSections(readFileSync(`store/${lang}.md`, 'utf8')).terms.join(' ');

test('the site footer says not legal advice and not a law firm, word for word (EN and ES)', () => {
  assert.equal(COPY.en.disclaimer, 'Educational only. Not legal advice. KeepMyProof is not a law firm and is not affiliated with the VA, any court or any school.');
  assert.equal(COPY.es.disclaimer, 'Solo para información. No es asesoría legal. KeepMyProof no es un bufete y no está afiliado al VA, a ningún tribunal ni a ninguna escuela.');
});

test('the published Terms give no advice and promise no result (EN and ES)', () => {
  assert.ok(terms('en').includes('It provides no legal, medical, tax or VA claim advice'));
  assert.ok(terms('en').includes('No result is promised: whether a record helps in any claim, case, benefit or dispute is decided by others, never by KeepMyProof.'));
  assert.ok(terms('es').includes('No se promete ningún resultado: si un documento ayuda en un reclamo, caso, beneficio o disputa lo deciden otros, nunca KeepMyProof.'));
});

test('the Play listing says not legal advice and not a law firm', () => {
  const full = JSON.stringify(play);
  assert.ok(full.includes('Not legal, medical, tax, or VA claim advice. KeepMyProof is not a law firm and is not affiliated with the VA.'));
});
