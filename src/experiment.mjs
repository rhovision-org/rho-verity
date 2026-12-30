// The temporary matcher experiment. It produces a local result for the two
// inputs shown and no evidence record. Changing an input removes the previous
// result rather than leaving it beside the new inputs.

import { parseTerm, OutsideFragment } from './rholo-translate.mjs';
import { evaluateMatch, MATCHER_VERSION } from './matcher.mjs';

const RESULT_TEXT = {
  holds: 'The pattern matches the value.',
  'does-not-hold': 'The pattern is linear and does not match the value.',
  rejected: 'The pattern was refused before matching because a name binds twice.'
};

function el(tag, className, value) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (value !== undefined) node.textContent = value;
  return node;
}

export function mountMatcher() {
  const section = el('section', 'workbench');
  section.setAttribute('aria-labelledby', 'workbench-title');
  section.append(el('p', 'workbench-kicker', 'Temporary experiment'));
  section.append(el('h2', '', 'Try the matcher fragment'));
  section.querySelector('h2').id = 'workbench-title';
  section.append(el('p', 'workbench-intro',
    'These two fields use the notation of the imported table. Nothing entered here is added to a claim, a count or the evidence record.'));

  const form = el('form', 'workbench-form');
  form.noValidate = true;

  const patternLabel = el('label', '', 'Pattern');
  patternLabel.htmlFor = 'matcher-pattern';
  const pattern = el('textarea', '');
  pattern.id = 'matcher-pattern';
  pattern.rows = 3;
  pattern.spellcheck = false;
  pattern.value = '@{"x": 1, ..._}';

  const targetLabel = el('label', '', 'Value');
  targetLabel.htmlFor = 'matcher-target';
  const target = el('textarea', '');
  target.id = 'matcher-target';
  target.rows = 3;
  target.spellcheck = false;
  target.value = '{"x": 1, "y": 2}';

  const controls = el('div', 'workbench-controls');
  const submit = el('button', 'evaluate', 'Evaluate locally');
  submit.type = 'submit';
  controls.append(submit, el('span', 'workbench-version', MATCHER_VERSION));

  form.append(patternLabel, pattern, targetLabel, target, controls);

  const result = el('div', 'temporary-result');
  result.setAttribute('role', 'status');
  result.setAttribute('aria-live', 'polite');

  const clear = () => {
    result.replaceChildren();
    result.dataset.state = '';
  };
  pattern.addEventListener('input', clear);
  target.addEventListener('input', clear);

  form.addEventListener('submit', (event) => {
    event.preventDefault();
    result.replaceChildren();
    let parsed;
    try {
      parsed = {
        pattern: parseTerm(pattern.value, 'pattern'),
        target: parseTerm(target.value, 'value')
      };
    } catch (error) {
      if (!(error instanceof OutsideFragment)) throw error;
      result.dataset.state = 'input-error';
      result.append(el('p', 'temporary-label', 'Not evaluated'));
      result.append(el('p', '', 'This input is outside the notation admitted by the fragment. No verdict was produced.'));
      return;
    }
    const verdict = evaluateMatch(parsed.pattern, parsed.target);
    result.dataset.state = verdict.kind;
    result.append(el('p', 'temporary-label', 'Temporary result · not evidence'));
    const line = el('p', 'temporary-verdict');
    line.append(el('strong', '', verdict.kind === 'holds' ? 'Holds'
      : verdict.kind === 'does-not-hold' ? 'Does not hold' : 'Refused'), document.createTextNode(` — ${RESULT_TEXT[verdict.kind]}`));
    result.append(line);
    if (verdict.reason) result.append(el('p', 'temporary-reason', verdict.reason));
    result.append(el('p', 'temporary-boundary',
      'This result concerns only the two inputs above. It does not inherit the imported rows or any registered obligation.'));
  });

  section.append(form, result);
  return section;
}
