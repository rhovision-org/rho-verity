import { evaluateGuard, assessCase } from './core.mjs';
import { CASES } from './cases.mjs';

const $ = id => document.getElementById(id);
const kinds = Object.freeze({
  'holds': { label: 'Holds', glyph: '✓', style: '' },
  'does-not-hold': { label: 'Does not hold', glyph: '×', style: 'negative' },
  'undecided': { label: 'Undecided', glyph: '·', style: 'unknown' }
});
const entries = CASES.map(c => {
  const evaluation = evaluateGuard(c.expression, c.env ?? {}, { site: c.site, protocol: c.protocol });
  return { c, evaluation, pass: assessCase(c).pass === true };
});
let selected = null;
let receipt = null;
let editorBaseline = null;
const text = (value, fallback = '—') => value == null ? fallback : String(value);
function set(id, value) { $(id).textContent = text(value); }
function make(tag, className = '', value) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (value !== undefined) node.textContent = text(value);
  return node;
}
function info(kind) { return Object.hasOwn(kinds, kind) ? kinds[kind] : {label:'Invalid outcome',glyph:'?',style:'unknown'}; }
function formatDecision(prefix, result) {
  const meta = info(result.kind);
  const title = $(prefix + '-kind');
  title.textContent = meta.label;
  title.className = 'decision-kind ' + meta.style;
  const glyph = $(prefix + '-glyph');
  glyph.textContent = meta.glyph;
  glyph.className = 'decision-glyph ' + meta.style;
  set(prefix + '-reason', result.reason);
}
function observations(c) {
  return Array.isArray(c.observations) ? c.observations.filter(o => o?.provenance === 'reported') : [];
}
function verifiedURL(value) {
  try {
    const url = new URL(value);
    return url.protocol === 'https:' && url.username === '' && url.password === '' ? url.href : null;
  } catch { return null; }
}
function renderObservations(c) {
  const container = $('observations-list');
  container.replaceChildren();
  const records = observations(c);
  if (!records.length) {
    container.append(make('p', 'no-report', 'NOT TESTED IN THIS PREVIEW · No upstream observation attached to this case.'));
    return;
  }
  for (const o of records) {
    const card = make('article', 'obs');
    const header = make('div','obs-header');
    header.append(make('span','',o.runtime),make('span','pill reported',info(o.kind).label));
    card.append(header,make('p','obs-revision',o.revision),make('p','obs-note',o.note));
    const link = verifiedURL(o.source);
    if (link) {
      const anchor = make('a','source-link','Open upstream record ↗');
      anchor.href = link;
      anchor.target = '_blank';
      anchor.rel = 'noopener noreferrer';
      card.append(anchor);
    } else {
      card.append(make('p','micro','Source unavailable: '+text(o.source)));
    }
    container.append(card);
  }
}
function updateButtons() {
  $('case-list').querySelectorAll('button[data-case]').forEach(button => {
    button.setAttribute('aria-pressed', String(button.dataset.case === String(selected?.c.id)));
  });
}
function selection(entry, preserveEditor = false) {
  selected = entry;
  const { c, evaluation, pass } = entry;
  set('case-id','CASE / '+c.id);
  set('case-title',c.title);
  set('case-site',c.site+' / '+c.protocol);
  set('case-description',c.description);
  formatDecision('reference', evaluation);
  set('expected-kind',info(c.expected).label);
  const match = $('expected-match');
  match.textContent = pass ? 'AGREES WITH EXPECTATION' : 'EXPECTATION MISMATCH';
  match.className = 'pill '+(pass ? 'local' : 'bad');
  renderObservations(c);
  updateButtons();
  if (!preserveEditor) loadEditor(c);
}
function loadEditor(c) {
  $('expression').value = JSON.stringify(c.expression, null, 2);
  $('environment').value = JSON.stringify(c.env ?? {}, null, 2);
  $('site').value = c.site;
  $('protocol').value = c.protocol;
  editorBaseline = {
    expression: $('expression').value, environment: $('environment').value,
    site: $('site').value, protocol: $('protocol').value
  };
  set('editor-origin','SOURCE / '+c.id);
  invalidateReceipt('Ready to evaluate the selected case.');
}
function matchesEditor() {
  return editorBaseline !== null && Object.keys(editorBaseline).every(key => $(key).value === editorBaseline[key]);
}
function invalidateReceipt(message = 'Inputs changed. Evaluate again to generate a receipt.') {
  receipt = null;
  $('export-receipt').disabled = true;
  $('experiment-kind').textContent = 'Ready';
  $('experiment-kind').className = 'decision-kind unknown';
  $('experiment-glyph').textContent = '·';
  $('experiment-glyph').className = 'decision-glyph unknown';
  set('experiment-reason',message);
  set('receipt-source','No current execution');
  set('receipt-site','—');
}
function renderList() {
  const query = $('case-search').value.trim().toLowerCase();
  const filter = $('case-filter').value;
  const filtered = entries.filter(({c, evaluation}) => {
    const haystack = [c.id,c.title,c.description,c.site,c.expression?.op].map(x => text(x,'')).join(' ').toLowerCase();
    if (query && !haystack.includes(query)) return false;
    switch (filter) {
      case 'reported': return observations(c).length > 0;
      case 'unreported': return observations(c).length === 0;
      case 'unknown': return evaluation.kind === 'undecided';
      case 'receive': case 'match': return c.site === filter;
      default: return true;
    }
  });
  const list = $('case-list');
  list.replaceChildren();
  set('list-count',filtered.length+' / '+entries.length+' cases');
  $('empty-list').hidden = filtered.length !== 0;
  $('case-detail').hidden = filtered.length === 0;
  for (const e of filtered) {
    const li = make('li');
    const button = make('button','case-item');
    button.type = 'button';
    button.dataset.case = String(e.c.id);
    button.setAttribute('aria-pressed',String(e.c.id === selected?.c.id));
    const body = make('span');
    const status = observations(e.c).length ? ' · REPORTED' : ' · REFERENCE ONLY';
    body.append(make('small','',e.c.id+status),make('strong','',e.c.title));
    button.append(body,make('span','mini-symbol',info(e.evaluation.kind).glyph));
    button.lastElementChild.setAttribute('aria-hidden','true');
    button.addEventListener('click',() => selection(e));
    li.append(button);
    list.append(li);
  }
  if (filtered.length && !filtered.some(e => e.c.id === selected?.c.id)) selection(filtered[0]);
  else updateButtons();
}
function editNotice() {
  invalidateReceipt();
  set('editor-origin',matchesEditor() && selected ? 'SOURCE / '+selected.c.id : 'SOURCE / CUSTOM');
}
function handleExperiment(event) {
  event.preventDefault();
  let expression, env;
  try {
    expression = JSON.parse($('expression').value);
    env = JSON.parse($('environment').value);
    if (env === null || typeof env !== 'object' || Array.isArray(env)) throw new Error('Environment must be a JSON object.');
  } catch (error) {
    invalidateReceipt('Input could not be parsed: '+error.message);
    $('experiment-kind').textContent = 'Invalid input';
    $('experiment-glyph').textContent = '!';
    return;
  }
  let evaluation;
  const site = $('site').value, protocol = $('protocol').value;
  try { evaluation = evaluateGuard(expression, env, {site,protocol}); }
  catch {
    invalidateReceipt('The local evaluator could not return a scoped decision. No receipt issued.');
    $('experiment-kind').textContent = 'Evaluation error';
    return;
  }
  formatDecision('experiment',evaluation);
  const original = matchesEditor() && selected !== null;
  const origin = original ? {kind:'fixture',caseId:selected.c.id} : {kind:'custom'};
  set('receipt-source',original ? selected.c.id : 'Custom expression');
  set('receipt-site',site+' / '+protocol);
  receipt = {
    schema:'rho-verity/reference-receipt/v1',
    evidence:'local-reference-model',
    runtimeVerification:'not-tested',
    origin, input:{expression,env,site,protocol}, outcome:evaluation,
    limitations:['Local bounded calculation only','No independent runtime execution','No cryptographic attestation']
  };
  $('export-receipt').disabled = false;
}
function saveReceipt() {
  if (!receipt) return;
  const blob = new Blob([JSON.stringify(receipt,null,2)+'\n'],{type:'application/json'});
  const path = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = path;
  link.download = 'rho-verity-reference-receipt.json';
  document.body.append(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(path),1000);
}
async function copyCase() {
  if (!selected) return;
  try {
    await navigator.clipboard.writeText(JSON.stringify(selected.c,null,2));
    set('copy-status','Case copied');
  } catch {
    set('copy-status','Clipboard unavailable. Use the expression editor to inspect inputs.');
  }
}
set('case-count',entries.length);
set('observation-count',entries.reduce((n,e) => n + observations(e.c).length,0));
set('verified-count',entries.filter(e=>e.pass).length+' / '+entries.length);
$('case-search').addEventListener('input',renderList);
$('case-filter').addEventListener('change',renderList);
$('copy-case').addEventListener('click',copyCase);
$('experiment-link').addEventListener('click',() => { if (selected) loadEditor(selected.c); });
$('experiment-form').addEventListener('submit',handleExperiment);
$('reset-editor').addEventListener('click',() => { if (selected) loadEditor(selected.c); });
$('export-receipt').addEventListener('click',saveReceipt);
for (const key of ['expression','environment','site','protocol']) $(key).addEventListener('input',editNotice);
renderList();

