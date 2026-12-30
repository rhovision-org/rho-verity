# Architecture

## Design goals

Rho Verity makes the smallest useful evidence-bearing unit a case: an explicit expression, inputs, a reference decision, and separately attributable observations. It is a dependency-free laboratory surface intended to remain inspectable, portable and reproducible.

Keep semantic decision, observation, provenance, presentation and formal proof distinct.

## Component map

```mermaid
flowchart TB
    C["Case registry\nfinite AST + environment + reference expectation"]
    R["Bounded reference evaluator\nthree-way typed decision"]
    U["Upstream observation register\nsource + revision + reported result"]
    A["Audit surface\ncase-level results"]
    L["Lean model\nabstract decision algebra"]
    W["Browser atlas\nfilter, inspect, edit, evaluate"]
    C --> R --> A --> W
    C --> U --> A
    L -. "stated propositions, not refinement" .-> A
    F["Isolated common-subset runtime adapters"] -. "fresh observed records" .-> A
```

| Component | Responsibility |
|---|---|
| `src/core.mjs` | Pure bounded model evaluator and case assessment; no dynamic source execution or network access |
| `src/cases.mjs` | Case records and labeled upstream observations |
| `index.html`, `src/ui.mjs`, `assets/` | Static browser presentation and local expression evaluation |
| `formal/` | Version-pinned Lean decision model and proof statements |
| `test/` | Reference layer tests, including adversarial inputs and negative cases |
| `evidence/` | Attributable external observations and scope notes |
| `.github/workflows/` | Reproducible checks for the exact submitted revision, when configured |

## Reference interface

The core exports `evaluateGuard(expression, env, opts)` and `assessCase(caseRecord)`. The first takes bounded structured input rather than source code, and returns a typed result with a reason. The second runs the case's declared reference expectation against the local model.

The seed grammar includes literal, variable, equality, collection and membership/concatenation expressions, with explicit undecided treatment of unsupported or out-of-scope input. Refer to the implementation and tests for the exact admitted grammar and finite resource limits.

The API's decision surface uses three kinds: `holds`, `does-not-hold`, `undecided`. Its reasons describe the local model's result; they are not statements attributed retrospectively to an upstream interpreter.

## Case record

A case includes an identifier, descriptive metadata, an expression, an environment, site, protocol and expected reference kind. An observation separately records the runtime, revision, kind, provenance, source and explanatory note.

```json
{
  "id": "illustrative-equality",
  "title": "Equal integers",
  "description": "A model-only illustrative case",
  "expression": {
    "op": "eq",
    "left": {"op": "lit", "value": 2},
    "right": {"op": "lit", "value": 2}
  },
  "env": {},
  "site": "match",
  "protocol": "reference",
  "expected": "holds",
  "observations": []
}
```

This example explains the schema; it is not an assertion that any upstream runtime has executed this record. The repository's case registry is authoritative for the included fixtures.

An empty observation list means no upstream observation attached, not failure and not agreement.

## Trust boundaries

1. **Input boundary:** structured input is parsed as data; the model refuses unsupported expressions, not arbitrary scripts. Evaluation is bounded.
2. **Model boundary:** the reference result is specific to the case, environment, site and implemented reference semantics. There is no implicit runtime equivalence.
3. **Provenance boundary:** upstream observations remain attributed reports. Source links are references, not executable inputs.
4. **Formal boundary:** Lean propositions are checked against Lean definitions and hypotheses. Neither model coverage nor runtime refinement is automatically established.
5. **Presentation boundary:** UI labels preserve evidence category. Rendering cannot turn a report into an executed experiment.
6. **Execution boundary:** the baseline runs source-pinned offline adapters in disposable hosted environments, never live networks. The scoped guard study used the same isolation principle, with different pinned execution paths. Its public digest-only verifier is explicitly separate from the withheld historical observation bytes. Future extension-specific adapters must preserve the same boundary.

## Adapter contract

An adapter should provide a separately versioned manifest of runtime/build identity, protocol-selection mechanism, configuration, local command, fixture translation, admissible inputs and observed output schema. Every execution should emit raw observations and provenance before normalization.

The reference evaluator remains independent from the production adapters. This prevents a runtime's result from silently becoming the definition of correctness. If the reference itself is challenged, version it and add a disconfirming fixture rather than editing case history.

A later refinement map may connect Lean definitions to an implementation, but that map is a new proof obligation. Keep it visible.

## Disclosed guard-study layer

The original guard fixtures and exact target manifest live in [guards/](../guards/). The [public digest record](../evidence/guard-digests.json) preserves bounded outcome categories and source commitments without publishing generated compiler programs or raw logs. The standalone [verifier](../tools/public-export-verify.mjs) checks the available bytes and disclosed relationships only. It cannot authenticate withheld evidence or establish runtime behavior from those hashes. See the [reproduction boundary](public-export-method.md).


## Evidence docket

Explore remains the laboratory interface for original cases, runtime comparisons,
and the historical guard-study record. Evidence is a separate route served by
`evidence.html`; it displays claims, obligations and observations through one
Lean-derived record.

```text
formal/Verity/Data.lean                 record of claims and observations
        ├─ Model.lean                   derives obligation state and standing
        ├─ Decision.lean                specifies the bounded matcher
        └─ View.lean                    projects the record to a view
                 │
        Export.lean → generated/docket.json
                                │
        docket.mjs              validates the whole view
        docket-render.mjs       maps view constructors to elements
        experiment.mjs          temporary evaluator, outside the record
```

The original guard reference API and `formal/Guard.lean` are separate from the
structural matcher. A finite matcher comparison is not a guard-runtime proof.
The original case registry remains authoritative for reference-code fixtures,
and raw baseline receipts / historical digest records retain their existing
provenance. The docket does not silently rewrite them.

An imported table in `corpus/rholo/` pins the source bytes and licence.
`src/rholo-translate.mjs` only admits the notation present in that table, while
the imported expected verdict remains distinct from each local comparison.
See [corpus provenance](corpus.md).

Only the Lean record supplies docket claim standing and the browser refuses a
malformed export as a whole. No temporary result creates a recorded
observation. A historical digest-only report is not a fresh repository
execution and cannot settle an obligation requiring independently inspectable
runtime bytes. The two routes have independent browser checks and shared
provenance constraints.

The normative boundaries are specified in [evidence](spec/evidence.md),
[decision](spec/decision.md), and [rendering](spec/rendering.md).
