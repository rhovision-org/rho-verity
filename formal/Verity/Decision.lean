/-!
# What the matcher fragment means

This is a relational specification, not an evaluator. `Matches` says when a
pattern matches a value; `Names` records the names a pattern binds;
`Decides` relates a pattern and value to exactly one of three kinds of result.
The JavaScript matcher is compared with this specification on generated and
imported cases. No refinement proof connects the two.
-/

namespace Verity

inductive Value where
  | int (n : Int)
  | str (s : String)
  | nil
  | tuple (xs : List Value)
  | list (xs : List Value)
  | set (xs : List Value)
  | map (xs : List (String × Value))
  deriving Repr

inductive Pattern where
  | wild
  | var (name : String)
  | lit (v : Value)
  | tuple (xs : List Pattern)
  | list (xs : List Pattern) (rest : Option String)
  | set (xs : List Pattern) (rest : Option String)
  | map (xs : List (String × Pattern)) (rest : Option String)
  deriving Repr

/-- A key has a value in a map. -/
inductive ValueEntryAt : List (String × Value) → String → Value → Prop
  | head {k v rest} : ValueEntryAt ((k, v) :: rest) k v
  | tail {k v k' v' rest} : ValueEntryAt rest k v → ValueEntryAt ((k', v') :: rest) k v

mutual
/-- Structural sameness of values. Tuple and list order is significant. -/
inductive SameValue : Value → Value → Prop
  | int {a b : Int} (h : a = b) : SameValue (.int a) (.int b)
  | str {a b : String} (h : a = b) : SameValue (.str a) (.str b)
  | nil : SameValue .nil .nil
  | tuple {xs ys} (h : SameList xs ys) : SameValue (.tuple xs) (.tuple ys)
  | list {xs ys} (h : SameList xs ys) : SameValue (.list xs) (.list ys)
  | set {xs ys zs} (h : SameList xs zs) (perm : List.Perm zs ys) : SameValue (.set xs) (.set ys)
  | map {xs ys zs}
      (h : SameEntries xs zs) (perm : List.Perm zs ys) :
      SameValue (.map xs) (.map ys)

inductive SameList : List Value → List Value → Prop
  | nil : SameList [] []
  | cons {a b as bs} : SameValue a b → SameList as bs → SameList (a :: as) (b :: bs)

inductive SameEntries : List (String × Value) → List (String × Value) → Prop
  | nil : SameEntries [] []
  | cons {k a b as bs} : SameValue a b → SameEntries as bs →
      SameEntries ((k, a) :: as) ((k, b) :: bs)
end

mutual
/-- The names a pattern binds, in the order they are encountered. -/
inductive Names : Pattern → List String → Prop
  | wild : Names .wild []
  | var (n : String) : Names (.var n) [n]
  | lit (v : Value) : Names (.lit v) []
  | tuple {ps ns} (h : NamesList ps ns) : Names (.tuple ps) (ns.join)
  | list {ps ns r} (h : NamesList ps ns) :
      Names (.list ps r) (ns.join ++ (match r with | none => [] | some n => [n]))
  | set {ps ns r} (h : NamesList ps ns) :
      Names (.set ps r) (ns.join ++ (match r with | none => [] | some n => [n]))
  | map {ps ns r} (h : NamesMap ps ns) :
      Names (.map ps r) (ns ++ (match r with | none => [] | some n => [n]))

inductive NamesList : List Pattern → List (List String) → Prop
  | nil : NamesList [] []
  | cons {p ps ns nss} : Names p ns → NamesList ps nss → NamesList (p :: ps) (ns :: nss)

inductive NamesMap : List (String × Pattern) → List String → Prop
  | nil : NamesMap [] []
  | cons {k p ps ns nss} :
      Names p ns → NamesMap ps nss → NamesMap ((k, p) :: ps) (ns ++ nss)
end

/-- `_` is anonymous. A pattern is linear when no other bound name appears twice. -/
def Linear (p : Pattern) : Prop :=
  ∃ ns, Names p ns ∧ (ns.filter (fun n => n ≠ "_")).Nodup

