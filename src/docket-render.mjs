// Presentation of one validated docket view. This is the only browser module
// that knows what a claim, obligation, observation or count looks like, and it
// receives all of them decided.

import { validateDocket } from './docket.mjs';
import { mountMatcher } from './experiment.mjs';

const STANDING_MARK = {
  established: '✓',
  refuted: '×',
  open: '○',
  'not-applicable': '–'
};
const STATE_MARK = { satisfied: '✓', refuted: '×', open: '○' };
const CLASS_CODE = {
  'machine-checked': 'M',
  'reference-computed': 'R',
  'repository-execution': 'E',
  'upstream-report': 'U',
  'imported-conformance': 'I',
  'historical-digest-only': 'D'
};

function el(tag, className, value) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (value !== undefined) node.textContent = value;
  return node;
}

function mark(value, label, className) {
  const span = el('span', `mark ${className}`);
  span.setAttribute('aria-hidden', 'true');
  span.textContent = value;
  return span;
}

function claimButton(claim, selected) {
  const button = el('button', 'index-claim');
  button.type = 'button';
  button.setAttribute('aria-current', selected ? 'true' : 'false');
  const symbol = el('span', 'index-mark');
  symbol.setAttribute('aria-hidden', 'true');
  symbol.textContent = STANDING_MARK[claim.standing];
  const body = el('span', 'index-body');
  body.append(el('span', 'index-id', claim.id), el('span', 'index-standing', claim.standingLabel));
  button.append(symbol, body);
  return button;
}

function renderCount(count) {
  const box = el('div', 'count');
  const line = el('p', 'count-line');
  line.append(el('strong', '', `${count.agreeing}`), document.createTextNode(' of '));
  line.append(el('strong', '', `${count.observed}`), document.createTextNode(' observed rows agree'));
  box.append(line);
  box.append(el('p', 'count-population',
    `Population: ${count.total}. Included: ${count.inclusion}.`));
  box.append(el('p', 'count-rule',
    `One procedure (${count.procedure}, ${count.procedureVersion}) and one class (${count.cls}).`));
  return box;
}

function renderEvidence(evidence) {
  const item = el('article', `observation class-${evidence.cls} outcome-${evidence.outcome}`);
  const rule = el('header', 'observation-rule');
  rule.append(el('span', 'class-code', CLASS_CODE[evidence.cls]));
  rule.append(el('span', 'class-label', evidence.clsLabel));
  const bearing = el('span', 'outcome-label', evidence.outcomeLabel);
  rule.append(bearing);

  const result = el('p', 'observation-result', evidence.result);
  item.append(rule, result);
  if (evidence.count) item.append(renderCount(evidence.count));
  const prov = el('p', 'observation-procedure');
  prov.append(el('span', '', evidence.procedure), document.createTextNode(' · '));
  prov.append(el('span', 'version', evidence.procedureVersion));
  item.append(prov);
  item.append(el('p', 'observation-note', evidence.note));
  return item;
}

function renderObligation(obligation, number) {
  const row = el('section', 'obligation');
  row.setAttribute('aria-labelledby', `obligation-${number}`);

  const margin = el('div', 'obligation-margin');
  margin.append(el('span', 'obligation-number', `O${number}`));
  const state = el('span', `obligation-state state-${obligation.state}`);
  state.append(mark(STATE_MARK[obligation.state], '', 'state-mark'));
  state.append(el('span', '', obligation.stateLabel));
  margin.append(state);

  const condition = el('div', 'obligation-condition');
  condition.id = `obligation-${number}`;
  condition.append(el('p', 'condition-text', obligation.condition));
  const accepts = obligation.accepts.length
    ? `Accepted evidence: ${obligation.accepts.join(', ')}`
    : 'No evidence class can settle this condition.';
  condition.append(el('p', 'accepts', accepts));

  const evidence = el('div', 'obligation-evidence');
  evidence.append(el('h3', 'evidence-heading', 'Observations'));
  if (obligation.evidence.length === 0) {
    const none = el('p', 'no-evidence');
    none.textContent = 'None recorded. The condition remains unsettled; no procedure has been counted as having attempted it.';
    evidence.append(none);
  } else {
    for (const item of obligation.evidence) evidence.append(renderEvidence(item));
  }

  row.append(margin, condition, evidence);
  return row;
}

