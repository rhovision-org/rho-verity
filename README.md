# Rho Verity

![Rho Verity — semantic conformance laboratory](docs/verity-hero.svg)

**A semantic conformance laboratory for concurrent systems.**

[**Launch Rho Verity**](https://rhovision-org.github.io/rho-verity/) · [Original project](https://github.com/aixaria0/rho-verity) · [Reference evidence](https://github.com/rhovision-org/rho-verity/actions/workflows/evidence.yml) · [Formal evidence](https://github.com/rhovision-org/rho-verity/actions/workflows/formal.yml) · [Apache-2.0](LICENSE)

[![Reference evidence](https://github.com/rhovision-org/rho-verity/actions/workflows/evidence.yml/badge.svg)](https://github.com/rhovision-org/rho-verity/actions/workflows/evidence.yml) [![Formal evidence](https://github.com/rhovision-org/rho-verity/actions/workflows/formal.yml/badge.svg)](https://github.com/rhovision-org/rho-verity/actions/workflows/formal.yml)

`REFERENCE MODEL  ·  EVIDENCE ATLAS  ·  FORMAL BOUNDARIES  ·  REPRODUCIBLE AUDIT`

**Created and maintained by [Aria Fani](https://github.com/aixaria0)** — independent systems architect and RhoVision contributor.

**Acknowledgments.** Special thanks to [@PatrickMockridge](https://github.com/PatrickMockridge), a Rholo mentor and engineering colleague, for his public [evidence-first challenge to the f1r3lang lineage claim](https://github.com/F1R3FLY-io/f1r3lang/issues/2). His emphasis on reproducible semantic conformance helped motivate Rho Verity’s comparative guard study. The captured-receive concern itself was surfaced by Jim Whitescarver’s translator work, as documented in [f1r3node-rust #1540](https://github.com/F1R3FLY-io/f1r3node-rust/issues/1540). This acknowledgment recognizes their contributions to the technical questions that Rho Verity independently investigates.

> A shared name is not a shared semantics. A passing test is not a proof of universal correctness. A missing observation is not a negative result.

Rho Verity makes those distinctions executable. It is an independent research and engineering project that turns language-level claims into small, inspectable obligations: what a guard should decide, what a runtime was reported to have done, what was actually executed in this laboratory, and what remains unresolved.

The initial laboratory concentrates on guards in the Rholang-family ecosystem, motivated by documented issues in F1R3FLY and translator comparisons in RhoVision. The same evidentiary rules apply to every implementation, including Rholo. This is not a declaration of one implementation's superiority or of exclusive ownership of a language lineage.

## The problem

In concurrent computation, a guard is not ornamental syntax. Whether a guarded receive or match proceeds affects the observable transition relation. A true condition silently treated as false can change behavior; a runtime flag that controls language semantics instead of merely recording execution can make otherwise comparable executions diverge.

Three questions motivate the project:

1. Can a decision be classified as true, false, or unresolved without collapsing evaluator failure into false?
2. Can execution and replay select a versioned semantic rule independently of telemetry?
3. Can the exact scope of a claim be traced back to the source revision, program, assumptions, and observation that support it?

These questions are especially important when comparing a historical protocol with a corrected one: preserving historical behavior can be a deliberate compatibility requirement, and a semantic change must not silently rewrite that history.

## Explore the laboratory

**Research preview v0.3.0: reference laboratory + scoped guard evidence.** The laboratory includes 30 bounded reference cases, seven source-linked upstream reports, 20 formal decision-law declarations, and a published evidence record covering 73 historical isolated program executions. These are different evidence categories, not an aggregated count of successful tests.

[Explore the guard atlas →](https://rhovision-org.github.io/rho-verity/#guards) · [Inspect the guard evidence →](#guard-evidence-the-captured-receive) · [Verify the disclosed record →](#reproduce-and-verify) · [Explore the formal laws →](formal/README.md)

The static application presents a navigable atlas of guard cases, a bounded reference-model editor, source-linked observations and a separate real-runtime comparison matrix. It runs locally in the browser without a backend, account, or external runtime dependency.

| Surface | Purpose | Evidence boundary |
|---|---|---|
| Reference evaluator | Classify a finite, explicit guard expression | Local JS model, not an upstream interpreter |
| Evidence corpus | Trace expected outcomes and upstream-reported observations | Reported results remain reported |
| Lean formalization | State and check abstract decision invariants | Model-level proof; no production refinement proof |
| Audit CLI | Run the reference corpus and inspect results | Does not contact or certify public nodes |
| Web atlas | Inspect cases and interact with the reference model | Visualization does not promote evidence |
| Runtime baseline | Compare closed plain-Rholang programs at pinned revisions | Public raw receipts; local observation, not node consensus |
| Guard-study digest | Inspect committed case-level outcomes and cross-check disclosed relations | Withheld bytes are not independently authenticated by the public verifier |

### Quick start

Requirements: a current Node.js installation for the local test and audit surface, and a browser. The reference model and static interface have no third-party runtime dependencies. The included loopback server serves only the application files.

```sh
npm test
npm run audit
npm run audit -- --out evidence/reference-run.json
npm run verify -- evidence/reference-run.json
```

The audit emits a deterministic local reference-model receipt. Its verification checks the supplied receipt against the reference case data; it does not independently execute upstream runtimes. Upstream-reported observations retain separate provenance.

To open the local atlas:

```sh
npm run serve
```

Open [http://127.0.0.1:8889](http://127.0.0.1:8889) on the same machine. The loopback binding is intentional: it does not expose a server on the public network.

### SDK

Import the reference evaluator directly as an ES module; no runtime installation or network service is required:

```js
import { evaluateGuard } from "./src/core.mjs";

const decision = evaluateGuard({
  op: "eq",
  left: { op: "lit", value: 42 },
  right: { op: "lit", value: 42 }
});
console.log(decision);
```

The supported API is `evaluateGuard(expression, env, opts)`, `assessCase(caseRecord)` and `REFERENCE_LIMITS` from [src/core.mjs](src/core.mjs), plus the [case registry](src/cases.mjs). Results use `holds`, `does-not-hold` or `undecided`. Inputs are bounded structured expressions, not arbitrary executable code.

For the Lean model, follow the version-pinned toolchain and commands declared in [formal/](formal/). A successful Lean check establishes only the propositions stated there, not the equivalence of the JS evaluator with any production runtime.

## How a claim travels

```mermaid
flowchart LR
    A["Claim + assumptions"] --> B["Versioned case"]
    B --> C["Local reference evaluator"]
    B --> D["Source-pinned upstream reports"]
    B --> E["Formal model"]
    C --> F["Scoped disposition"]
    D --> F
    E --> F
    F --> G["Evidence atlas + audit"]
    H["Independent runtime adapters\ncommon-subset baseline"] --> F
```

A matching result is evidence only for the stated case and observation boundary. A disagreement prompts investigation; an unknown outcome is not counted as either a positive or negative upstream conformance verdict. A reference fixture can pass by correctly returning `undecided`.

## Evidence vocabulary

- **Expected:** the result specified for this bounded reference case.
- **Model-executed:** a result produced by the local reference evaluator.
- **Upstream-reported:** a result reported by a named upstream source, with revision and citation where available. It is not recast as a fresh experiment.
- **Not tested:** no eligible observation recorded for this case and runtime.
- **Formally established:** a named proposition checked by Lean under its stated definitions and hypotheses. It is not automatically a runtime guarantee.

We never equate a report with independently reproduced execution, infer agreement from silence, or treat a green model check as a declaration of release readiness.

## Source trail

The first corpus deliberately includes independently authored, small expressions motivated by a documented engineering thread; it does not redistribute upstream source or claim to originate the defects.

- F1R3FLY [#1451: sealed match guards](https://github.com/F1R3FLY-io/f1r3node-rust/issues/1451) and [#1452: active protocol selection](https://github.com/F1R3FLY-io/f1r3node-rust/issues/1452), opened 21 December 2026.
- F1R3FLY [W-2 decision record at `575e9d9e…`](https://github.com/F1R3FLY-io/f1r3node-rust/blob/575e9d9e98e9786ed273b57335e3a1358b1cdb8c/docs/f1r3lang-ca/decisions/W-2.md), documenting the intentional legacy compatibility choice and temporary configuration-based protocol selector.
- RhoVision [js2rho #30](https://github.com/rhovision-org/js2rho/pull/30), a translator comparison with a stated subset and runtime constraints.
- F1R3FLY [#1540: guard semantics and typed decisions](https://github.com/F1R3FLY-io/f1r3node-rust/issues/1540), with technical discussion and reported concrete results from its maintainers.
- Patrick Mockridge’s [f1r3lang #2: evidence requirements for comparative lineage claims](https://github.com/F1R3FLY-io/f1r3lang/issues/2), which connects the reported guarded-receive failure and protocol-selection concerns to a reproducible conformance methodology.
- Rholo [progress model](https://github.com/rhovision-org/rholo/blob/6154767e60a6083b292256692b8f5b8425745dcb/spec/Rchain/Progress.lean) and [typed state model](https://github.com/rhovision-org/rholo/blob/6154767e60a6083b292256692b8f5b8425745dcb/spec/Rchain/Typed/State.lean), cited for design principles rather than production guard correctness.

See the [upstream evidence register](evidence/upstream.md) and [corpus guide](docs/corpus.md) for case-level distinctions.

## Independently executed runtime baseline

| Pinned runtime | Expected markers observed | Scope |
|---|---:|---|
| Rholo `54bcb4c` | 12 / 12 | Fresh in-memory runtime |
| F1R3FLY master `49961f4` | 12 / 12 | Fresh standalone observer CLI |

**24 independent local executions; 12 scoped agreements, zero differences and zero inconclusive results.** Both executed the identical 12 closed plain-Rholang programs, with independent completion witnesses. This is a common-language control baseline, not a test of native `where` guard semantics or a ranking of implementations.

[Exact workflow](https://github.com/aixaria0/rho-verity/actions/runs/52651807371) · [Durable receipts and raw outputs](evidence/runtime-baseline/) · [Comparison methodology](runtime/README.md)

A historical F1R3FLY source pin could not resolve its locked parser dependency, and our first master run supplied an existing empty store directory, causing startup failure before evaluation. Both are retained as separate trial records, not counted as semantic failures. No upstream source or expectation was modified.

## Guard evidence: the captured receive

![Evidence ledger for the captured receive: public baseline, primary three-path comparison, two historical residual phases and prospective strict-v2 study](docs/verity-evidence.svg)

The finite reference model is not the interesting empirical result by itself. A more discriminating question is whether a captured equality on a guarded receive admits a concrete observation under a fixed local execution path.

### Primary study: eleven original fixtures, three paths

| Observation | Native master | Native canary | Translated path |
|---|---:|---:|---:|
| Eight matching cases | 8 | 8 | 8 |
| Two boundary probes | 2 alternative branches | 2 alternative branches | 2 named refusals |
| Captured receive | Inconclusive | Inconclusive | Expected marker observed |

The primary study records 31 runtime executions and two non-executed translator refusals. The two boundary probes are diagnostic differences, not successful translated runtime tests. The original captured receive remains inconclusive on both native paths; a missing marker alone cannot establish missed consumption.

### Residual study: matched controls

The original exploratory study and stricter historical confirmation each ran three fixtures on both native revisions (12 executions total). Their original classifications and subsequent stricter classifications are preserved separately. The stricter replay is a reclassification of retained historical bytes, not a new experiment.

A separately collected prospective study then ran all three fixtures on each native pin (six executions). Its reported original and replay classifications agree:

| Fixture | Observation on both native pins |
|---|---|
| No-consumer control | The two private sends remain |
| Literal-equality control | Required consumption witness appears |
| Captured-equality target | Both nonpersistent sends, values 66 and 67, remain on the same private channel; no completion marker for the receive |

This narrows the primary uncertainty to a **reported local missed-consumption witness** for the selected captured-receive fixture under both pinned native observer CLI configurations. The translated path had independently produced its expected marker on that original fixture. Those are different execution paths, not a proof of native language parity, a production protocol defect, or a universal ranking.

### Evidence ledger

| Study | Historical executions | What is available here |
|---|---:|---|
| Common-language baseline | 24 | Source pins, raw outputs and receipts |
| Guard comparison | 31 | Original fixtures, outcome records and digest commitments |
| Exploratory residual + historical strict confirmation | 12 | Original fixtures, original/replay dispositions and commitments |
| Prospective strict-v2 | 6 | Matched controls, original/replay dispositions and commitments |
| **Total** | **73** | Distinct historical program executions; not a pass count |

Two named translator refusals are excluded from that execution total. Reference-model evaluations, Lean theorem declarations, build failures, startup failures and replay reclassifications are not counted as new runtime executions.

### Public source identity

| Component | Exact pinned revision |
|---|---|
| F1R3FLY native master | [`49961f44dcf23d65d7510c17d9fd5e75ffbfa149`](https://github.com/F1R3FLY-io/f1r3node-rust/tree/49961f44dcf23d65d7510c17d9fd5e75ffbfa149) |
| F1R3FLY native canary | [`b7294a208bdeef786ddf216c4f9dc4ebb0a4d5d5`](https://github.com/F1R3FLY-io/f1r3node-rust/tree/b7294a208bdeef786ddf216c4f9dc4ebb0a4d5d5) |
| J2rho translator | [`1feffd9060174ec56486213856431e4be74eb36f`](https://github.com/rhovision-org/js2rho/tree/1feffd9060174ec56486213856431e4be74eb36f) |
| Rholo in-memory runtime | [`54bcb4c041f63dd7fbd5042de56acbf610bf3f8d`](https://github.com/rhovision-org/rholo/tree/54bcb4c041f63dd7fbd5042de56acbf610bf3f8d) |

The two native paths use the standalone local observer CLI with default settings, not activated full-node cost protocol. The translated path executes generated plain Rholang, not native `where` syntax. See [target manifest](guards/targets.json) for toolchains and invocation profiles.

## Reproduce and verify

```sh
node tools/public-export-verify.mjs .
```

The standalone verifier checks canonical JSON, all 18 disclosed source-file commitments, role-specific outcomes, original/replay relationships and digest consistency rules in [the public record](evidence/guard-digests.json). See [method and independent reproduction instructions](docs/public-export-method.md) and [original fixture index](guards/corpus.json).

**A commitment is not a witness.** The guard experiment's generated compiler programs and raw historical logs are not distributed. Its digest commitments identify those bytes but cannot independently establish their contents, origin or execution. The public verifier checks precisely the disclosed bytes and relations; independent reproduction requires running the original fixtures against the public pins and collecting new evidence. This distinction is why the raw public baseline and the digest-only guard study remain visibly separate.

The independently reviewed clean evidence export is preserved at [public commit b167b15](https://github.com/aixaria0/rho-verity/commit/b167b15b61bbe9b19db0e40edb0983da9841e27b). The reviewed distribution archive had SHA-256 `965c6be85a277d21f69e6dbb18f209035cfccade551a5a78d6ecdc6a33d7af3b`. This checksum identifies the reviewed archive, not the current evolving repository or a GitHub-generated source ZIP. Review of the export is not independent public reproduction of withheld executions.

No experiment operates a public network or deploys a contract to a live chain.

## Research documents

- [Methodology](docs/methodology.md) — claim taxonomy, equivalence boundaries, falsification protocol and release gates.
- [Architecture](docs/architecture.md) — layers, data contracts, trust boundaries and extension points.
- [Roadmap](docs/roadmap.md) — incremental, evidence-driven completion criteria.
- [Contributing](CONTRIBUTING.md) — how to add cases and corrections without weakening evidence.

## Status and scope

**Scoped research preview, not production certification.** The current repository includes finite reference semantics, formal decision laws, a source-pinned common-language baseline and a digest-only guard comparison record. The twenty formal laws concern normalized decisions and telemetry noninterference under stated definitions; use the pinned Lean toolchain and exact formal CI for checked propositions. The repository is not a complete rho-calculus, a production interpreter, a security audit of a live network, or a benchmarking endorsement. Full native guard-extension conformance, broad translator coverage and production protocol validation remain open. Costs, payer attribution, message consumption, state roots, and historical replay do not become model-certified by appearing in the atlas.

The project is designed for reproducible collaboration; no organization is claimed to endorse it. All observations should be interpreted under their documented assumptions.

## Attribution and rights

Rho Verity is a project created and maintained by Aria Fani. Contributions and source references should preserve their own provenance. See [CITATION.cff](CITATION.cff) for citation metadata and [LICENSE](LICENSE) for permissions applicable to this repository. No third-party source is relicensed by citation or reference.

Questions and reproducible corrections are always more valuable than untestable assurances.