// A focused research workspace keeps only the selected surface visible. The
// native fragment remains the public deep-link and history contract.
const workspaceSections=['atlas','experiment','runtime','guards','method'];
function workspaceRoute(){
  const requested=location.hash.slice(1);
  const target=requested?document.getElementById(requested):null;
  const containingPage=target?.closest('.focus-workspace > .section')?.id;
  const page=workspaceSections.includes(requested)?requested:workspaceSections.includes(containingPage)?containingPage:'atlas';
  const atTop=!requested||requested==='top'||!!target?.closest('.hero,.landing-counts');
  document.documentElement.classList.add('workspace-ready');
  document.body.dataset.workspace=page;
  document.body.dataset.workspaceTop=String(atTop);
  for(const id of workspaceSections)$(id).hidden=id!==page;
  for(const a of document.querySelectorAll('nav[aria-label="Sections"] a')){
    if(a.getAttribute('href')==='#'+page)a.setAttribute('aria-current','page');
    else a.removeAttribute('aria-current');
  }
  if(target&&requested!=='top'){
    // A nested public fragment also opens its parent workspace and disclosures.
    for(let ancestor=target.parentElement;ancestor;ancestor=ancestor.parentElement){
      if(ancestor.tagName==='DETAILS')ancestor.open=true;
    }
    requestAnimationFrame(()=>target.scrollIntoView({block:'start',behavior:'instant'}));
  }
}
workspaceRoute();
window.addEventListener('hashchange',workspaceRoute);