function renderClaim(claim) {
  const page = el('article', 'claim-page');
  page.setAttribute('aria-labelledby', 'claim-statement');

  const top = el('header', 'claim-head');
  const ident = el('div', 'claim-ident');
  ident.append(el('p', 'claim-id', claim.id), el('p', 'claim-scope-id', claim.scopeId));
  const standing = el('p', `claim-standing standing-${claim.standing}`);
  standing.append(mark(STANDING_MARK[claim.standing], '', 'standing-mark'));
  standing.append(el('span', '', claim.standingLabel));

  page.append(top);
  top.append(ident, standing);
  const statement = el('h1', 'claim-statement', claim.statement);
  statement.id = 'claim-statement';
  page.append(statement);

  const frame = el('section', 'claim-frame');
  frame.setAttribute('aria-label', 'Scope and assumptions');
  frame.append(el('p', 'frame-label', 'Scope'));
  frame.append(el('p', 'scope-text', claim.scope));
  if (claim.assumptions.length) {
    frame.append(el('p', 'frame-label', 'Assumptions'));
    const list = el('ul', 'assumption-list');
    for (const item of claim.assumptions) list.append(el('li', '', item));
    frame.append(list);
  }
  page.append(frame);

  const ledger = el('section', 'ledger');
  ledger.setAttribute('aria-label', 'Obligations and observations');
  const head = el('div', 'ledger-head');
  head.append(el('span', '', 'Obligation'), el('span', '', 'Condition'), el('span', '', 'Evidence offered'));
  ledger.append(head);
  claim.obligations.forEach((o, i) => ledger.append(renderObligation(o, i + 1)));
  page.append(ledger);

  if (claim.limitations.length) {
    const limits = el('section', 'limitations');
    limits.setAttribute('aria-label', 'Limitations');
    limits.append(el('h2', '', 'What this does not establish'));
    const list = el('ul', '');
    for (const item of claim.limitations) list.append(el('li', '', item));
    limits.append(list);
    page.append(limits);
  }

  const related = el('nav', 'related-evidence');
  related.setAttribute('aria-label', 'Related evidence in the laboratory');
  const routes = {
    'reference-decisions': ['./index.html#experiment', 'Try the reference experiment'],
    'rholo-matcher': ['https://github.com/rhovision-org/rholo/blob/13ba01a91318642f3654a16e66c6b4976f37c441/spec/conformance/match.tsv', 'Pinned upstream match table'],
    'runtime-baseline': ['./index.html#runtime', 'Inspect the twelve runtime comparisons'],
    'captured-receive': ['./index.html#guards', 'Inspect the reported guard studies'],
    'formal-track-coverage': ['./index.html#method', 'Read the methodology and limitations']
  };
  const pair = routes[claim.id];
  if (pair) {
    const link = el('a', '', pair[1]);
    link.href = pair[0];
    if (pair[0].startsWith('https:')) {
      link.target = '_blank';
      link.rel = 'noopener noreferrer';
    }
    related.append(link);
    page.append(related);
  }
  if (claim.workbench === 'matcher') page.append(mountMatcher());

  return page;
}

function renderAgentGuide(notes) {
  const section = el('details', 'agent-guide');
  const summary = el('summary', '', 'Expert operating notes');
  section.append(summary);
  section.id = 'for-agents';
  section.setAttribute('aria-labelledby', 'agent-guide-title');
  const head = el('header', 'agent-guide-head');
  head.append(el('p', 'agent-guide-kicker', 'Operating notes · not evidence'));
  const title = el('h2', '', 'Repository operating guidance');
  title.id = 'agent-guide-title';
  head.append(title);
  head.append(el('p', 'agent-guide-intro',
    'Guidance for changing this repository without turning a result into a stronger claim. AGENTS.md at the root is the fuller version.'));
  section.append(head);

  const list = el('ol', 'agent-notes');
  for (const note of notes) {
    const item = el('li', 'agent-note');
    item.id = `agent-${note.id}`;
    item.append(el('h3', '', note.heading));
    item.append(el('p', '', note.body));
    if (note.commands.length) {
      const commands = el('ul', 'agent-commands');
      for (const command of note.commands) commands.append(el('li', '', command));
      item.append(commands);
    }
    list.append(item);
  }
  section.append(list);
  return section;
}

