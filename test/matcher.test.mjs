import test from 'node:test';
import assert from 'node:assert/strict';
import { evaluateMatch, equalValues, MATCHER_VERSION } from '../src/matcher.mjs';

const int = (v) => ({ t: 'int', v });
const lit = (v) => ({ t: 'lit', v });
const map = (entries, rest = null) => ({ t: 'map', entries, rest });
const targetMap = (entries) => ({ t: 'map', entries });

test('the matcher identifies its fragment version', () => {
  assert.equal(MATCHER_VERSION, 'matcher-fragment/v2');
});

test('map rest permits additional keys, and absence of rest does not', () => {
  const pattern = map([['x', lit(int(1))]]);
  assert.equal(evaluateMatch(pattern, targetMap([['x', int(1)]])).kind, 'holds');
  assert.equal(evaluateMatch(pattern, targetMap([['x', int(1)], ['y', int(2)]])).kind, 'does-not-hold');
  assert.equal(evaluateMatch(map([['x', lit(int(1))]], '_'), targetMap([['x', int(1)], ['y', int(2)]])).kind, 'holds');
});

test('list and tuple arity are significant; list rest permits a longer value', () => {
  const tuple = (items) => ({ t: 'tuple', items });
  assert.equal(evaluateMatch(tuple([lit(int(1)), lit(int(2))]), tuple([int(1), int(2)])).kind, 'holds');
  assert.equal(evaluateMatch(tuple([lit(int(1)), lit(int(2))]), tuple([int(1), int(2), int(3)])).kind, 'does-not-hold');
  const listPattern = { t: 'list', items: [lit(int(1))], rest: null };
  const listValue = (items) => ({ t: 'list', items });
  assert.equal(evaluateMatch(listPattern, listValue([int(1), int(2)])).kind, 'does-not-hold');
  assert.equal(evaluateMatch({ ...listPattern, rest: '_' }, listValue([int(1), int(2)])).kind, 'holds');
});

test('set matching consumes distinct elements and obeys the rest condition', () => {
  const set = (items, rest = null) => ({ t: 'set', items, rest });
  const target = (items) => ({ t: 'set', items });
  assert.equal(evaluateMatch(set([lit(int(1))]), target([int(1), int(2)])).kind, 'does-not-hold');
  assert.equal(evaluateMatch(set([lit(int(1))], '_'), target([int(1), int(2)])).kind, 'holds');
  assert.equal(evaluateMatch(set([lit(int(1))], '_'), target([int(1), int(1)])).kind, 'holds');
  assert.equal(evaluateMatch(set([lit(int(1)), lit(int(1))], '_'), target([int(1)])).kind, 'does-not-hold');
});

test('a repeated binding is refused before any value is tested', () => {
  const pattern = map([['a', { t: 'var', name: 'v1' }], ['b', { t: 'var', name: 'v1' }]]);
  const result = evaluateMatch(pattern, targetMap([['a', int(1)], ['b', int(2)]]));
  assert.equal(result.kind, 'rejected');
  assert.match(result.reason, /v1/);
  // The refusal does not depend on whether the target happens to agree.
  assert.equal(evaluateMatch(pattern, targetMap([['a', int(1)], ['b', int(1)]])).kind, 'rejected');
});

test('a name and an anonymous binding are not duplicates', () => {
  const pattern = map([['a', { t: 'var', name: '_' }], ['b', { t: 'var', name: '_' }]]);
  assert.equal(evaluateMatch(pattern, targetMap([['a', int(1)], ['b', int(2)]])).kind, 'holds');
});

import { parseTerm, OutsideFragment } from '../src/rholo-translate.mjs';

test('parsed adjacent large integers are not silently rounded', () => {
  const p = parseTerm('9007199254740992', 'pattern');
  assert.equal(evaluateMatch(p, parseTerm('9007199254740993', 'value')).kind, 'does-not-hold');
  assert.equal(evaluateMatch(p, parseTerm('09007199254740992', 'value')).kind, 'holds');
  assert.equal(evaluateMatch(p, parseTerm('9007199254740992', 'value')).kind, 'holds');
  assert.equal(equalValues(int(9007199254740992), int(9007199254740992)), false);
});

test('ambiguous set assignment uses augmenting paths and never reuses an occurrence', () => {
  const p = parseTerm('Set(_,1)', 'pattern');
  for (const target of ['Set(1,2)', 'Set(2,1)']) {
    assert.equal(evaluateMatch(p, parseTerm(target, 'value')).kind, 'holds');
  }
  assert.equal(equalValues(parseTerm('Set(1,1)', 'value'), parseTerm('Set(1,2)', 'value')), false);
});

test('parser refuses out-of-fragment inputs rather than guessing a verdict', () => {
  for (const value of ['0'.repeat(8193), '('.repeat(33)+'1'+')'.repeat(33), '[1,'.repeat(33)+'1'+']'.repeat(33), '{"a":1,"a":2}']) {
    assert.throws(() => parseTerm(value, 'value'), OutsideFragment);
  }
});

test('bounded independent brute-force oracle checks every small set assignment', () => {
  function* words(alphabet, n) {
    if (!n) { yield []; return; }
    for (const a of alphabet) for (const tail of words(alphabet, n-1)) yield [a, ...tail];
  }
  function oracle(ps, vs) {
    if (!ps.length) return true;
    return vs.some((v, i) => (ps[0] === '_' || ps[0] === v) &&
      oracle(ps.slice(1), vs.filter((_, j) => i !== j)));
  }
  let checked = 0;
  for (let m = 0; m <= 3; m++) for (let n = 0; n <= 4; n++) {
    for (const ps of words(['_', 0, 1, 2], m)) for (const vs of words([0,1,2], n)) {
      for (const rest of [null, '_']) {
        const expected = (rest !== null || m === n) && oracle(ps, vs);
        const p = { t:'set', items:ps.map(x => x === '_' ? {t:'wild'} : lit(int(x))), rest };
        const v = { t:'set', items:vs.map(int) };
        assert.equal(evaluateMatch(p, v).kind, expected ? 'holds' : 'does-not-hold');
        checked++;
      }
    }
  }
  assert.equal(checked, 20570);
});
