# Architecture

The record is the authority. The page is a projection of it.

```text
formal/Verity/Data.lean                 claims, obligations, observations
        │
        ├─ Model.lean                   derives obligation state and claim standing
        ├─ Decision.lean                specifies the bounded fragment
        └─ View.lean                    projects the record to a view
                 │
        Export.lean → generated/docket.json
                                │
        docket.mjs              validates the whole view
        docket-render.mjs       maps view constructors to elements
        experiment.mjs          temporary evaluator, outside the record
```

## Boundaries

- **Record.** Only `Data.lean` enters claims and observations. Standing,
  obligation state and count validity are not writable fields of the view.
- **Specification.** `Decision.lean` is relational. The JavaScript matcher in
  `src/matcher.mjs` is compared with it by finite tests. There is no refinement
  proof.
- **Import.** `corpus/rholo/` holds a byte-pinned table and its licence.
  `src/rholo-translate.mjs` accepts only its notation. The imported verdict
  remains imported; the local result is a separate comparison.
- **View.** The export carries labels and derived states so the client has no
  vocabulary or standing rules. `docket.mjs` refuses a malformed view as a
  whole.
- **Browser.** The renderer has no aggregation, thresholds or claim text. Its
  temporary workbench result is never inserted into the view.

The visual grammar and the permitted content of each part are specified in
[`spec/rendering.md`](spec/rendering.md). Claims and evidence are specified in
[`spec/evidence.md`](spec/evidence.md); the tested fragment in
[`spec/decision.md`](spec/decision.md).
