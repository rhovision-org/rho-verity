# Rho Verity

**An evidence docket for bounded semantic decisions in Rholang-family systems.**

Rho Verity records claims about a small, precisely described fragment, the
conditions that would settle each claim, and observations of declared kinds. It
displays standing derived from those observations and nothing stronger.

[Open the docket](https://rhovision-org.github.io/rho-verity/) · [Evidence
specification](docs/spec/evidence.md) · [Decision
specification](docs/spec/decision.md) · [Rendering
specification](docs/spec/rendering.md) · [Instructions for agents](AGENTS.md) · [Apache-2.0](LICENSE)

The initial project by Aria Fani, developed with contributions recorded in the
repository history. It includes an acknowledgment of Patrick Mockridge's
evidence-first challenge to lineage claims and of the upstream reports from
which its guard study began. No implementation is declared superior here, and
a bounded agreement is not a general correctness verdict.

## What is in the record

Five claims are currently shown. Their standing is computed; it is not a
rating.

- **The bounded fragment is decidable and distinguishes refusal from
  non-matching.** The relational specification is machine-checked in Lean. The
  JavaScript matcher is tested against it on a finite suite; no refinement
  theorem is claimed.
- **The matcher reproduces rholo's checked spatial-matching table at a pinned
  revision.** All 22 rows of rholo's `spec/conformance/match.tsv` translate
  into the fragment and agree with the local matcher. This compares two models
  on one table, not a rholo node execution.
- **Two runtimes agree on twelve closed plain-Rholang controls.** The recorded
  baseline observed the same scoped stdout disposition on 12 of 12 paired
  programs. No guard, cost, state-root or network behaviour is included.
- **The captured receive was observed on a native path.** This remains open:
  the available account is an upstream report with withheld bytes, while the
  obligation requires a repository execution.
- **Every rholo formal track supplies conformance verdicts.** This also remains
  open. The Coq track has definitions and axioms but no conformance table, and
  the CoC layer has no separate corpus. Those gaps are recorded, not filled.

## Specifications and how they are enforced

`docs/spec/` states the rules in prose. Their machine-checked core is in
`formal/Verity/`.

| Part | Authority | What is checked |
|---|---|---|
| Claims, classes, standing, counts | `Model.lean` | A settled obligation needs an accepted confirming observation in scope; a claim is established only when every obligation is settled; inconclusive observations leave a condition open. |
| The fragment | `Decision.lean` | Exhaustive and unique verdicts; a refused pattern is never a negative match. |
| What the page receives | `View.lean` | Standing is derived before projection, every obligation remains, and observations keep class, scope and outcome. |
| The page | `docket.mjs`, browser tests | The generated view is validated as a whole; malformed views are refused. |

The Lean projection emits `generated/docket.json`. The browser interprets it and
holds no claim text, totals or standing rules. Lean proves properties of the
view it produces, not CSS, pixels or assistive-technology behaviour.

## Corpus provenance

The imported table is stored under `corpus/rholo/13ba01a/` with its rholo
licence and a registry entry naming the commit, source path and byte hash.
`src/rholo-translate.mjs` accepts only the notation present in that table.
Unfamiliar rows are refused. The imported verdict and the local result are kept
separate, so a disagreement would remain visible rather than being absorbed
into the reference.

The registry also records the sources that do **not** supply a conformance
corpus. The Coq development and the CoC layer are listed as absent with their
reasons. Definitions, axioms and the unrelated `typed` state-machine table are
not presented as matcher coverage.

## Run it

Requirements: Node 22 or later. Building the Lean specification additionally
requires the toolchain pinned in `formal/lean-toolchain`.

```sh
npm test                 # corpus, view and specification checks
npm run serve            # http://127.0.0.1:8889
npm run export:docket    # regenerate generated/docket.json from Lean
npm run verify:docket    # fail if the committed view differs from Lean
```

The workbench on the fragment claim evaluates two inputs locally. Its result is
temporary, is not added to the record and is removed when either input changes.
