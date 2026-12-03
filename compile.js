// Compiles user rules into declarativeNetRequest (RE2) regexFilter + regexSubstitution.
// DNR rules run in the network stack before the request starts, i.e. before DNS.

const esc = s => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
const escSub = s => s.replace(/\\/g, '\\\\');
const dollarToBackslash = s => escSub(s).replace(/\$(\d)/g, '\\$1');

export function compile({ mode, from, to }) {
  switch (mode) {
    case 'exact':
      // Chrome normalizes "https://google.com" to "https://google.com/" before matching.
      return { filter: `^${esc(new URL(from).href)}$`, sub: escSub(to) };
    case 'wildcard':
      return { filter: '^' + from.split('*').map(esc).join('(.*?)') + '$', sub: dollarToBackslash(to) };
    case 'pattern': {
      const names = [];
      const filter = '^' + from.split(/\{\{(\w+)\}\}/)
        .map((p, i) => i % 2 ? (names.push(p), '([^/?#]+)') : esc(p)).join('') + '$';
      const sub = escSub(to).replace(/\{\{(\w+)\}\}/g, (_, n) => {
        const i = names.indexOf(n);
        if (i < 0) throw Error(`{{${n}}} is not defined in source`);
        return '\\' + (i + 1);
      });
      return { filter, sub };
    }
    case 'regex':
      return { filter: from, sub: dollarToBackslash(to) };
    default:
      throw Error(`Unknown mode: ${mode}`);
  }
}

// Loop guard: a URL shaped like this rule's destination is never redirected again
// (e.g. *.wikipedia.org -> $1.m.wikipedia.org would otherwise loop forever).
// ponytail: also blocks chaining rule A's output into rule B; split into per-rule priorities if chaining is ever needed.
function guardOf(to) {
  const parts = to.split(/\$\d|\{\{\w+\}\}/);
  if (!parts.join('').replace(/^[a-z][\w+.-]*:\/\//i, '')) return null; // e.g. "https://$1": too broad to guard
  return '^' + parts.map(esc).join('.*') + '$';
}

export function toDnr(rules, resourceTypes) {
  return rules.flatMap((r, i) => {
    let c;
    try { c = compile(r); } catch (e) { throw Error(`Rule ${i + 1}: ${e.message}`); }
    const condition = regexFilter => ({ regexFilter, resourceTypes });
    const out = [{ id: 2 * i + 1, priority: 1, action: { type: 'redirect', redirect: { regexSubstitution: c.sub } }, condition: condition(c.filter) }];
    const guard = guardOf(r.to);
    if (guard) out.push({ id: 2 * i + 2, priority: 2, action: { type: 'allow' }, condition: condition(guard) });
    return out;
  });
}
