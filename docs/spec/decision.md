# Specification: the bounded matcher fragment

Normative companion to `formal/Verity/Decision.lean`.

## Subject

The fragment decides whether a linear structural pattern matches a structured
value. It does not parse arbitrary Rholang, evaluate expressions, account for
cost, choose a protocol or model message consumption.

The specification is relational. `Matches p v` states when a pattern matches,
`Names p ns` states the names a pattern binds and `Decides p v d` relates a
pattern and value to a verdict. It is not an algorithm and does not claim that
an implementation computes it.

## Values and patterns

Values are integers, strings, nil, ordered tuples, ordered lists, sets and
maps with string keys.

Patterns are wildcards, binding names, literals, and tuple, list, set and map
patterns. A list, set or map pattern may have a final named rest binding.
Anonymous bindings are written `_` and `…_`.

Matching is structural. A tuple matches only a tuple of the same arity. A list
matches the corresponding prefix, and without a rest binding must have the same
length. A set pattern assigns each pattern element to a distinct target occurrence,
independent of ordering; without a rest binding all target elements must be consumed. A map
pattern requires each named key to be present and match; without a rest binding
the key counts must agree. Parsed maps reject duplicate keys. For structured
values, collections retain occurrences (no silent deduplication).

The v2 browser matcher uses canonical decimal strings for parsed integers and
exact equality (safe numeric fixtures are also admitted). The parser limits
source length to 8192 characters, token count to 512 and nesting to 32 for
container and consecutive quotation prefixes. The matcher uses memoized
structural comparisons and augmenting-path assignments, not greedy consumption.

A binding pattern matches any value. This is sound only together with
linearity: because each admitted name occurs once, there is no previously bound
value to compare against.

## Linearity and verdicts

A pattern is linear when the names it binds, ignoring `_`, contain no
duplicates. The three verdicts are:

- `holds`: the pattern is linear and matches;
- `doesNotHold`: the pattern is linear and does not match;
- `rejected`: the pattern is not linear and is refused before any value is
  examined.

`decides_total` proves that every pattern and value have a verdict.
`decides_unique` proves that the verdict is unique. `rejected_is_not_negative`
proves that a refused pattern is never also a negative match. Consequently a
repeated binding is an admission result, not evidence that a value failed to
match.

## Relationship to rholo

rholo emits `spec/conformance/match.tsv` from its Lean model and checks its
Rust consumer against it. Rho Verity imports a byte-pinned copy of that table
at a recorded commit. `src/rholo-translate.mjs` reads only the notation in that
table and refuses anything else. The imported verdict remains an imported
conformance verdict; the row's expected outcome is never replaced by the local
matcher's answer.

The local matcher is compared with the specification and the imported table by
tests. That comparison is finite. No refinement theorem connects the
JavaScript matcher with the Lean relation.
