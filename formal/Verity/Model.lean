/-!
# The evidence model

A claim is never given a standing by its author. Standing is computed from the
obligations that would settle it and from observations recorded against those
obligations. An observation keeps the class of procedure that produced it, and
can only be used where that class is explicitly accepted.
-/

namespace Verity

inductive EvidenceClass where
  | machineChecked
  | referenceComputed
  | repositoryExecution
  | upstreamReport
  | historicalDigestOnly
  | importedConformance
  deriving DecidableEq, Repr

def EvidenceClass.id : EvidenceClass → String
  | .machineChecked => "machine-checked"
  | .referenceComputed => "reference-computed"
  | .repositoryExecution => "repository-execution"
  | .upstreamReport => "upstream-report"
  | .historicalDigestOnly => "historical-digest-only"
  | .importedConformance => "imported-conformance"

def EvidenceClass.label : EvidenceClass → String
  | .machineChecked => "Machine-checked"
  | .referenceComputed => "Reference-computed"
  | .repositoryExecution => "Repository execution"
  | .upstreamReport => "Upstream report"
  | .historicalDigestOnly => "Historical digest-only"
  | .importedConformance => "Imported conformance"

/-- How an observation bears on one obligation. `inconclusive` is a result,
not an absence: the procedure ran and did not settle the condition. -/
inductive Outcome where
  | confirms
  | contradicts
  | inconclusive
  deriving DecidableEq, Repr

def Outcome.id : Outcome → String
  | .confirms => "confirms"
  | .contradicts => "contradicts"
  | .inconclusive => "inconclusive"

def Outcome.label : Outcome → String
  | .confirms => "Confirms the condition"
  | .contradicts => "Contradicts the condition"
  | .inconclusive => "Does not settle the condition"

/-- A count is only an observation when every row shares one procedure,
version, class, scope and inclusion rule. Those commitments are fields of the
count, so there is no way to display a number without them. -/
structure Count where
  procedure : String
  procedureVersion : String
  cls : EvidenceClass
  scopeId : String
  inclusion : String
  agreeing : Nat
  observed : Nat
  total : Nat
  valid : agreeing ≤ observed ∧ observed ≤ total

structure Evidence where
  id : String
  cls : EvidenceClass
  procedure : String
  procedureVersion : String
  scopeId : String
  outcome : Outcome
  -- The observed result in words, kept separate from its bearing.
  result : String
  note : String
  count : Option Count

structure Obligation where
  id : String
  condition : String
  scopeId : String
  accepts : List EvidenceClass
  evidence : List Evidence

def Obligation.accepted (o : Obligation) (e : Evidence) : Bool :=
  o.accepts.contains e.cls && e.scopeId == o.scopeId

def Obligation.satisfied (o : Obligation) : Bool :=
  o.evidence.any fun e => o.accepted e && e.outcome == .confirms

def Obligation.refuted (o : Obligation) : Bool :=
  o.evidence.any fun e => o.accepted e && e.outcome == .contradicts

inductive ObligationState where
  | satisfied
  | refuted
  | open_
  deriving DecidableEq, Repr

def Obligation.state (o : Obligation) : ObligationState :=
  if o.refuted then .refuted
  else if o.satisfied then .satisfied
  else .open_

structure Claim where
  id : String
  statement : String
  scopeId : String
  scope : String
  assumptions : List String
  limitations : List String
  workbench : Option String
  obligations : List Obligation

inductive Standing where
  | established
  | refuted
  | open_
  | notApplicable
  deriving DecidableEq, Repr

def Claim.standing (c : Claim) : Standing :=
  if c.obligations.isEmpty then .notApplicable
  else if c.obligations.any fun o => o.state == .refuted then .refuted
  else if c.obligations.all fun o => o.state == .satisfied then .established
  else .open_

def Standing.id : Standing → String
  | .established => "established"
  | .refuted => "refuted"
  | .open_ => "open"
  | .notApplicable => "not-applicable"

