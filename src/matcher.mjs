// Bounded linear matcher for the fragment translated from rholo's `match`
// table. Three results are kept distinct: a match, a tested non-match, and a
// pattern refused because it binds one name twice.

export const MATCHER_VERSION = 'matcher-fragment/v1';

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

export function equalValues(a, b) {
  if (a.t !== b.t) return false;
  switch (a.t) {
    case 'int': case 'str': return a.v === b.v;
    case 'nil': return true;
    case 'tuple': case 'list':
      return a.items.length === b.items.length && a.items.every((x, i) => equalValues(x, b.items[i]));
    case 'set':
      return a.items.length === b.items.length && a.items.every((x) => b.items.some((y) => equalValues(x, y)));
    case 'map': {
      if (a.entries.length !== b.entries.length) return false;
      return a.entries.every(([k, v]) => {
        const other = b.entries.find(([key]) => key === k);
        return other !== undefined && equalValues(v, other[1]);
      });
    }
    default: return false;
  }
}

function match(pattern, value, bindings) {
  switch (pattern.t) {
    case 'wild': return true;
    case 'var': {
      if (pattern.name === '_') return true;
      const prior = bindings.get(pattern.name);
      if (prior !== undefined) return equalValues(prior, value);
      bindings.set(pattern.name, value);
      return true;
    }
    case 'lit': return equalValues(pattern.v, value);
    case 'tuple':
      return value.t === 'tuple' && value.items.length === pattern.items.length &&
        pattern.items.every((p, i) => match(p, value.items[i], bindings));
    case 'list': {
      if (value.t !== 'list' || value.items.length < pattern.items.length) return false;
      if (!pattern.rest && value.items.length !== pattern.items.length) return false;
      return pattern.items.every((p, i) => match(p, value.items[i], bindings));
    }
    case 'set': {
      if (value.t !== 'set' || value.items.length < pattern.items.length) return false;
      if (!pattern.rest && value.items.length !== pattern.items.length) return false;
      const used = new Set();
      for (const p of pattern.items) {
        const index = value.items.findIndex((v, i) => !used.has(i) && match(p, v, new Map(bindings)));
        if (index < 0) return false;
        used.add(index);
        // A set element pattern binds no variable in the admitted fragment,
        // so matching it against a fresh binding map loses nothing.
      }
      return true;
    }
    case 'map': {
      if (value.t !== 'map' || value.entries.length < pattern.entries.length) return false;
      if (!pattern.rest && value.entries.length !== pattern.entries.length) return false;
      for (const [key, p] of pattern.entries) {
        const entry = value.entries.find(([k]) => k === key);
        if (!entry || !match(p, entry[1], bindings)) return false;
      }
      return true;
    }
    default: return false;
  }
}

export function evaluateMatch(pattern, target) {
  const duplicate = repeatedBinding(pattern);
  if (duplicate) return { kind: 'rejected', reason: `binding ${duplicate} occurs twice` };
  return match(pattern, target, new Map())
    ? { kind: 'holds' }
    : { kind: 'does-not-hold' };
}
