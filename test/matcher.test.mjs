import test from 'node:test';
import assert from 'node:assert/strict';
import { evaluateMatch, MATCHER_VERSION } from '../src/matcher.mjs';

const int = (v) => ({ t: 'int', v });
const lit = (v) => ({ t: 'lit', v });
const map = (entries, rest = null) => ({ t: 'map', entries, rest });
const targetMap = (entries) => ({ t: 'map', entries });

test('the matcher identifies its fragment version', () => {
  assert.equal(MATCHER_VERSION, 'matcher-fragment/v1');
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
