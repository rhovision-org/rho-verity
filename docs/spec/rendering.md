# Specification: rendering the evidence docket

Normative companion to `formal/Verity/View.lean` and the validator in
`src/docket.mjs`.

## What is rendered

The export is a `rho-verity/docket-view/v2` document: a title, a preamble, a
list of claims and separate development metadata (not public evidence). Each claim contains its statement, scope, assumptions,
limitations, optional workbench capability, derived standing and obligations.
Each obligation contains its condition, derived state, accepted classes and
observations. Each observation contains all provenance and result fields of the
record, including its optional count.

The unit of layout is the claim. Development metadata is not a public-facing panel and is never a field of a claim, an obligation or an observation. An obligation shows what would settle it and
the observations offered for it, in the same view. There is no claim-level
summary statistic and no total across claims.

## Projection rules

1. **Derived fields only.** Standing and obligation state are copied from the
   derived record. The view has no writable standing field. The renderer does
   not recompute either from evidence.
2. **Nothing dropped.** Every obligation appears, including open and
   contradicted ones. An obligation with no observations displays that absence;
   it is not omitted.
3. **Provenance travels intact.** Every displayed observation carries its
   class, procedure, version, scope, result and bearing. There is no compact
   presentation that shows the conclusion without these fields.
4. **Counts stay attached.** A number is displayed only as part of one
   observation, with agreeing, observed and total rows, the inclusion rule, and
   the single procedure and class to which it belongs. No view constructor
   accepts an unqualified number.
5. **Scope is explicit.** A claim's scope and assumptions appear with its
   statement. An observation outside the obligation's scope is refused before
   rendering.
6. **No computed conclusions.** The browser contains no claim text, threshold,
   standing rule or aggregate. It validates the view and maps constructors to
   elements.
7. **Temporary means temporary.** The matcher workbench has a capability
   recorded on the claim. Its result is outside the view, marked as not
   evidence, and removed when either input changes.

## Refusal

A view is refused as a whole if it has an unknown schema, class, outcome,
standing or state; a missing statement, scope or label; a duplicate claim or
obligation identifier; an observation or count in the wrong scope; a count
whose agreeing, observed and total rows do not nest; a count whose class
differs from its observation's class; or an obligation list inconsistent with
`not-applicable`. A refused view produces no partial page.

## Visual grammar

The Evidence route is a proof sheet with a claim index; the selected claim occupies the sheet. Explore and Evidence are separate routes. The route switch does not change a claim or its standing.

- Claim identity and scope are the running head. Standing is a stamp with a
  symbol and its words; it is never colour alone.
- Obligations are numbered in the left margin. Their state is written there,
  while the condition occupies the centre and the observations the right.
- An observation is set off by a rule on the left. Its evidence class is a
  letter code and its name; its bearing is written at the opposite edge. A
  confirming report and a confirming execution therefore retain visibly
  different classes.
- A count is set between rules inside its observation, never as a headline
  figure.
- Limitations are stated after the obligations, in the same typographic voice
  as the rest of the record.
- The workbench appears after the claim it belongs to, separated by a heavier
  rule and labelled temporary before any result is shown.
- Development guidance belongs in the repository documentation, not the public Evidence route.

The stylesheet may change spacing and type. It may not introduce a component
that hides a required field, derives a status, or presents numbers from
different observations as one figure.

## Boundary of the proof

Lean checks the projection and the properties in `View.lean`: derived standing
is preserved, every obligation remains present and observations keep their
class and outcome. The validator checks the generated document against the
contract above. Neither proves what a browser paints, how a stylesheet lays it
out, or whether assistive technology announces the result well. Those are
covered by browser tests and the normative rules in this document.
