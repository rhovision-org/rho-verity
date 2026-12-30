import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { translateRow } from '../src/rholo-translate.mjs';
import { evaluateMatch } from '../src/matcher.mjs';

const root = new URL('../', import.meta.url);
const read = (path) => readFileSync(new URL(path, root));
const registry = JSON.parse(read('corpus/registry.json'));
const source = registry.sources.find((s) => s.id === 'rholo-match');
const bytes = read(source.local);
const rows = bytes.toString('utf8').trimEnd().split('\n').map((line) => line.split('\t'));

test('the imported table is pinned by commit, path and bytes', () => {
  assert.equal(source.commit, '13ba01a91318642f3654a16e66c6b4976f37c441');
  assert.equal(source.path, 'spec/conformance/match.tsv');
  assert.equal(createHash('sha256').update(bytes).digest('hex'), source.sha256);
  assert.equal(rows.length, source.rows);
});

test('every row translates and keeps its imported verdict separate from the local result', () => {
  let compared = 0;
  for (const [i, row] of rows.entries()) {
    const translated = translateRow(row);
    assert.ok(translated, `row ${i + 1} unexpectedly outside the fragment`);
    assert.ok(['true', 'false', 'rejected'].includes(translated.verdict));
    const local = evaluateMatch(translated.pattern, translated.target);
    const expected = { true: 'holds', false: 'does-not-hold', rejected: 'rejected' }[translated.verdict];
    assert.equal(local.kind, expected, `row ${i + 1}: ${row.join('\t')}`);
    compared++;
  }
  assert.equal(compared, source.admitted);
  assert.equal(source.excluded.length, 0);
});

test('a non-linear pattern is refused before matching, even when the values differ', () => {
  const row = rows.find((r) => r[3] === 'rejected');
  const translated = translateRow(row);
  const result = evaluateMatch(translated.pattern, translated.target);
  assert.equal(result.kind, 'rejected');
  assert.match(result.reason, /occurs twice/);
});

test('a notation outside the table is refused, not approximated', () => {
  assert.equal(translateRow(['match', '@someUnsupported()', '1', 'true']), null);
});

test('the docket counts match the files they claim to summarise', () => {
  const docket = JSON.parse(read('generated/docket.json'));
  const rholo = docket.claims.find((c) => c.id === 'rholo-matcher');
  const matchCount = rholo.obligations.find((o) => o.id === 'verdicts').evidence[0].count;
  assert.equal(matchCount.total, rows.length);
  assert.equal(matchCount.agreeing, rows.length);
  assert.equal(matchCount.cls, 'reference-computed');

  const comparison = JSON.parse(read('evidence/runtime-baseline/comparison.json'));
  const runtime = docket.claims.find((c) => c.id === 'runtime-baseline');
  const runtimeCount = runtime.obligations[0].evidence[0].count;
  assert.equal(runtimeCount.total, comparison.rows.length);
  assert.equal(runtimeCount.observed, comparison.rows.length);
  assert.equal(runtimeCount.agreeing, comparison.summary['observed-agreement']);
  assert.equal(runtimeCount.cls, 'repository-execution');
});

test('unavailable formal tracks stay recorded as absent', () => {
  const coq = registry.sources.find((s) => s.id === 'rholo-coq');
  const coc = registry.sources.find((s) => s.id === 'rholo-coc');
  assert.equal(coq.status, 'absent');
  assert.equal(coc.status, 'absent');
  for (const source of registry.sources) {
    if (source.status === 'absent') assert.equal(source.rows, undefined, 'absence must not acquire a row count');
  }
});
