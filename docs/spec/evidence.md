# Specification: claims and evidence

Normative companion to `formal/Verity/Model.lean`. Where this prose and the
Lean definitions differ, the Lean definitions are the specification.

## Objects

A **claim** is a proposition with a scope and stated assumptions. It has an
identifier, obligations and optional limitations. Limitations describe what
the claim does not cover; they are not evidence.

An **obligation** is a condition that must hold for the claim to be
established. It names the scope in which it applies and the evidence classes
that can settle it. An obligation with no evidence is open, not false.

An **observation** is one result produced by a named procedure at a stated
version, in one scope. It records:

- its evidence class;
- the procedure and version;
- the result in words;
- its bearing on the obligation: confirms, contradicts or inconclusive;
- optionally, a count.

The bearing is relative to one obligation. It is not a property of the
procedure in general. An inconclusive observation is an observation: the
procedure ran and did not settle the condition. An **absence** is not an
observation at all and is represented by an obligation with no evidence.

## Evidence classes

| Identifier | Meaning |
|---|---|
| `machine-checked` | A proposition checked against stated definitions and hypotheses by a proof assistant. |
| `reference-computed` | A result of the repository's declared reference computation or its comparison with an imported verdict. |
| `repository-execution` | A result of running a pinned program, test or comparison in this repository. |
| `upstream-report` | A result reported by a named upstream source, without a fresh execution here. |
| `historical-digest-only` | An observation from Rho Verity’s historical guard study disclosed by outcomes and digest commitments, without publicly inspectable raw execution bytes. It cannot settle an obligation requiring fresh, independently inspectable repository execution. |
| `imported-conformance` | A verdict emitted by another project's checked conformance corpus at a pinned revision. |

Classes are origins, not a ranking. A machine-checked result about an abstract
model is not stronger evidence for a runtime claim than an execution of that
runtime. The classes are therefore never ordered.

## Rules

1. **Exact acceptance.** An obligation is satisfied only by a confirming
   observation whose class is explicitly accepted by that obligation and whose
   scope equals the obligation's scope. Being relevant is not acceptance.
2. **No promotion.** Citing an observation does not change its class. A
   conclusion does not acquire the class of a stronger-looking observation
   among its premises. If a conclusion rests on several kinds, the record lists
   them separately.
3. **Contradiction is not absence.** An obligation is contradicted by an
   accepted observation with bearing `contradicts`. A missing observation
   leaves it open. An inconclusive accepted observation also leaves it open.
4. **Derived standing.** Claim standing is computed, never entered:
   - established: every obligation is satisfied and none is contradicted;
   - refuted: at least one obligation is contradicted;
   - open: otherwise;
   - not applicable: the claim has no obligations.
   Contradiction takes precedence over satisfaction.
5. **Counts.** A count is part of one observation and carries one procedure,
   one version, one class, one scope and one inclusion rule. It records the
   agreeing, observed and total rows, with
   `agreeing ≤ observed ≤ total`. Counts from different observations are never
   added. A total is the declared population, not an estimate of unknown rows.
6. **Temporary results.** Inputs evaluated interactively are not observations.
   They acquire no identifier in the record, contribute to no count and can
   settle no obligation.

## What is checked

`Model.lean` proves that a satisfied obligation has an accepted confirming
observation in its own scope; that an established claim has no empty
obligation list and every obligation settled; that without a contradicting
observation an obligation is not refuted; and that inconclusive observations
leave an obligation open. These are properties of the record and its derived
standing. They do not establish any proposition about a runtime or that a
procedure is correctly implemented.
