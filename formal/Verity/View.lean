import Verity.Model

/-!
# The rendering contract

The browser receives this view and nothing else. A view has no field for a
hand-written status, total, threshold or conclusion. Projection preserves the
evidence class, scope, outcome and occupancy of every item; the renderer may
choose presentation but cannot recompute any of them.
-/

namespace Verity

structure EvidenceView where
  id : String
  cls : String
  clsLabel : String
  procedure : String
  procedureVersion : String
  scopeId : String
  outcome : String
  outcomeLabel : String
  result : String
  note : String
  count : Option Count

structure ObligationView where
  id : String
  condition : String
  state : String
  stateLabel : String
  accepts : List String
  evidence : List EvidenceView

structure ClaimView where
  id : String
  statement : String
  scopeId : String
  scope : String
  assumptions : List String
  limitations : List String
  workbench : Option String
  standing : String
  standingLabel : String
  obligations : List ObligationView

/-- Operating guidance for readers who will change the repository. This is
not evidence and is never attached to a claim. -/
structure AgentNote where
  id : String
  heading : String
  body : String
  commands : List String

structure DocketView where
  schema : String
  title : String
  preamble : String
  claims : List ClaimView
  agentNotes : List AgentNote

def evidenceView (e : Evidence) : EvidenceView :=
  { id := e.id
    cls := e.cls.id
    clsLabel := e.cls.label
    procedure := e.procedure
    procedureVersion := e.procedureVersion
    scopeId := e.scopeId
    outcome := e.outcome.id
    outcomeLabel := e.outcome.label
    result := e.result
    note := e.note
    count := e.count }

def obligationView (o : Obligation) : ObligationView :=
  { id := o.id
    condition := o.condition
    state := o.state.id
    stateLabel := o.state.label
    accepts := o.accepts.map EvidenceClass.id
    evidence := o.evidence.map evidenceView }

def claimView (c : Claim) : ClaimView :=
  { id := c.id
    statement := c.statement
    scopeId := c.scopeId
    scope := c.scope
    assumptions := c.assumptions
    limitations := c.limitations
    workbench := c.workbench
    standing := c.standing.id
    standingLabel := c.standing.label
    obligations := c.obligations.map obligationView }

def docketView (title preamble : String) (notes : List AgentNote)
    (claims : List Claim) : DocketView :=
  { schema := "rho-verity/docket-view/v2"
    title := title
    preamble := preamble
    claims := claims.map claimView
    agentNotes := notes }

/-- The page cannot acquire a standing the model did not derive. -/
theorem view_preserves_standing (c : Claim) :
    (claimView c).standing = c.standing.id := rfl

/-- Every obligation is displayed; none is dropped because it is open. -/
theorem view_shows_every_obligation (c : Claim) :
    (claimView c).obligations.length = c.obligations.length := by
  simp [claimView]

/-- An observation reaches the page with its original class and outcome. -/
theorem view_preserves_observation (o : Obligation) (e : Evidence)
    (h : e ∈ o.evidence) :
    ∃ ev ∈ (obligationView o).evidence,
      ev.id = e.id ∧ ev.cls = e.cls.id ∧ ev.outcome = e.outcome.id := by
  refine ⟨evidenceView e, ?_, rfl, rfl, rfl⟩
  exact List.mem_map.mpr ⟨e, h, rfl⟩

/-- There is no operation in this module that adds, removes or reclassifies an
observation while projecting. A changed conclusion requires a changed record. -/
theorem projection_is_structural (c : Claim) :
    (claimView c).id = c.id ∧ (claimView c).scope = c.scope := by
  exact ⟨rfl, rfl⟩

end Verity
