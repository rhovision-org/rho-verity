// Bounded linear matcher for the fragment translated from rholo's `match`
// table. Three results are kept distinct: a match, a tested non-match, and a
// pattern refused because it binds one name twice.

export const MATCHER_VERSION = 'matcher-fragment/v2';

export function repeatedBinding(pattern) {
  const seen = new Set();
  let duplicate = null;
  const visit = (p) => {
    if (duplicate) return;
    if (p.t === 'var' || p.rest) {
      const name = p.t === 'var' ? p.name : p.rest;
      if (name && name !== '_') {
        if (seen.has(name)) duplicate = name;
        seen.add(name);
      }
    }
    for (const item of p.items ?? []) visit(item);
    for (const [, child] of p.entries ?? []) visit(child);
  };
  visit(pattern);
  return duplicate;
}

// Parsed integers are canonical decimal strings. Existing structured fixtures may
// use safe integer Numbers; unsafe numeric AST values cannot establish equality.
function integerText(v) {
  if (typeof v === 'string' && /^-?[0-9]+$/.test(v)) return BigInt(v).toString();
  if (typeof v === 'number' && Number.isSafeInteger(v)) return String(v);
  return null;
}

// Maximum bipartite assignment via augmenting paths. Every left occurrence
// consumes a distinct right occurrence; matching never depends on input order.
function injects(left, right, compatible) {
  if (left.length > right.length) return false;
  const adjacency = left.map(x => right.flatMap((y, j) => compatible(x, y) ? [j] : []));
  const owner = Array(right.length).fill(-1);
  function augment(i, visited) {
    for (const j of adjacency[i]) {
      if (visited.has(j)) continue;
      visited.add(j);
      if (owner[j] < 0 || augment(owner[j], visited)) {
        owner[j] = i;
        return true;
      }
    }
    return false;
  }
  return left.every((_, i) => augment(i, new Set()));
}

function memoized(compare) {
  const pairs = new WeakMap();
  function check(a, b) {
    let row = pairs.get(a);
    if (!row) { row = new WeakMap(); pairs.set(a, row); }
    if (row.has(b)) return row.get(b);
    const answer = compare(a, b, check);
    row.set(b, answer);
    return answer;
  }
  return check;
}

function valueEquality(a, b, equal) {
  if (a.t !== b.t) return false;
  switch (a.t) {
    case 'int': {
      const x = integerText(a.v), y = integerText(b.v);
      return x !== null && x === y;
    }
    case 'str': return a.v === b.v;
    case 'nil': return true;
    case 'tuple': case 'list':
      return a.items.length === b.items.length && a.items.every((x, i) => equal(x, b.items[i]));
    case 'set':
      return a.items.length === b.items.length && injects(a.items, b.items, equal);
    case 'map':
      return a.entries.length === b.entries.length && injects(a.entries, b.entries,
        ([k, v], [l, w]) => k === l && equal(v, w));
    default: return false;
  }
}

export function equalValues(a, b) {
  return memoized(valueEquality)(a, b);
}

export function evaluateMatch(pattern, target) {
  const duplicate = repeatedBinding(pattern);
  if (duplicate) return { kind: 'rejected', reason: `binding ${duplicate} occurs twice` };
  // After admission, bindings are independent since each named variable occurs
  // once. No binding environment is needed to decide existence of a match.
  const equal = memoized(valueEquality);
  const match = memoized((p, v, recur) => {
    switch (p.t) {
      case 'wild': case 'var': return true;
      case 'lit': return equal(p.v, v);
      case 'tuple':
        return v.t === 'tuple' && v.items.length === p.items.length &&
          p.items.every((child, i) => recur(child, v.items[i]));
      case 'list':
        return v.t === 'list' && v.items.length >= p.items.length &&
          (Boolean(p.rest) || v.items.length === p.items.length) &&
          p.items.every((child, i) => recur(child, v.items[i]));
      case 'set':
        return v.t === 'set' && (Boolean(p.rest) || v.items.length === p.items.length) &&
          injects(p.items, v.items, recur);
      case 'map':
        return v.t === 'map' && (Boolean(p.rest) || v.entries.length === p.entries.length) &&
          injects(p.entries, v.entries, ([k, child], [l, value]) => k === l && recur(child, value));
      default: return false;
    }
  });
  return match(pattern, target) ? { kind: 'holds' } : { kind: 'does-not-hold' };
}
