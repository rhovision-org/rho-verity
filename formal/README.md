# Rho Verity formal specification

Lean 4.12.0, core library only. Build the modular docket with `lake build`
in this directory. The normalized guard kernel is a separate model with its
own machine-checked law register; neither model replaces the other.

| Module | Subject |
|---|---|
| `Guard.lean` | Normalized guard decisions, capture-policy distinction, and telemetry noninterference; all 20 original laws. |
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

## Independent guard kernel

The executable Lean kernel describes **normalized decisions**, not the complete
Rholang grammar or a network implementation. It uses only Lean's built-in
libraries. The toolchain is pinned to Lean 4.12.0.

### Scope

- A guard has one of five normalized input shapes: a Boolean, a captured
  equality with a supplied Boolean result, an absent capture, an unsupported
  expression, or a sealed form.
- A capture policy is a semantic input. The deliberately narrow
  `legacyWitness` variant models the documented silent-failure witness;
  `corrected` preserves the supplied captured equality. The former isn't a
  characterization of every legacy execution.
- The recording flag is a telemetry input only. `run` returns the semantic
  decision and an optional diagnostic. Diagnostic changes are permitted;
  semantic changes caused solely by recording are not.
- Both modeled guard sites share the same decision. Sealed forms remain
  undecided until charging and authorization rules are supplied.
- A false guard and an undecided guard are both ineligible for consumption in
  this decision algebra. This is not a statement about message reservations,
  scheduler behavior, or resource charging.

### Law register

| ID | Theorems in Guard.lean | Guarantee |
| --- | --- | --- |
| G01 | `unknown_is_not_false`, `unknown_is_not_true`, `decision_is_total`, `no_truth_implies_named_reason` | Distinct typed outcomes, exhaustiveness, and a reason for every undecided decision |
| G02 | `boolean_roundtrip`, `eligible_iff_holds`, `unknown_and_false_same_gate_distinct_evidence`, `boolean_classifier_collapses_unknown` | Truth and eligibility are separate; Boolean-only evidence collapses a semantically important distinction |
| G03 | `absent_capture_is_named`, `unsupported_is_named`, `unspecified_seal_is_named`, `shared_site_decision`, `corrected_capture_truth` | Named errors and common normalized site behavior under explicit capture policy |
| G04 | `fixed_policy_telemetry_noninterference`, `recording_records_exact_decision`, `recording_off_has_no_diagnostic`, `telemetry_can_change_trace_not_verdict` | Semantic decision invariant under all recording values; diagnostic may vary |
| G05 | `historical_policy_distinction`, `flag_selection_counterexample`, `flag_selection_not_noninterfering` | Constructive counterexample to telemetry-selected semantics; historical policy distinction remains visible |

The fixture representing a captured equality with value true gives
`doesNotHold` under the modeled legacy witness and `holds` under the
corrected policy. The intentionally faulty `flagSelected` runner returns
these two different verdicts for identical site and normalized guard inputs
when only its recording flag changes. This is a counterexample *in the
model*, not an observed split of an operating network.

### Verification

From the repository root, using the pinned toolchain:

```sh
lean --version
lean formal/Guard.lean
```

The source contains twenty theorem declarations and a separate
`#print axioms` command for each. Successful compilation and all printed
axiom dependencies are release evidence; source text alone is not. See CI
for a checked build at the exact revision.

### Refinement boundary

| Surface | Relationship to this model |
| --- | --- |
| Reference JavaScript evaluator | Shared outcome vocabulary and corresponding bounded examples; no proof of full evaluator refinement |
| Upstream source and runtime reports | Version-pinned independent observations; not formal premises or proof of deployed behavior |
| Multi-node agreement, replay, charging, storage and state roots | Explicitly out of scope until runtime adapters and state-transition evidence exist |
| Parser/binder substitution, full value semantics, sealed forms and concurrency | Outside the normalized algebra; no universal conformance claim |

A later refinement should define the expression-to-normalized-input
relation, make the capture environment and resource budgets explicit, and
show independently reproduced observations for each implementation. No
claim of equivalence or implementation superiority follows from these laws
alone.

## Complete formal gate

From the repository root, with the pinned toolchain on PATH:

```sh
(cd formal && lake build)
python3 tools/formal-axiom-audit.py
node tools/export-docket.mjs --check
```

The audit runs the unchanged guard source and requires all twenty named proof
reports; it independently prints every public theorem declared in the Verity
modules, requires the original twelve modular theorem names, and rejects
unexpected axiom dependencies outside the standard kernel whitelist. The
projection check remains separate. Neither the audit nor projection proves
JavaScript-to-Lean refinement or fresh native runtime execution.
