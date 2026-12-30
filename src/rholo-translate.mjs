// Translation of the rholo `match` conformance rows into the bounded
// Rho Verity matcher fragment. The parser accepts only the notation present
// in the pinned table; an unfamiliar row is refused, never guessed at.

export class OutsideFragment extends Error {}

const MAX_SOURCE_LENGTH = 8192;
const MAX_TOKENS = 512;
const MAX_DEPTH = 32;

function lex(source) {
  if (typeof source !== "string" || source.length > MAX_SOURCE_LENGTH) throw new OutsideFragment("source exceeds fragment limit");
  const tokens = [];
  let i = 0;
  while (i < source.length) {
    const c = source[i];
    if (/\s/.test(c)) { i++; continue; }
    if (c === '"') {
      let j = i + 1;
      while (j < source.length && source[j] !== '"') j++;
      if (j >= source.length) throw new OutsideFragment(`unterminated string in ${source}`);
      try { tokens.push({ k: 'string', v: JSON.parse(source.slice(i, j + 1)) }); }
      catch { throw new OutsideFragment('invalid string literal'); }
      i = j + 1;
      continue;
    }
    if (/[0-9]/.test(c)) {
      let j = i;
      while (j < source.length && /[0-9]/.test(source[j])) j++;
      tokens.push({ k: 'int', v: source.slice(i, j).replace(/^0+(?=[0-9])/, "") });
      i = j;
      continue;
    }
    if (c === '.' && source.startsWith('...', i)) {
      let j = i + 3;
      const m = /^[A-Za-z_][A-Za-z0-9_]*/.exec(source.slice(j));
      if (!m) throw new OutsideFragment(`rest without a name in ${source}`);
      tokens.push({ k: 'rest', v: m[0] });
      i = j + m[0].length;
      continue;
    }
    const word = /^[A-Za-z_][A-Za-z0-9_]*/.exec(source.slice(i));
    if (word) {
      tokens.push({ k: 'id', v: word[0] });
      i += word[0].length;
      continue;
    }
    if ('@{}[]():,'.includes(c)) { tokens.push({ k: c }); i++; continue; }
    throw new OutsideFragment(`unsupported token ${JSON.stringify(c)} in ${source}`);
  }
  if (tokens.length > MAX_TOKENS) throw new OutsideFragment("too many tokens");
  let depth = 0;
  for (const t of tokens) {
    if (['(', '[', '{'].includes(t.k)) {
      if (++depth > MAX_DEPTH) throw new OutsideFragment("term nesting exceeds fragment limit");
    } else if ([')', ']', '}'].includes(t.k)) depth--;
  }
  // Quotation is recursive too: disallow arbitrarily long consecutive prefixes.
  let quotes = 0;
  for (const t of tokens) {
    quotes = t.k === '@' ? quotes + 1 : 0;
    if (quotes > MAX_DEPTH) throw new OutsideFragment("quotation nesting exceeds fragment limit");
  }
  return tokens;
}

