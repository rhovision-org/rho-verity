import Verity.View

/-!
# The current docket

This is the only place a claim, obligation or observation is entered. Counts
are checked by tests against the files they summarise; the browser receives
only the projected view.
-/

namespace Verity

def count22 : Count :=
  { procedure := "matcher-fragment/v1 compared with rholo rchain-corpus"
    procedureVersion := "13ba01a91318642f3654a16e66c6b4976f37c441"
    cls := .referenceComputed
    scopeId := "rholo-match/13ba01a"
    inclusion := "every row in spec/conformance/match.tsv; no row excluded"
    agreeing := 22
    observed := 22
    total := 22
    valid := by decide }

def count12 : Count :=
  { procedure := "common-subset stdout baseline"
    procedureVersion := "rholo 54bcb4c; f1r3fly 49961f4"
    cls := .repositoryExecution
    scopeId := "runtime-baseline/v1"
    inclusion := "all rows in runtime/corpus.json with both engine receipts"
    agreeing := 12
    observed := 12
    total := 12
    valid := by decide }

def referenceClaim : Claim :=
  { id := "reference-decisions"
    statement :=
      "The bounded fragment has one verdict for every pattern and value, and a refusal is not a negative match."
    scopeId := "fragment/v1"
    scope :=
      "Linear structural patterns over integers, strings, nil, tuples, lists, sets and maps; no evaluation of Rholang expressions, charging or network state."
    assumptions :=
      ["Patterns and values are structured inputs, not parsed from arbitrary source.",
       "A name may bind once. A pattern binding a name twice is refused before a value is inspected."]
    limitations :=
      ["The Lean specification is relational. Agreement with the JavaScript matcher is tested on a finite suite, not proved as a refinement."]
    workbench := some "matcher"
    obligations :=
      [ { id := "total"
          condition := "Every pattern and value has exactly one of the three verdicts."
          scopeId := "fragment/v1"
          accepts := [.machineChecked]
          evidence :=
            [ { id := "decides-total"
                cls := .machineChecked
                procedure := "Verity.Decision.decides_total"
                procedureVersion := "leanprover/lean4:v4.12.0"
                scopeId := "fragment/v1"
                outcome := .confirms
                result := "Totality and uniqueness are proved for the relational specification."
                note := "The theorems also distinguish refused patterns from negative matches."
                count := none } ] }
        , { id := "implementation"
            condition := "The JavaScript matcher implements the specified verdicts on the admitted suite."
            scopeId := "fragment/v1"
            accepts := [.referenceComputed]
            evidence :=
              [ { id := "matcher-suite"
                  cls := .referenceComputed
                  procedure := "node --test test/matcher.test.mjs"
                  procedureVersion := "matcher-fragment/v1"
                  scopeId := "fragment/v1"
                  outcome := .confirms
                  result := "The finite suite passes, including rejected patterns and the imported rholo rows."
                  note := "This is a test result about the implementation, not a theorem that the implementation equals the specification on all inputs."
                  count := none } ] } ] }

def rholoClaim : Claim :=
  { id := "rholo-matcher"
    statement :=
      "The bounded matcher reproduces every verdict in rholo's checked spatial-matching table at the pinned revision."
    scopeId := "rholo-match/13ba01a"
    scope :=
      "The 22 rows of rholo spec/conformance/match.tsv at commit 13ba01a91318642f3654a16e66c6b4976f37c441, translated into the bounded fragment."
    assumptions :=
      ["The source table is emitted by rholo's Lean model and consumed by its Rust tests.",
       "The translation is a reviewed parser restricted to the notation occurring in this table."]
    limitations :=
      ["This compares two models on one table. It is not an execution of the rholo node and says nothing about guard evaluation, charging or protocols."]
    workbench := none
    obligations :=
      [ { id := "translation"
          condition := "Every source row has a translation inside the fragment."
          scopeId := "rholo-match/13ba01a"
          accepts := [.repositoryExecution]
          evidence :=
            [ { id := "row-translation"
                cls := .repositoryExecution
                procedure := "src/rholo-translate.mjs"
                procedureVersion := "13ba01a91318642f3654a16e66c6b4976f37c441"
                scopeId := "rholo-match/13ba01a"
                outcome := .confirms
                result := "All 22 rows parse; no row was excluded."
                note := "An unfamiliar notation would be refused rather than approximated."
                count := none } ] }
        , { id := "verdicts"
            condition := "The matcher agrees with the imported verdict on every translated row."
            scopeId := "rholo-match/13ba01a"
            accepts := [.referenceComputed]
            evidence :=
              [ { id := "row-agreement"
                  cls := .referenceComputed
                  procedure := "matcher-fragment/v1 compared with imported conformance verdicts"
                  procedureVersion := "13ba01a91318642f3654a16e66c6b4976f37c441"
                  scopeId := "rholo-match/13ba01a"
                  outcome := .confirms
                  result := "22 of 22 rows agree; the table remains the source of the expected verdicts."
                  note := "The comparison keeps the imported verdict and the local result separate, so a disagreement would remain inspectable."
                  count := some count22 } ] } ] }