mutual
/-- Structural matching. `var` always succeeds: because admitted patterns are
linear, it is the only occurrence of that name, so there is nothing to compare
it with. Equality between repeated names belongs to the rejected case. -/
inductive Matches : Pattern → Value → Prop
  | wild {v} : Matches .wild v
  | var {n v} : Matches (.var n) v
  | lit {a b} : SameValue a b → Matches (.lit a) b
  | tuple {ps vs} :
      ps.length = vs.length → MatchesList ps vs → Matches (.tuple ps) (.tuple vs)
  | list {ps vs r} :
      (ps.length = vs.length ∨ (r.isSome ∧ ps.length ≤ vs.length)) →
      MatchesList ps (vs.take ps.length) →
      Matches (.list ps r) (.list vs)
  | set {ps vs r} : SetMatch ps vs r → Matches (.set ps r) (.set vs)
  | map {ps vs r} :
      (r.isNone → ps.length = vs.length) →
      MapCovers ps vs →
      Matches (.map ps r) (.map vs)

inductive MatchesList : List Pattern → List Value → Prop
  | nil : MatchesList [] []
  | cons {p ps v vs} : Matches p v → MatchesList ps vs → MatchesList (p :: ps) (v :: vs)

/-- Each pattern element consumes a distinct target value. -/
inductive Consume : List Pattern → List Value → List Value → Prop
  | done {vs} : Consume [] vs vs
  | take {p ps v vs remaining rest} :
      List.Perm vs (v :: remaining) → Matches p v →
      Consume ps remaining rest → Consume (p :: ps) vs rest

inductive SetMatch : List Pattern → List Value → Option String → Prop
  | mk {ps vs rest remaining} :
      Consume ps vs remaining →
      (rest.isNone → remaining = []) →
      SetMatch ps vs rest

inductive MapCovers : List (String × Pattern) → List (String × Value) → Prop
  | nil {vs} : MapCovers [] vs
  | cons {k p ps v vs remaining} :
      List.Perm vs ((k, v) :: remaining) → Matches p v →
      MapCovers ps remaining → MapCovers ((k, p) :: ps) vs
end

inductive Verdict where
  | holds
  | doesNotHold
  | rejected
  deriving DecidableEq, Repr

/-- The three outcomes are closed and exhaustive. In particular a refusal is
an admission verdict, never the negative matching verdict. -/
inductive Decides : Pattern → Value → Verdict → Prop
  | rejected {p v} : ¬ Linear p → Decides p v .rejected
  | holds {p v} : Linear p → Matches p v → Decides p v .holds
  | doesNotHold {p v} : Linear p → ¬ Matches p v → Decides p v .doesNotHold

theorem decides_total (p : Pattern) (v : Value) :
    ∃ verdict, Decides p v verdict := by
  by_cases hl : Linear p
  · by_cases hm : Matches p v
    · exact ⟨.holds, Decides.holds hl hm⟩
    · exact ⟨.doesNotHold, Decides.doesNotHold hl hm⟩
  · exact ⟨.rejected, Decides.rejected hl⟩

/-- A verdict is unique for a given admitted pattern and value. -/
theorem decides_unique {p v a b} (ha : Decides p v a) (hb : Decides p v b) : a = b := by
  cases ha with
  | rejected hn =>
    cases hb with
    | rejected _ => rfl
    | holds hl _ => exact absurd hl hn
    | doesNotHold hl _ => exact absurd hl hn
  | holds hl hm =>
    cases hb with
    | rejected hn => exact absurd hl hn
    | holds _ _ => rfl
    | doesNotHold _ hnm => exact absurd hm hnm
  | doesNotHold hl hnm =>
    cases hb with
    | rejected hn => exact absurd hl hn
    | holds _ hm => exact absurd hm hnm
    | doesNotHold _ _ => rfl

theorem rejected_is_not_negative {p v} (h : Decides p v .rejected) :
    ¬ Decides p v .doesNotHold := by
  intro hneg
  have := decides_unique h hneg
  cases this

end Verity