export function mountDocket(root, rawView, options = {}) {
  const view = validateDocket(rawView);
  const onChange = options.onSelect ?? (() => {});
  root.replaceChildren();
  root.className = 'docket';

  const rail = el('aside', 'rail');
  const brand = el('header', 'brand');
  brand.append(el('p', 'brand-name', view.title), el('p', 'brand-kind', 'Evidence docket'));
  rail.append(brand);
  const routes = el('nav', 'route-nav');
  routes.setAttribute('aria-label', 'Research views');
  const explore = el('a', '', 'Explore lab');
  explore.href = './index.html';
  const record = el('span', '', 'Evidence');
  record.setAttribute('aria-current', 'page');
  routes.append(explore, record);
  rail.append(routes, el('p', 'project-credit', 'Created by Aria Fani'));
  rail.append(el('p', 'rail-intro', view.preamble));

  const nav = el('nav', 'claim-index');
  nav.setAttribute('aria-label', 'Claims');
  const list = el('ol', '');
  let selectedId = location.hash.slice(1);
  if (!view.claims.some((c) => c.id === selectedId)) selectedId = view.claims[0].id;

  const buttons = [];
  view.claims.forEach((claim, i) => {
    const li = el('li', '');
    const button = claimButton(claim, claim.id === selectedId);
    button.addEventListener('click', () => {
      location.hash = claim.id;
      onChange(claim.id);
    });
    buttons.push([button, claim.id]);
    li.append(button);
    list.append(li);
  });
  nav.append(list);
  rail.append(nav);

  const legend = el('details', 'legend');
  legend.append(el('summary', '', 'How the record is marked'));
  const legendBody = el('div', '');
  legendBody.innerHTML = '';
  for (const line of [
    'Standing is derived from every obligation. A missing observation leaves a condition open.',
    'The class of an observation is where it came from. It does not change when the observation is cited.',
    'A count belongs to one procedure, one class and one inclusion rule. It is never added to another count.'
  ]) legendBody.append(el('p', '', line));
  legend.append(legendBody);
  rail.append(legend);

  const agentLink = el('a', 'agent-link', 'Expert operating notes ↓');
  agentLink.href = '#for-agents';
  agentLink.addEventListener('click', () => {
    const guide = document.getElementById('for-agents');
    if (guide) guide.open = true;
  });
  rail.append(agentLink);

  const sheet = el('main', 'sheet');
  const claim = view.claims.find((c) => c.id === selectedId);
  const colophon = () => el('footer', 'colophon',
    'Generated from formal/Verity/Data.lean. The page renders the projected record and does not compute standings.');
  sheet.append(renderClaim(claim), renderAgentGuide(view.agentNotes), colophon());

  root.append(rail, sheet);
  if (!view.claims.some((c) => c.id === location.hash.slice(1)) && location.hash) {
    const target = document.getElementById(location.hash.slice(1));
    if (target?.tagName === 'DETAILS') target.open = true;
    target?.scrollIntoView();
  }

  const select = (id) => {
    const next = view.claims.find((c) => c.id === id) ?? view.claims[0];
    sheet.replaceChildren(renderClaim(next), renderAgentGuide(view.agentNotes), colophon());
    for (const [button, claimId] of buttons) {
      button.setAttribute('aria-current', claimId === next.id ? 'true' : 'false');
    }
    window.scrollTo({ top: 0 });
  };

  window.addEventListener('hashchange', () => {
    const id = location.hash.slice(1);
    if (view.claims.some((c) => c.id === id)) select(id);
  });

  return { view, select };
}
