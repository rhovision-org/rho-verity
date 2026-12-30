# Rho Verity formal specification

Lean 4.12.0, core library only. Build with `lake build` in this directory.

| Module | Subject |
|---|---|
| `Verity/Model.lean` | Evidence classes, observations, counts, derived obligation and claim standing, and the rules that forbid promotion. |
| `Verity/Decision.lean` | The bounded linear matcher as a relation; totality and uniqueness of its three verdicts; refusal distinct from negative match. |
| `Verity/View.lean` | The view handed to the browser, its operating notes, and proofs that projection preserves standing, obligations and observations. |
| `Verity/Data.lean` | The current claims and observations, the only hand-entered record. |
| `Verity/Export.lean` | A serialiser. It performs no reasoning and emits the projected view. |

The prose specifications are in [`docs/spec/`](../docs/spec/). Lean proves
properties of the record, the relational fragment and the projection. It does
not prove that the JavaScript matcher equals the relation, that an imported
corpus verdict is a runtime observation, or anything about CSS or browser
accessibility.

Regenerate the page view with `npm run export:docket`; `npm run verify:docket`
fails if the committed view is not byte-for-byte the current projection.