def runtimeClaim : Claim :=
  { id := "runtime-baseline"
    statement :=
      "The two pinned runtimes produced the same scoped stdout disposition on each of the twelve common-subset programs."
    scopeId := "runtime-baseline/v1"
    scope :=
      "Twelve closed plain-Rholang programs in separate local processes, compared on completion and exact output markers only."
    assumptions :=
      ["rholo at 54bcb4c and F1R3FLY at 49961f4 ran the same program bytes in isolated environments.",
       "A disposition is the observed completion and marker set, not the language's full semantics."]
    limitations :=
      ["No native where guard, state root, cost, message consumption or network behaviour is covered."]
    workbench := none
    obligations :=
      [ { id := "agreement"
          condition := "Every paired execution has the same admissible disposition."
          scopeId := "runtime-baseline/v1"
          accepts := [.repositoryExecution]
          evidence :=
            [ { id := "baseline-comparison"
                cls := .repositoryExecution
                procedure := "local runtime baseline"
                procedureVersion := "rholo 54bcb4c; f1r3fly 49961f4"
                scopeId := "runtime-baseline/v1"
                outcome := .confirms
                result := "12 of 12 paired rows agree; 24 executions were observed."
                note := "Raw outputs and startup failures are retained in evidence/runtime-baseline; failed startups are not counted as semantic differences."
                count := some count12 } ] } ] }

def captureClaim : Claim :=
  { id := "captured-receive"
    statement :=
      "A captured equality on a guarded receive produces the expected consumption marker on the native execution paths."
    scopeId := "captured-receive/reported"
    scope :=
      "The guard study's native master and canary paths as reported publicly. Raw observations are withheld."
    assumptions :=
      ["The published digest record commits to the inputs and outcome categories; it does not publish the generated programs or logs."]
    limitations :=
      ["A missing marker is not evidence that consumption did not occur. The record establishes what was reported, not a fresh execution."]
    workbench := none
    obligations :=
      [ { id := "native-observation"
          condition := "A locally observed execution on a named native path produces the marker."
          scopeId := "captured-receive/reported"
          accepts := [.repositoryExecution]
          evidence :=
            [ { id := "captured-receive-report"
                cls := .upstreamReport
                procedure := "reported guard study, native paths"
                procedureVersion := "public digest record v2"
                scopeId := "captured-receive/reported"
                outcome := .inconclusive
                result := "The original captured receive remains inconclusive on both native paths."
                note := "This is a report with withheld bytes. It is not the repository execution the condition requires."
                count := none } ] } ] }

def trackClaim : Claim :=
  { id := "formal-track-coverage"
    statement :=
      "Each formal track in rholo supplies conformance verdicts for the guarded fragment."
    scopeId := "rholo-tracks/13ba01a"
    scope :=
      "The rholo tree at commit 13ba01a: Lean-emitted tables under spec/conformance and the Coq and CoC developments."
    assumptions :=
      ["A corpus must consist of checked verdicts about a defined judgment, not only definitions, axioms or unrelated tables."]
    limitations :=
      ["The Coq track has definitions and axioms but emits no conformance table.",
       "The CoC layer is formalised in Lean but has no conformance corpus. The typed state-machine table is not substituted for one."]
    workbench := none
    obligations :=
      [ { id := "each-track"
          condition := "A conformance corpus exists for the same bounded judgment on every track considered."
          scopeId := "rholo-tracks/13ba01a"
          accepts := [.importedConformance]
          evidence := [] } ] }

def claims : List Claim :=
  [referenceClaim, rholoClaim, runtimeClaim, captureClaim, trackClaim]

def title : String := "Rho Verity"
def preamble : String :=
  "A bounded record of what is claimed, what would settle it, and what kind of observation is actually offered. Standing is derived from those observations; it is not a rating."

def agentNotes : List AgentNote :=
  [ { id := "read-the-specs"
      heading := "Read the three specifications before changing a result."
      body := "The evidence rules, the tested fragment and the rendering contract each have a normative document and a Lean module. Where prose and Lean differ, Lean is authoritative."
      commands := ["docs/spec/evidence.md", "formal/Verity/Model.lean"] }
  , { id := "change-the-record"
      heading := "Change the record, not the conclusion."
      body := "Claims, observations and counts are entered in Data.lean. Standing, obligation state and the view are derived. Edit the record, rebuild, and regenerate the view; never edit generated/docket.json or add standing text to the browser."
      commands := ["lake build", "node tools/export-docket.mjs"] }
  , { id := "keep-classes"
      heading := "An observation keeps the class of what produced it."
      body := "A report is not an execution, an imported corpus verdict is not a local run, and a reference computation is not a proof about a runtime. Attach evidence only where its class and scope are accepted. Absence leaves a condition open."
      commands := ["corpus/registry.json", "formal/Verity/Model.lean"] }
  , { id := "check-the-work"
      heading := "Leave the projection and the tests in agreement."
      body := "The browser test validates the generated view as a whole, including that changing an input removes a temporary result. CI also rebuilds Lean and refuses a committed view that differs from the projection."
      commands := ["node --test test/*.test.mjs", "node test/docket-browser.mjs", "node tools/export-docket.mjs --check"] }
  ]

end Verity
