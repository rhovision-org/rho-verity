// Interpreter for the generated docket view. There are no claims, totals,
// thresholds or standing rules here: the view arrives fully decided. This
// module refuses a view that does not satisfy the rendering contract.

const STANDINGS = new Set(['established', 'refuted', 'open', 'not-applicable']);
const STATES = new Set(['satisfied', 'refuted', 'open']);
const CLASSES = new Set([
  'machine-checked', 'reference-computed', 'repository-execution',
  'upstream-report', 'historical-digest-only', 'imported-conformance'
]);
const OUTCOMES = new Set(['confirms', 'contradicts', 'inconclusive']);

export class MalformedView extends Error {}

const need = (condition, path) => {
  if (!condition) throw new MalformedView(`docket view is not renderable: ${path}`);
};
const text = (value, path) => {
  need(typeof value === 'string' && value.trim() !== '', path);
};
const strings = (value, path) => {
  need(Array.isArray(value), path);
  value.forEach((item, i) => text(item, `${path}[${i}]`));
};
const oneOf = (value, allowed, path) => {
  need(allowed.has(value), path);
};

function validateCount(count, path) {
  if (count === null) return;
  need(typeof count === 'object', path);
  for (const key of ['procedure', 'procedureVersion', 'scopeId', 'inclusion']) text(count[key], `${path}.${key}`);
  oneOf(count.cls, CLASSES, `${path}.cls`);
  for (const key of ['agreeing', 'observed', 'total']) {
    need(Number.isInteger(count[key]) && count[key] >= 0, `${path}.${key}`);
  }
  need(count.agreeing <= count.observed && count.observed <= count.total,
    `${path}: counts must not exceed the population they describe`);
}

function validateEvidence(e, path, scopeId) {
  need(e && typeof e === 'object', path);
  text(e.id, `${path}.id`);
  oneOf(e.cls, CLASSES, `${path}.cls`);
  text(e.clsLabel, `${path}.clsLabel`);
  text(e.procedure, `${path}.procedure`);
  text(e.procedureVersion, `${path}.procedureVersion`);
  text(e.scopeId, `${path}.scopeId`);
  oneOf(e.outcome, OUTCOMES, `${path}.outcome`);
  text(e.outcomeLabel, `${path}.outcomeLabel`);
  text(e.result, `${path}.result`);
  text(e.note, `${path}.note`);
  need(e.scopeId === scopeId, `${path}.scopeId: observation is outside the obligation it is attached to`);
  validateCount(e.count, `${path}.count`);
  if (e.count) {
    need(e.count.scopeId === scopeId, `${path}.count.scopeId: count is outside its observation's scope`);
    need(e.count.cls === e.cls, `${path}.count.cls: count and observation disagree on class`);
  }
}

export function validateDocket(view) {
  need(view && typeof view === 'object', 'root');
  need(view.schema === 'rho-verity/docket-view/v2', 'schema');
  text(view.title, 'title');
  text(view.preamble, 'preamble');
  need(Array.isArray(view.claims) && view.claims.length > 0, 'claims');
  const claimIds = new Set();
  const obligationIds = new Set();
  for (const [i, claim] of view.claims.entries()) {
    const p = `claims[${i}]`;
    need(claim && typeof claim === 'object', p);
    text(claim.id, `${p}.id`);
    need(!claimIds.has(claim.id), `${p}.id: duplicate claim id`);
    claimIds.add(claim.id);
    text(claim.statement, `${p}.statement`);
    text(claim.scopeId, `${p}.scopeId`);
    text(claim.scope, `${p}.scope`);
    strings(claim.assumptions, `${p}.assumptions`);
    strings(claim.limitations, `${p}.limitations`);
    oneOf(claim.standing, STANDINGS, `${p}.standing`);
    text(claim.standingLabel, `${p}.standingLabel`);
    need(Array.isArray(claim.obligations), `${p}.obligations`);

    if (claim.standing === 'not-applicable') {
      need(claim.obligations.length === 0, `${p}: a claim with obligations cannot be not-applicable`);
    } else {
      need(claim.obligations.length > 0, `${p}: only a claim with no obligations may be not-applicable`);
    }

    for (const [j, o] of claim.obligations.entries()) {
      const op = `${p}.obligations[${j}]`;
      need(o && typeof o === 'object', op);
      text(o.id, `${op}.id`);
      const key = `${claim.id}/${o.id}`;
      need(!obligationIds.has(key), `${op}.id: duplicate obligation id`);
      obligationIds.add(key);
      text(o.condition, `${op}.condition`);
      oneOf(o.state, STATES, `${op}.state`);
      text(o.stateLabel, `${op}.stateLabel`);
      strings(o.accepts, `${op}.accepts`);
      o.accepts.forEach((c, k) => oneOf(c, CLASSES, `${op}.accepts[${k}]`));
      need(Array.isArray(o.evidence), `${op}.evidence`);
      for (const [k, e] of o.evidence.entries()) {
        validateEvidence(e, `${op}.evidence[${k}]`, claim.scopeId);
      }
    }
  }
  need(Array.isArray(view.agentNotes) && view.agentNotes.length > 0, 'agentNotes');
  const noteIds = new Set();
  for (const [i, note] of view.agentNotes.entries()) {
    const p = `agentNotes[${i}]`;
    need(note && typeof note === 'object', p);
    text(note.id, `${p}.id`);
    need(!noteIds.has(note.id), `${p}.id: duplicate note id`);
    noteIds.add(note.id);
    text(note.heading, `${p}.heading`);
    text(note.body, `${p}.body`);
    strings(note.commands, `${p}.commands`);
  }
  return view;
}
