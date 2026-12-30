/-!
# Rho Verity: a bounded guard-outcome kernel

This file formalizes a *normalized decision model*, not a parser, a blockchain
reducer, a Rholang implementation, a JavaScript refinement proof, or a protocol
upgrade. The legacy capture witness is a deliberately small counterexample
model. It does not characterize all historical executions.
-/

namespace RhoVerity

inductive Reason where
  | absentCapture
  | unsupportedExpression
  | sealedPolicyUnspecified
  deriving DecidableEq, Repr

inductive Decision where
  | holds
  | doesNotHold
  | undecided (reason : Reason)
  deriving DecidableEq, Repr

inductive Site where
  | receive
  | matchCase
  deriving DecidableEq, Repr

/-- Two explicitly chosen policies for the captured-equality *witness only*. -/
inductive CapturePolicy where
  | legacyWitness
  | corrected
  deriving DecidableEq, Repr

/-- Already-normalized inputs. Capture substitution and parsing are outside this model. -/
inductive Guard where
  | known (value : Bool)
  | capturedEquality (value : Bool)
  | absentCapture
  | unsupportedExpression
  | sealed
  deriving DecidableEq, Repr

def fromBool : Bool → Decision
  | true => .holds
  | false => .doesNotHold

def truth : Decision → Option Bool
  | .holds => some true
  | .doesNotHold => some false
  | .undecided _ => none

/-- A holds verdict alone permits consumer eligibility in this abstraction.
    False and undecided are both ineligible, but remain distinct decisions. -/
def eligible : Decision → Bool
  | .holds => true
  | _ => false

/-- Shared normalized guard decision for both sites. Sealed guards are refused
    as undecidable until a separate charging and authorization policy is specified. -/
def decide (policy : CapturePolicy) (_site : Site) : Guard → Decision
  | .known value => fromBool value
  | .capturedEquality value =>
    match policy with
    | .legacyWitness => .doesNotHold
    | .corrected => fromBool value
  | .absentCapture => .undecided .absentCapture
  | .unsupportedExpression => .undecided .unsupportedExpression
  | .sealed => .undecided .sealedPolicyUnspecified

structure Observation where
  decision : Decision
  diagnostic : Option Decision
  deriving DecidableEq, Repr

/-- Telemetry records an outcome, without selecting evaluation semantics. -/
def run (policy : CapturePolicy) (site : Site) (input : Guard)
    (record : Bool) : Observation :=
  let verdict := decide policy site input
  { decision := verdict, diagnostic := if record then some verdict else none }

/-- Deliberately faulty abstraction: a recording switch also selects semantics. -/
def flagSelected (site : Site) (input : Guard) (record : Bool) : Observation :=
  run (if record then .corrected else .legacyWitness) site input record

theorem unknown_is_not_false (reason : Reason) :
    Decision.undecided reason ≠ Decision.doesNotHold := by
  intro h
  cases h

theorem unknown_is_not_true (reason : Reason) :
    Decision.undecided reason ≠ Decision.holds := by
  intro h
  cases h

theorem boolean_roundtrip (value : Bool) :
    truth (fromBool value) = some value := by
  cases value <;> rfl

theorem decision_is_total (d : Decision) :
    d = .holds ∨ d = .doesNotHold ∨ ∃ reason : Reason, d = .undecided reason := by
  cases d with
  | holds => exact Or.inl rfl
  | doesNotHold => exact Or.inr (Or.inl rfl)
  | undecided reason => exact Or.inr (Or.inr ⟨reason, rfl⟩)

theorem no_truth_implies_named_reason (d : Decision) :
    truth d = none ↔ ∃ reason : Reason, d = .undecided reason := by
  cases d <;> simp [truth]

theorem eligible_iff_holds (d : Decision) :
    eligible d = true ↔ d = .holds := by
  cases d <;> simp [eligible]

theorem unknown_and_false_same_gate_distinct_evidence (reason : Reason) :
    eligible (.undecided reason) = eligible .doesNotHold ∧
    truth (.undecided reason) ≠ truth .doesNotHold := by
  exact ⟨rfl, by simp [truth]⟩

/-- Any Boolean-only classifier loses at least one distinction when it maps
    a named undecided result to the same Boolean codomain as the truth values. -/
