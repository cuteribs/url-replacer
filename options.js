import { compile, toDnr, simulate } from './compile.js';

const dnr = chrome.declarativeNetRequest;
const $ = s => document.querySelector(s);
const list = $('#list'), status = $('#status'), search = $('#search'), dlg = $('#dlg'), f = dlg.querySelector('form').elements;
const HINTS = {
  exact: 'e.g. https://google.com → https://bing.com',
  wildcard: 'e.g. https://*.wikipedia.org/wiki/* → https://$1.m.wikipedia.org/wiki/$2',
  pattern: 'e.g. https://github.com/{{user}}/{{repo}} → https://gitlab.com/{{user}}/{{repo}}',
  regex: 'e.g. ^https://.*\\.amazon\\.com/dp/([A-Z0-9]{10}).* → https://smile.amazon.com/dp/$1',
};

let { rules = [] } = await chrome.storage.local.get('rules');
let editing = -1, dragFrom = -1;

function setStatus(text, err = false) { status.textContent = text; status.className = err ? 'err' : 'muted'; }
const dirty = () => setStatus('Unsaved changes');

function render() {
  const q = search.value.toLowerCase();
  const shown = rules.map((r, i) => [r, i]).filter(([r]) => [r.name, r.from, r.to].join(' ').toLowerCase().includes(q));
  list.replaceChildren(...shown.map(([r, i]) => {
    const li = $('#row').content.firstElementChild.cloneNode(true);
    const on = li.querySelector('.switch');
    li.querySelector('.name').textContent = r.name || r.from;
    li.querySelector('.badge').textContent = r.mode;
    li.querySelector('.from').textContent = li.querySelector('.from').title = r.from;
    li.querySelector('.to').textContent = li.querySelector('.to').title = r.to;
    on.checked = r.enabled !== false;
    li.classList.toggle('off', !on.checked);
    on.onchange = () => { r.enabled = on.checked; li.classList.toggle('off', !on.checked); dirty(); };
    li.querySelector('.edit').onclick = () => edit(i);
    li.querySelector('.del').onclick = () => { rules.splice(i, 1); dirty(); render(); };
    li.ondragstart = () => dragFrom = i;
    li.ondragover = e => { e.preventDefault(); li.classList.add('over'); };
    li.ondragleave = () => li.classList.remove('over');
    li.ondrop = () => {
      if (dragFrom >= 0 && dragFrom !== i) { rules.splice(i, 0, ...rules.splice(dragFrom, 1)); dirty(); }
      dragFrom = -1;
      render();
    };
    return li;
  }));
  $('#empty').hidden = shown.length > 0;
}

function edit(i) {
  editing = i;
  const r = rules[i] ?? { mode: 'wildcard', from: '', to: '' };
  dlg.querySelector('h2').textContent = i < 0 ? 'Add Rule' : 'Edit Rule';
  f.rname.value = r.name ?? '';
  f.from.value = r.from;
  f.to.value = r.to;
  f.enabled.checked = r.enabled !== false;
  f.mode.value = r.mode;
  f.test.value = '';
  update();
  dlg.showModal();
}

const draft = () => ({ name: f.rname.value.trim(), enabled: f.enabled.checked, mode: f.mode.value, from: f.from.value.trim(), to: f.to.value.trim() });

function show(text, cls = '') { $('#result').textContent = text; $('#result').className = 'mono ' + cls; }

function update() {
  $('#hint').textContent = HINTS[f.mode.value];
  const r = draft(), url = f.test.value.trim();
  if (!url || !r.from || !r.to) return show('');
  try {
    compile(r);
    const out = simulate([{ ...r, enabled: true }], url);
    out ? show('→ ' + out, 'ok') : show('No match');
  } catch (e) { show(e.message, 'err'); }
}

dlg.oninput = update;
dlg.querySelector('form').onsubmit = e => {
  if (e.submitter?.value === 'cancel') return;
  const r = draft();
  try { compile(r); } catch (err) { e.preventDefault(); return show(err.message, 'err'); }
  if (!r.name) delete r.name;
  editing < 0 ? rules.push(r) : (rules[editing] = r);
  dirty();
  render();
};

async function save() {
  try {
    const addRules = toDnr(rules, Object.values(dnr.ResourceType));
    for (const r of addRules) {
      const { isSupported, reason } = await dnr.isRegexSupported({ regex: r.condition.regexFilter, requireCapturing: true });
      if (!isSupported) throw Error(`Rule ${Math.ceil(r.id / 2)}: regex not supported (${reason})`);
    }
    const old = await dnr.getDynamicRules();
    await dnr.updateDynamicRules({ removeRuleIds: old.map(r => r.id), addRules });
    await chrome.storage.local.set({ rules });
    setStatus(`Saved ${rules.length} rule(s).`);
  } catch (e) {
    setStatus(e.message, true);
  }
}

// Untrusted input: keep only known fields with the right types.
function parseRules(json) {
  const data = JSON.parse(json);
  if (!Array.isArray(data)) throw Error('Expected a JSON array of rules');
  return data.map((r, i) => {
    const ok = r && Object.hasOwn(HINTS, r.mode) && typeof r.from === 'string' && typeof r.to === 'string' && r.from.trim() && r.to.trim()
      && (r.name === undefined || typeof r.name === 'string') && (r.enabled === undefined || typeof r.enabled === 'boolean');
    if (!ok) throw Error(`Rule ${i + 1}: needs mode (exact|wildcard|pattern|regex), from, to`);
    return { ...(r.name?.trim() && { name: r.name.trim() }), enabled: r.enabled !== false, mode: r.mode, from: r.from.trim(), to: r.to.trim() };
  });
}

$('#export').onclick = () => {
  const a = document.createElement('a');
  a.href = URL.createObjectURL(new Blob([JSON.stringify(rules, null, 2)], { type: 'application/json' }));
  a.download = 'url-replacer-rules.json';
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href));
};
$('#import').onclick = () => $('#file').click();
$('#file').onchange = async e => {
  const file = e.target.files[0];
  e.target.value = '';
  if (!file) return;
  try {
    rules = parseRules(await file.text());
    render();
    setStatus(`Imported ${rules.length} rule(s). Click Save Changes to apply.`);
  } catch (err) {
    setStatus(`Import failed: ${err.message}`, true);
  }
};

$('#version').textContent = 'v' + chrome.runtime.getManifest().version;
$('#add').onclick = () => edit(-1);
$('#save').onclick = save;
search.oninput = render;
render();