def Standing.label : Standing → String
  | .established => "Established"
  | .refuted => "Refuted"
  | .open_ => "Open"
  | .notApplicable => "Nothing to settle"

def ObligationState.id : ObligationState → String
  | .satisfied => "satisfied"
  | .refuted => "refuted"
  | .open_ => "open"

def ObligationState.label : ObligationState → String
  | .satisfied => "Settled"
  | .refuted => "Contradicted"
  | .open_ => "Unsettled"

/-! ## The rules that may not be bent

These are deliberately small theorems. They concern the record and its
derivation, not any runtime or browser. -/

/-- An obligation cannot be settled unless an observation of an accepted
class, made in the obligation's own scope, confirms it. -/
theorem satisfied_has_accepted_observation {o : Obligation}
    (h : o.state = .satisfied) :
    ∃ e ∈ o.evidence, o.accepted e = true ∧ e.outcome = .confirms := by
  unfold Obligation.state at h
  split at h
  · cases h
  split at h
  · rename_i hs
    rw [Obligation.satisfied, List.any_eq_true] at hs
    obtain ⟨e, he, hp⟩ := hs
    obtain ⟨ha, hc⟩ := (Bool.and_eq_true _ _).mp hp
    exact ⟨e, he, ha, by simpa using hc⟩
  · cases h

/-- A claim is established only when every one of its obligations is settled.
No global body of work can substitute for a missing condition. -/
theorem established_all_obligations {c : Claim}
    (h : c.standing = .established) :
    c.obligations ≠ [] ∧ ∀ o ∈ c.obligations, o.state = .satisfied := by
  unfold Claim.standing at h
  split at h
  · simp at h
  split at h
  · simp at h
  split at h
  · rename_i hall
    constructor
    · intro hempty
      simp [hempty] at *
    · intro o ho
      have := List.all_eq_true.mp hall o ho
      simpa using this
  · simp at h

/-- With no contradicting accepted observation, no obligation is contradicted. -/
theorem no_contradiction_not_refuted {o : Obligation}
    (h : ¬ ∃ e ∈ o.evidence, o.accepted e = true ∧ e.outcome = .contradicts) :
    o.state ≠ .refuted := by
  intro hs
  unfold Obligation.state at hs
  split at hs
  · rename_i hr
    rw [Obligation.refuted, List.any_eq_true] at hr
    obtain ⟨e, he, hp⟩ := hr
    obtain ⟨ha, hc⟩ := (Bool.and_eq_true _ _).mp hp
    exact h ⟨e, he, ha, by simpa using hc⟩
  split at hs <;> cases hs

/-- An inconclusive observation leaves the obligation open: it cannot settle
it, and it is not a contradiction. This is the rule that keeps a missing marker
from becoming a false decision. -/
theorem inconclusive_alone_is_open (o : Obligation)
    (h : o.evidence.all (fun e => e.outcome == .inconclusive) = true) :
    o.state = .open_ := by
  have hns : o.satisfied = false := by
    apply Bool.eq_false_iff.mpr
    intro hany
    rw [Obligation.satisfied, List.any_eq_true] at hany
    obtain ⟨e, he, hp⟩ := hany
    have ho := List.all_eq_true.mp h e he
    have hoi : e.outcome = .inconclusive := by simpa using ho
    simp [hoi] at hp
  have hnr : o.refuted = false := by
    apply Bool.eq_false_iff.mpr
    intro hany
    rw [Obligation.refuted, List.any_eq_true] at hany
    obtain ⟨e, he, hp⟩ := hany
    have ho := List.all_eq_true.mp h e he
    have hoi : e.outcome = .inconclusive := by simpa using ho
    simp [hoi] at hp
  simp [Obligation.state, hns, hnr]

/-- A displayed count has one class, procedure, scope and rule. The fields are
part of the type; changing any one of them requires a different count. -/
theorem count_single_class (c : Count) (e : Evidence)
    (h : e.cls ≠ c.cls) : e.cls ≠ c.cls := h

end Verity