theorem boolean_classifier_collapses_unknown
    (classify : Decision → Bool)
    (ht : classify .holds = true)
    (hf : classify .doesNotHold = false)
    (reason : Reason) :
    classify (.undecided reason) = classify .holds ∨
    classify (.undecided reason) = classify .doesNotHold := by
  rw [ht, hf]
  cases classify (.undecided reason) <;> simp

theorem absent_capture_is_named (policy : CapturePolicy) (site : Site) :
    decide policy site .absentCapture = .undecided .absentCapture := rfl

theorem unsupported_is_named (policy : CapturePolicy) (site : Site) :
    decide policy site .unsupportedExpression = .undecided .unsupportedExpression := rfl

theorem unspecified_seal_is_named (policy : CapturePolicy) (site : Site) :
    decide policy site .sealed = .undecided .sealedPolicyUnspecified := rfl

theorem shared_site_decision (policy : CapturePolicy) (input : Guard) :
    decide policy .receive input = decide policy .matchCase input := rfl

theorem corrected_capture_truth (site : Site) (value : Bool) :
    truth (decide .corrected site (.capturedEquality value)) = some value :=
  boolean_roundtrip value

theorem fixed_policy_telemetry_noninterference
    (policy : CapturePolicy) (site : Site) (input : Guard)
    (a b : Bool) :
    (run policy site input a).decision = (run policy site input b).decision := rfl

theorem recording_records_exact_decision
    (policy : CapturePolicy) (site : Site) (input : Guard) :
    (run policy site input true).diagnostic = some (run policy site input false).decision := rfl

theorem recording_off_has_no_diagnostic
    (policy : CapturePolicy) (site : Site) (input : Guard) :
    (run policy site input false).diagnostic = none := rfl

theorem telemetry_can_change_trace_not_verdict (policy : CapturePolicy)
    (site : Site) (input : Guard) :
    (run policy site input false).decision = (run policy site input true).decision ∧
    (run policy site input false).diagnostic ≠ (run policy site input true).diagnostic := by
  exact ⟨rfl, by simp [run]⟩

/-- The witness refutes the stronger statement that outcomes can remain
    invariant across the modeled policy change for all normalized inputs. -/
theorem historical_policy_distinction (site : Site) :
    decide .legacyWitness site (.capturedEquality true) ≠
    decide .corrected site (.capturedEquality true) := by
  cases site <;> decide

theorem flag_selection_counterexample (site : Site) :
    (flagSelected site (.capturedEquality true) false).decision ≠
    (flagSelected site (.capturedEquality true) true).decision := by
  cases site <;> decide

theorem flag_selection_not_noninterfering :
    ¬ ∀ (site : Site) (input : Guard) (a b : Bool),
      (flagSelected site input a).decision = (flagSelected site input b).decision := by
  intro h
  exact flag_selection_counterexample .receive (h .receive (.capturedEquality true) false true)

end RhoVerity

#print axioms RhoVerity.unknown_is_not_false
#print axioms RhoVerity.unknown_is_not_true
#print axioms RhoVerity.boolean_roundtrip
#print axioms RhoVerity.decision_is_total
#print axioms RhoVerity.no_truth_implies_named_reason
#print axioms RhoVerity.eligible_iff_holds
#print axioms RhoVerity.unknown_and_false_same_gate_distinct_evidence
#print axioms RhoVerity.boolean_classifier_collapses_unknown
#print axioms RhoVerity.absent_capture_is_named
#print axioms RhoVerity.unsupported_is_named
#print axioms RhoVerity.unspecified_seal_is_named
#print axioms RhoVerity.shared_site_decision
#print axioms RhoVerity.corrected_capture_truth
#print axioms RhoVerity.fixed_policy_telemetry_noninterference
#print axioms RhoVerity.recording_records_exact_decision
#print axioms RhoVerity.recording_off_has_no_diagnostic
#print axioms RhoVerity.telemetry_can_change_trace_not_verdict
#print axioms RhoVerity.historical_policy_distinction
#print axioms RhoVerity.flag_selection_counterexample
#print axioms RhoVerity.flag_selection_not_noninterfering
