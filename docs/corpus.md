# Corpus provenance

`corpus/registry.json` is the list of sources considered. Each entry records
its status, so a source that was considered and could not be used remains
visible.

The used source is `rholo-match`: the 22 rows of
`spec/conformance/match.tsv` from rholo at commit
`13ba01a91318642f3654a16e66c6b4976f37c441`. The bytes and licence are under
`corpus/rholo/13ba01a/`, and the registry carries the SHA-256 of the file.

rholo generates that table from its Lean model and checks its Rust consumer
against it. The rows are therefore imported conformance verdicts. Rho Verity
translates each row with `src/rholo-translate.mjs`, which accepts only the
notation present in the table, and evaluates it with `src/matcher.mjs`. The
two verdicts are compared rather than merged. The comparison says two models
agree on one table; it says nothing about a node execution.

Two other sources are recorded as absent:

- **Coq.** `spec/coq` contains definitions and axioms, not an emitted
  conformance corpus.
- **CoC.** The layer is formalised in Lean but has no separate corpus. The
  `typed` state-machine table is not a CoC judgment and is not substituted for
  one.

`spec/conformance/closed.tsv` is present but not admitted: closedness is an
admission judgment, and the current fragment takes structured values directly.
It is recorded as a premise source, not as a matcher result.

Changing the pinned commit requires a new extract and a new review of the
translation. Editing a row locally is not an update; the hash check rejects it.
