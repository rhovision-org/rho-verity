# Repository development guide

Rho Verity is a semantic conformance laboratory with a separate evidence record and browser projection. Its credibility
depends on the page never stating more than the record supports. Read this file
before changing a claim, an observation, the matcher or the interface.

## Authority, in order

1. `formal/Verity/` is the machine-checked core: evidence rules in
   `Model.lean`, the bounded matcher relation in `Decision.lean`, the page
   projection in `View.lean`, and the current record in `Data.lean`.
2. `docs/spec/evidence.md`, `decision.md` and `rendering.md` are the normative
   prose. Where prose and Lean differ, Lean is correct and the prose is a bug.
3. `generated/docket.json` is an export. It is never edited by hand.
4. `src/docket-render.mjs` and `assets/docket.css` present that export. They do
   not decide what it means.

Do not add a second docket vocabulary, a parallel list of docket claims, or a status rule in JavaScript. Preserve the separate original guard API, its case registry and its evidence categories.

## Commands

Run these from the repository root unless a directory is named.

```sh
node --test test/*.test.mjs                 # all Node tests
CHROMIUM=/path/to/chromium npm run test:browser
(cd formal && lake build)                   # Lean specification and exporter
node tools/export-docket.mjs                # regenerate generated/docket.json
node tools/export-docket.mjs --check        # CI gate: committed view equals Lean projection
node src/serve.mjs                          # http://127.0.0.1:8889
```

Use the Lean version in `formal/lean-toolchain` (4.12.0). `lake build` in
`formal/` must pass before committing. If Lean is installed through elan and
`lake` is not on `PATH`, add `~/.elan/bin`.

## Evidence conventions

- A claim has a scope and assumptions. Its standing is **derived**: established,
  refuted, open or not applicable. Never write a standing as data.
- An obligation is settled only by a confirming observation whose class it
  accepts and whose scope matches its own.
- Keep classes exact. A machine-checked result is about the stated model; a
  reference computation is not a runtime result; an imported corpus verdict is
  not a local execution; a report is not a run. Citing evidence does not
  upgrade it.
- Absence and inconclusive results are not refutation. An obligation with no
  observations stays visible as open.
- A count belongs to one observation and carries one procedure, version, class,
  scope and inclusion rule. Do not total counts from different observations,
  and never present an unobserved row as a zero.
- Temporary interaction results are not observations and must not acquire a
  claim, an identifier or a count.

To add or change a claim, edit `formal/Verity/Data.lean`, build, regenerate the
view, and add or update tests that check any count against the file it
summarises. If the model needs a new rule, add the rule and its proof first,
update the normative document, then change the record. Do not weaken a
theorem or replace a definition with an axiom to make data type-check. New
`axiom` or `sorry` is refused by CI.

## Corpus conventions

- rholo material is pinned by commit, path and SHA-256 in `corpus/registry.json`.
  A byte-pinned extract and its licence live under `corpus/rholo/<short-commit>/`.
- `src/rholo-translate.mjs` accepts only notation present in the imported table.
  An unfamiliar row is excluded with a reason, not approximated.
- The imported verdict remains the source verdict. The local result is compared
  with it; it never replaces it.
- Record a missing corpus as missing. Do not turn definitions, axioms or an
  unrelated table into conformance coverage. Update the registry when evidence
  about a track changes.

## Rendering conventions

- The view contract is `rho-verity/docket-view/v2` in `View.lean`. Add fields
  there and in `Data.lean`/`Export.lean`, then validate them in
  `src/docket.mjs` and render them in `src/docket-render.mjs`.
- A malformed view is refused as a whole. Never render the valid part of a view
  that fails validation.
- Every status has words and a symbol; colour only reinforces them. Keep
  evidence class and outcome visible wherever an observation is shown.
- On the Evidence route, one claim is the sheet. Obligations and observations stay aligned; do not add cross-claim score totals.
- Preserve Explore as the separate laboratory route. Detailed development guidance stays in this repository guide; concise Evidence operating notes are collapsed by default.
- Keep the layout usable at 320px and at zoom. The browser test checks
  horizontal overflow, status text, input invalidation and temporary-result
  boundaries.

## Before a pull request

All proposed changes to the core, SDK, formal specifications, README and website must retain the required review by the repository code owner. Do not merge or bypass protected main.

Run the Node tests, both route browser suites and the Lean build, then
`node tools/export-docket.mjs --check`. CI runs the Node and browser tests in
`docket.yml` and the Lean build and projection check in `formal.yml`.

Do not commit generated dependency trees, `.lake`, browser profiles or local
screenshots. Commit the regenerated view when the record changes.
