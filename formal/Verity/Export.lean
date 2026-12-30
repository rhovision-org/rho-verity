import Verity.Data
import Verity.View

/-! Emit the projected docket as JSON. This program performs no reasoning of
its own: it serialises the view that `View.lean` produced from `Data.lean`. -/

namespace Verity.Export

def escapeChar : Char → String
  | '"' => "\\\""
  | '\\' => "\\\\"
  | '\n' => "\\n"
  | '\r' => "\\r"
  | '\t' => "\\t"
  | c => c.toString

def esc (s : String) : String :=
  s.toList.map escapeChar |>.foldl (· ++ ·) ""

def q (s : String) : String := "\"" ++ esc s ++ "\""

def arr (xs : List String) : String :=
  "[" ++ String.intercalate "," xs ++ "]"

def obj (fields : List (String × String)) : String :=
  "{" ++ String.intercalate "," (fields.map fun p => q p.1 ++ ":" ++ p.2) ++ "}"

def opt (f : α → String) : Option α → String
  | none => "null"
  | some a => f a

def bool (b : Bool) : String := if b then "true" else "false"

def nat (n : Nat) : String := toString n

def countJson (c : Count) : String :=
  obj
    [ ("procedure", q c.procedure)
    , ("procedureVersion", q c.procedureVersion)
    , ("cls", q c.cls.id)
    , ("scopeId", q c.scopeId)
    , ("inclusion", q c.inclusion)
    , ("agreeing", nat c.agreeing)
    , ("observed", nat c.observed)
    , ("total", nat c.total) ]

def evidenceJson (e : EvidenceView) : String :=
  obj
    [ ("id", q e.id)
    , ("cls", q e.cls)
    , ("clsLabel", q e.clsLabel)
    , ("procedure", q e.procedure)
    , ("procedureVersion", q e.procedureVersion)
    , ("scopeId", q e.scopeId)
    , ("outcome", q e.outcome)
    , ("outcomeLabel", q e.outcomeLabel)
    , ("result", q e.result)
    , ("note", q e.note)
    , ("count", opt countJson e.count) ]

def obligationJson (o : ObligationView) : String :=
  obj
    [ ("id", q o.id)
    , ("condition", q o.condition)
    , ("state", q o.state)
    , ("stateLabel", q o.stateLabel)
    , ("accepts", arr (o.accepts.map q))
    , ("evidence", arr (o.evidence.map evidenceJson)) ]

def claimJson (c : ClaimView) : String :=
  obj
    [ ("id", q c.id)
    , ("statement", q c.statement)
    , ("scopeId", q c.scopeId)
    , ("scope", q c.scope)
    , ("assumptions", arr (c.assumptions.map q))
    , ("limitations", arr (c.limitations.map q))
    , ("workbench", opt q c.workbench)
    , ("standing", q c.standing)
    , ("standingLabel", q c.standingLabel)
    , ("obligations", arr (c.obligations.map obligationJson)) ]

def agentNoteJson (n : AgentNote) : String :=
  obj
    [ ("id", q n.id)
    , ("heading", q n.heading)
    , ("body", q n.body)
    , ("commands", arr (n.commands.map q)) ]

def docketJson (d : DocketView) : String :=
  obj
    [ ("schema", q d.schema)
    , ("title", q d.title)
    , ("preamble", q d.preamble)
    , ("claims", arr (d.claims.map claimJson))
    , ("agentNotes", arr (d.agentNotes.map agentNoteJson)) ]

end Verity.Export

def main : IO Unit := do
  let view := Verity.docketView Verity.title Verity.preamble Verity.agentNotes Verity.claims
  IO.println (Verity.Export.docketJson view)
