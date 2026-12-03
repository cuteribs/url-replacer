// node test.mjs — simulates DNR: highest-priority matching rule wins; redirect replaces the first match.
import assert from 'node:assert';
import { toDnr, simulate } from './compile.js';

const run = (rule, url) => simulate([rule], url) ?? url;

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
const toA = { mode: 'wildcard', from: 'https://x.com/*', to: 'https://a.com/$1' }, toB = { ...toA, to: 'https://b.com/$1' };
assert.equal(simulate([toA, toB], 'https://x.com/p'), 'https://a.com/p'); // first rule wins
assert.equal(simulate([{ ...toA, enabled: false }, toB], 'https://x.com/p'), 'https://b.com/p'); // disabled skipped
console.log('ok');
