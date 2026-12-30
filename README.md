# Rho Verity

![Rho Verity — semantic conformance laboratory](docs/verity-hero.svg)

**A source-pinned semantic conformance laboratory for concurrent systems.**

Rho Verity began as an independent research project by [Aria Fani](https://github.com/aixaria0), inspired by [Patrick Mockridge’s evidence-first challenge to Rholang lineage claims](https://github.com/F1R3FLY-io/f1r3lang/issues/2). It has since evolved into a collaborative RhoVision laboratory, with Patrick’s [Lean-backed evidence docket](https://github.com/rhovision-org/rho-verity/pull/1) building on the original work. Contributions are recorded in the repository history.

[**Explore the laboratory**](https://rhovision-org.github.io/rho-verity/) · [**Evidence docket**](https://rhovision-org.github.io/rho-verity/evidence.html) · [Original project](https://github.com/aixaria0/rho-verity) · [Apache-2.0](LICENSE)

[![Reference evidence](https://github.com/rhovision-org/rho-verity/actions/workflows/evidence.yml/badge.svg)](https://github.com/rhovision-org/rho-verity/actions/workflows/evidence.yml) [![Formal evidence](https://github.com/rhovision-org/rho-verity/actions/workflows/formal.yml/badge.svg)](https://github.com/rhovision-org/rho-verity/actions/workflows/formal.yml) [![Docket tests](https://github.com/rhovision-org/rho-verity/actions/workflows/docket.yml/badge.svg)](https://github.com/rhovision-org/rho-verity/actions/workflows/docket.yml)

A common language name does not establish common semantics. A finite test is not a universal proof, and absent evidence is not a negative result. Rho Verity separates those distinctions into inspectable cases and proof obligations: what a guard should decide, what was reported, what was executed, what a formal specification establishes, and what remains unresolved.

## Two ways to explore

| Surface | Purpose |
|---|---|
| [Explore](https://rhovision-org.github.io/rho-verity/) | Visual guard atlas, bounded reference evaluator, upstream observations, pinned runtime comparison and historical guard study. |
| [Evidence](https://rhovision-org.github.io/rho-verity/evidence.html) | Lean-derived docket: claims, scope, obligations, observations, limitations and a bounded structural matcher workbench. |

The browser runs locally without a backend, account or external runtime dependency. Interactive evaluation is temporary and does not modify the recorded evidence.

## Evidence at a glance

| Evidence set | Scope and boundary |
|---|---|
| Reference guard corpus | 30 finite model cases and seven source-linked upstream observations; distinct from live runtime executions. |
| Common-language baseline | 24 executions of 12 paired plain-Rholang programs, each on Rholo and F1R3FLY; matching scoped output on all 12 pairs. Public receipts and raw outputs are available. |
| Historical guard comparison | 49 executions recorded across primary and residual studies; the published digest-only record exposes outcomes and commitments, not the underlying generated programs or logs. |
| Imported matcher corpus | All 22 rows from a pinned Rholo spatial-matching table translate into the bounded matcher fragment and agree on this finite table. This is model comparison, not 22 Rholo execution receipts. |
| Formal models | Original guard decision laws and the evidence, matcher and view specifications checked in Lean. No general implementation-refinement theorem or production certification is claimed. |

The 73 historical program executions are a census of the four experimental studies (24 + 31 + 12 + 6), **not a passing test count**. Imported conformance rows, reference cases, proof declarations, failed startups, non-executed refusals and later replay classifications are not new runtime executions.

### What the comparative study establishes

The common-language baseline pins Rholo `54bcb4c` and F1R3FLY `49961f4`. Each ran the identical 12 closed programs in isolated local processes. Agreement is restricted to the recorded completion and stdout markers; native guard syntax, cost, message consumption, network behavior and state roots are outside that baseline.

The primary guard study used eleven original fixtures and three paths (native master, native canary, translated path). Eight cases matched in all three paths. Two boundary probes followed alternative branches on the native paths while the translator issued named refusals. The original captured-receive fixture remained inconclusive on both native paths and produced the expected marker on the translated path.

Subsequent exploratory and strict historical studies ran 12 more native executions; a separately collected prospective study ran six matched-control executions. In that prospective record, both pinned native paths report remaining nonpersistent sends (66 and 67) on one private channel under captured equality, with no completion marker. The literal equality and no-consumer controls narrow the reported observation, but the withheld raw bytes prevent independent public authentication of those executions.

**A commitment is not a witness.** The native captured-receive claim remains open pending admissible independently inspectable execution evidence. The translated and native paths are not the same execution mechanism. These findings are not a universal ranking or proof of a production defect.

[Baseline receipts](evidence/runtime-baseline/) · [Exact runtime workflow](https://github.com/aixaria0/rho-verity/actions/runs/52651807371) · [Runtime methodology and pins](runtime/README.md) · [Guard targets](guards/targets.json) · [Digest record](evidence/guard-digests.json) · [Reproduction procedure](docs/public-export-method.md)

## Formal boundaries

| Layer | Checked scope |
|---|---|
| [Guard decision laws](formal/Guard.lean) | Abstract normalized decisions, fail-closed policy and telemetry noninterference; no production-interpreter refinement claim. |
| [Evidence specification](docs/spec/evidence.md) and `formal/Verity/Model.lean` | Accepted evidence class and exact scope constrain obligation settlement; standing is derived before projection. |
| [Decision specification](docs/spec/decision.md) and `formal/Verity/Decision.lean` | Bounded structural-pattern relation, unique verdicts, refusal distinct from non-match. Local finite comparison tests are not an implementation refinement proof. |
| [Rendering specification](docs/spec/rendering.md) and `formal/Verity/View.lean` | Derived standing, obligations and observations preserved by projection. The browser validates and interprets the committed export; Lean does not certify CSS or pixels. |

The imported Rholo table is pinned to [`13ba01a91318642f3654a16e66c6b4976f37c441`](https://github.com/rhovision-org/rholo/blob/13ba01a91318642f3654a16e66c6b4976f37c441/spec/conformance/match.tsv), with its licence and byte digest. Imported and newly computed verdicts are never merged. The absent Coq and CoC conformance corpora remain explicitly open. See [corpus provenance](docs/corpus.md).

## Run and verify

Requirements: Node 22 or later; the formal checks also require Lean as pinned by [formal/lean-toolchain](formal/lean-toolchain).

```sh
npm test
npm run audit
npm run audit -- --out evidence/reference-run.json
npm run verify -- evidence/reference-run.json
npm run verify:guard-digests
npm run serve
```

Open [http://127.0.0.1:8889](http://127.0.0.1:8889) for Explore and [http://127.0.0.1:8889/evidence.html](http://127.0.0.1:8889/evidence.html) for the docket. The server binds to loopback. Reference receipts reproduce the finite model; the digest verifier checks disclosed content and original/replay relationships only.

```sh
(cd formal && lake build)
npm run export:docket
npm run verify:docket
```

The docket is generated from Lean, not maintained as a separate list of standing judgments. See [formal guidance](formal/README.md) for the current proof-check procedure.

### SDK

```js
import { evaluateGuard } from "./src/core.mjs";

const decision = evaluateGuard({
  op: "eq",
  left: { op: "lit", value: 42 },
  right: { op: "lit", value: 42 }
});
console.log(decision);
```

The stable reference surface includes `evaluateGuard(expression, env, opts)`, `assessCase(caseRecord)`, `REFERENCE_LIMITS` and the [case registry](src/cases.mjs). Results are `holds`, `does-not-hold` or `undecided`; inputs are bounded structured data, not arbitrary executable source.

## Research and provenance

- [Methodology](docs/methodology.md), [architecture](docs/architecture.md), [corpus](docs/corpus.md) and [roadmap](docs/roadmap.md).
- [Source trail](evidence/upstream.md): upstream reports, active-protocol selection, historical compatibility, and the first guard observations.
- [Independently reviewed public export](https://github.com/aixaria0/rho-verity/commit/b167b15b61bbe9b19db0e40edb0983da9841e27b): the reviewed archive SHA-256 is `965c6be85a277d21f69e6dbb18f209035cfccade551a5a78d6ecdc6a33d7af3b`. It identifies that archive, not current repository contents, and external review does not independently reproduce withheld executions.
- [Citation](CITATION.cff) and [contributing](CONTRIBUTING.md).

## Acknowledgments and scope

Special thanks to [Patrick Mockridge](https://github.com/PatrickMockridge), Rholo mentor and engineering colleague, for his [evidence-first challenge to the f1r3lang lineage claim](https://github.com/F1R3FLY-io/f1r3lang/issues/2), which helped motivate the comparative guard study, and for the [evidence docket contribution](https://github.com/rhovision-org/rho-verity/pull/1). The captured-receive concern was surfaced through Jim Whitescarver's translator work, documented in [f1r3node-rust #1540](https://github.com/F1R3FLY-io/f1r3node-rust/issues/1540). These acknowledgments preserve provenance without implying endorsement.

Rho Verity is a bounded research preview, not a complete calculus, production interpreter, live-network audit or benchmarking endorsement. No implementation is declared superior. Full native guard conformance, broad translator coverage, runtime refinement and production protocol verification remain separate obligations. See [LICENSE](LICENSE) for permitted use; third-party corpus rights remain with their respective owners.