export function parseTerm(source, role) {
  const tokens = lex(source);
  let pos = 0;
  const peek = () => tokens[pos];
  const take = (k) => {
    const t = tokens[pos];
    if (!t || t.k !== k) throw new OutsideFragment(`expected ${k} in ${source}`);
    pos++;
    return t;
  };
  const quoted = () => { take('@'); };

  function value() {
    const t = peek();
    if (!t) throw new OutsideFragment(`missing value in ${source}`);
    if (t.k === 'int') { pos++; return { t: 'int', v: t.v }; }
    if (t.k === 'string') { pos++; return { t: 'str', v: t.v }; }
    if (t.k === 'id' && t.v === 'Nil') { pos++; return { t: 'nil' }; }
    if (t.k === '(') return tuple();
    if (t.k === '[') return array();
    if (t.k === '{') return map();
    if (t.k === 'id' && t.v === 'Set') return set();
    throw new OutsideFragment(`unsupported value in ${source}`);
  }

  function tuple() {
    take('(');
    const items = [value()];
    while (peek()?.k === ',') { take(','); items.push(value()); }
    take(')');
    return { t: 'tuple', items };
  }

  function set() {
    take('id'); take('(');
    const items = [];
    if (peek()?.k !== ')') {
      items.push(value());
      while (peek()?.k === ',') { take(','); items.push(value()); }
    }
    take(')');
    return { t: 'set', items };
  }

  function array() {
    take('[');
    const items = [];
    if (peek()?.k !== ']') {
      items.push(value());
      while (peek()?.k === ',') { take(','); items.push(value()); }
    }
    take(']');
    return { t: 'list', items };
  }

  function map() {
    take('{');
    const entries = [];
    if (peek()?.k !== '}') {
      for (;;) {
        const key = take('string').v;
        take(':');
        if (entries.some(([k]) => k === key)) throw new OutsideFragment('duplicate map key');
        entries.push([key, value()]);
        if (peek()?.k !== ',') break;
        take(',');
      }
    }
    take('}');
    return { t: 'map', entries };
  }

  function target() { return value(); }

  function pattern() {
    const t = peek();
    if (!t) throw new OutsideFragment(`missing pattern in ${source}`);
    if (t.k === '@') { quoted(); return pattern(); }
    if (t.k === 'id' && t.v === 'Set') {
      pos++; take('(');
      const items = [];
      let rest = null;
      if (peek()?.k !== ')') {
        if (peek()?.k === 'rest') { rest = peek().v; pos++; }
        else {
          items.push(pattern());
          while (peek()?.k === ',') {
            take(',');
            if (peek()?.k === 'rest') { rest = peek().v; pos++; break; }
            items.push(pattern());
          }
        }
      }
      take(')');
      return { t: 'set', items, rest };
    }
    if (t.k === '[') {
      pos++;
      const items = [];
      let rest = null;
      if (peek()?.k !== ']') {
        if (peek()?.k === 'rest') { rest = peek().v; pos++; }
        else {
          items.push(pattern());
          while (peek()?.k === ',') {
            take(',');
            if (peek()?.k === 'rest') { rest = peek().v; pos++; break; }
            items.push(pattern());
          }
        }
      }
      take(']');
      return { t: 'list', items, rest };
    }
    if (t.k === '{') {
      pos++;
      const entries = [];
      let rest = null;
      if (peek()?.k !== '}') {
        while (peek()?.k === 'string') {
          const key = take('string').v;
          take(':');
          if (entries.some(([k]) => k === key)) throw new OutsideFragment('duplicate map key');
          entries.push([key, pattern()]);
          if (peek()?.k !== ',') break;
          take(',');
        }
        if (peek()?.k === 'rest') { rest = take('rest').v; }
      }
      if (peek()?.k === ',') throw new OutsideFragment(`rest must be last in ${source}`);
      take('}');
      return { t: 'map', entries, rest };
    }
    if (t.k === '(') {
      take('(');
      const items = [pattern()];
      while (peek()?.k === ',') { take(','); items.push(pattern()); }
      take(')');
      return { t: 'tuple', items };
    }
    if (t.k === 'int') { pos++; return { t: 'lit', v: { t: 'int', v: t.v } }; }
    if (t.k === 'string') { pos++; return { t: 'lit', v: { t: 'str', v: t.v } }; }
    if (t.k === 'id' && t.v === 'Nil') { pos++; return { t: 'lit', v: { t: 'nil' } }; }
    if (t.k === 'id') { pos++; return { t: 'var', name: t.v }; }
    throw new OutsideFragment(`unsupported pattern in ${source}`);
  }

  const term = role === 'pattern' ? pattern() : target();
  if (pos !== tokens.length) throw new OutsideFragment(`trailing input in ${source}`);
  return term;
}

/** Translate one raw table row. Returns null for an excluded row. */
export function translateRow(row) {
  const [layer, patternText, targetText, verdict] = row;
  if (layer !== 'match') throw new OutsideFragment(`not a match row: ${layer}`);
  try {
    return {
      pattern: parseTerm(patternText, 'pattern'),
      target: parseTerm(targetText, 'value'),
      verdict
    };
  } catch (error) {
    if (error instanceof OutsideFragment) return null;
    throw error;
  }
}
