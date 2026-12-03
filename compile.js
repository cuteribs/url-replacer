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

// Earlier rules get higher priority, so the first enabled matching rule wins; guards outrank all redirects.
export function toDnr(rules, resourceTypes) {
  const n = rules.length;
  return rules.flatMap((r, i) => {
    if (r.enabled === false) return [];
    let c;
    try { c = compile(r); } catch (e) { throw Error(`Rule ${i + 1}: ${e.message}`); }
    const condition = regexFilter => ({ regexFilter, resourceTypes });
    const out = [{ id: 2 * i + 1, priority: n - i, action: { type: 'redirect', redirect: { regexSubstitution: c.sub } }, condition: condition(c.filter) }];
    const guard = guardOf(r.to);
    if (guard) out.push({ id: 2 * i + 2, priority: n + 1, action: { type: 'allow' }, condition: condition(guard) });
    return out;
  });
}

// Mimics DNR in JS (treating RE2 as JS regex): highest-priority match wins, redirect replaces the match.
// Returns the redirected URL, or null if nothing redirects.
export function simulate(rules, url) {
  const hit = toDnr(rules, []).filter(r => new RegExp(r.condition.regexFilter, 'i').test(url)).sort((a, b) => b.priority - a.priority)[0];
  if (hit?.action.type !== 'redirect') return null;
  const jsSub = hit.action.redirect.regexSubstitution.replace(/\$/g, '$$$$').replace(/\\(\\|\d)/g, (_, c) => c === '\\' ? '\\' : '$' + c);
  return url.replace(new RegExp(hit.condition.regexFilter, 'i'), jsSub);
}
