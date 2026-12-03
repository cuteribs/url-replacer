// node test.mjs — simulates DNR: highest-priority matching rule wins; redirect replaces the first match.
import assert from 'node:assert';
import { toDnr } from './compile.js';

const run = (rule, url) => {
  const hit = toDnr([rule], []).filter(r => new RegExp(r.condition.regexFilter, 'i').test(url)).sort((a, b) => b.priority - a.priority)[0];
  if (hit?.action.type !== 'redirect') return url;
  const jsSub = hit.action.redirect.regexSubstitution.replace(/\$/g, '$$$$').replace(/\\(\\|\d)/g, (_, c) => c === '\\' ? '\\' : '$' + c);
  return url.replace(new RegExp(hit.condition.regexFilter, 'i'), jsSub);
};

const wiki = { mode: 'wildcard', from: 'https://*.wikipedia.org/wiki/*', to: 'https://$1.m.wikipedia.org/wiki/$2' };
const amazon = { mode: 'regex', from: '^https://.*\\.amazon\\.com/dp/([A-Z0-9]{10}).*', to: 'https://smile.amazon.com/dp/$1' };

assert.equal(run({ mode: 'exact', from: 'https://google.com', to: 'https://bing.com' }, 'https://google.com/'), 'https://bing.com');
assert.equal(run({ mode: 'exact', from: 'https://google.com', to: 'https://bing.com' }, 'https://google.com/x'), 'https://google.com/x');
assert.equal(run(wiki, 'https://en.wikipedia.org/wiki/Cat'), 'https://en.m.wikipedia.org/wiki/Cat');
assert.equal(run(wiki, 'https://en.m.wikipedia.org/wiki/Cat'), 'https://en.m.wikipedia.org/wiki/Cat'); // loop guard
assert.equal(run({ mode: 'pattern', from: 'https://github.com/{{user}}/{{repo}}', to: 'https://gitlab.com/{{user}}/{{repo}}' },
  'https://github.com/danidoble/redirector'), 'https://gitlab.com/danidoble/redirector');
assert.equal(run(amazon, 'https://www.amazon.com/dp/B00X4WHP5E/ref=x'), 'https://smile.amazon.com/dp/B00X4WHP5E');
assert.equal(run(amazon, 'https://smile.amazon.com/dp/B00X4WHP5E'), 'https://smile.amazon.com/dp/B00X4WHP5E'); // loop guard
assert.throws(() => toDnr([{ mode: 'pattern', from: 'https://a.com/{{x}}', to: 'https://b.com/{{y}}' }], []), /Rule 1/);
console.log('ok');
