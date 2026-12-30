import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { validateDocket, MalformedView } from '../src/docket.mjs';

const docket = JSON.parse(readFileSync(new URL('../generated/docket.json', import.meta.url)));
const clone = () => structuredClone(docket);
const refused = (view, pattern) => assert.throws(() => validateDocket(view), (error) => {
  assert.ok(error instanceof MalformedView);
  if (pattern) assert.match(error.message, pattern);
  return true;
});

test('the generated docket satisfies the rendering contract', () => {
  assert.equal(validateDocket(clone()).schema, 'rho-verity/docket-view/v2');
});

test('a standing cannot arrive without its scope or label', () => {
  const v = clone();
  delete v.claims[0].scope;
  refused(v, /scope/);
  const w = clone();
  delete w.claims[0].standingLabel;
  refused(w, /standingLabel/);
});

test('an observation cannot leave the scope it is attached to', () => {
  const v = clone();
  v.claims[1].obligations[0].evidence[0].scopeId = 'some-other-study';
  refused(v, /outside the obligation/);
});

test('a count cannot exceed its population or hide its class', () => {
  const v = clone();
  v.claims[1].obligations[1].evidence[0].count.agreeing = 23;
  refused(v, /counts must not exceed/);

  const w = clone();
  w.claims[1].obligations[1].evidence[0].count.cls = 'repository-execution';
  refused(w, /disagree on class/);
});

test('an unknown class, outcome or state is refused rather than styled', () => {
  const v = clone();
  v.claims[1].obligations[1].evidence[0].cls = 'probably';
  refused(v, /cls/);

  const w = clone();
  w.claims[3].obligations[0].evidence[0].outcome = 'pass';
  refused(w, /outcome/);
});

test('an open obligation is still displayed with the reason it is open', () => {
  const v = validateDocket(clone());
  const capture = v.claims.find((c) => c.id === 'captured-receive');
  assert.equal(capture.standing, 'open');
  assert.equal(capture.obligations[0].state, 'open');
  assert.equal(capture.obligations[0].evidence[0].outcome, 'inconclusive');

  const gaps = v.claims.find((c) => c.id === 'formal-track-coverage');
  assert.equal(gaps.obligations[0].evidence.length, 0);
  assert.equal(gaps.standing, 'open');
});

test('a claim without obligations is not silently established', () => {
  const v = clone();
  v.claims[0].obligations = [];
  v.claims[0].standing = 'established';
  refused(v, /not-applicable/);
});

test('duplicate claim identities are refused', () => {
  const v = clone();
  v.claims[1].id = v.claims[0].id;
  refused(v, /duplicate claim/);
});

test('operating guidance is present but is not part of a claim', () => {
  const view = validateDocket(clone());
  assert.ok(view.agentNotes.length >= 1);
  assert.ok(view.agentNotes.every((note) => !('standing' in note) && !('evidence' in note)));
});

test('incomplete or duplicated agent guidance is refused', () => {
  const v = clone();
  delete v.agentNotes[0].heading;
  refused(v, /heading/);

  const w = clone();
  w.agentNotes[1].id = w.agentNotes[0].id;
  refused(w, /duplicate note/);
});

test('historical digest-only guard evidence stays open for fresh native observation', () => {
  const v = validateDocket(clone());
  const capture = v.claims.find((c) => c.id === 'captured-receive');
  const obligation = capture.obligations[0];
  assert.deepEqual(obligation.accepts, ['repository-execution']);
  assert.equal(capture.standing, 'open');
  assert.equal(obligation.state, 'open');
  assert.equal(obligation.evidence.length, 5);
  assert.ok(obligation.evidence.every((e) => e.cls === 'historical-digest-only' && e.count === null));
  assert.deepEqual(obligation.evidence.map((e) => e.outcome), [
    'inconclusive', 'inconclusive', 'inconclusive', 'contradicts', 'contradicts'
  ]);
  const digest = JSON.parse(readFileSync(new URL('../evidence/guard-digests.json', import.meta.url)));
  const primary = digest.guardStudy.lanes.map((l) => l.rows.find((r) => r.id === 'capture-receive-equal').disposition);
  assert.deepEqual(primary, ['inconclusive', 'inconclusive', 'observed-pass']);
  assert.equal(digest.guardStudy.lanes.length, 3);
  for (const study of [digest.originalResidualStudy, digest.strictConfirmation, digest.strictV2]) {
    assert.equal(study.lanes.length, 2);
    assert.equal(study.lanes.reduce((n, l) => n + l.rows.length, 0), 6);
  }
  for (const lane of digest.strictV2.lanes) {
    assert.deepEqual(lane.rows.map((r) => r.strictDisposition), [
      'observed-residual-control', 'observed-consumption-control', 'observed-missed-consumption'
    ]);
  }
  assert.match(obligation.evidence.at(-1).result, /values 66 and 67/);
  assert.match(obligation.evidence.at(-1).note, /not fresh local reproduction/);
});
