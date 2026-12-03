import { toDnr } from './compile.js';

const dnr = chrome.declarativeNetRequest;
const tbody = document.querySelector('tbody');
const status = document.getElementById('status');

function addRow({ mode = 'exact', from = '', to = '' } = {}) {
  const tr = document.querySelector('template').content.firstElementChild.cloneNode(true);
  tr.querySelector('select').value = mode;
  tr.querySelector('.from').value = from;
  tr.querySelector('.to').value = to;
  tr.querySelector('.del').onclick = () => tr.remove();
  tbody.append(tr);
}

async function save() {
  const rules = [...tbody.rows]
    .map(tr => ({ mode: tr.querySelector('select').value, from: tr.querySelector('.from').value.trim(), to: tr.querySelector('.to').value.trim() }))
    .filter(r => r.from && r.to);
  try {
    const addRules = toDnr(rules, Object.values(dnr.ResourceType));
    for (const r of addRules) {
      const { isSupported, reason } = await dnr.isRegexSupported({ regex: r.condition.regexFilter, requireCapturing: true });
      if (!isSupported) throw Error(`Rule ${Math.ceil(r.id / 2)}: regex not supported (${reason})`);
    }
    const old = await dnr.getDynamicRules();
    await dnr.updateDynamicRules({ removeRuleIds: old.map(r => r.id), addRules });
    await chrome.storage.local.set({ rules });
    status.textContent = `Saved ${rules.length} rule(s).`;
  } catch (e) {
    status.textContent = e.message;
  }
}

document.getElementById('add').onclick = () => addRow();
document.getElementById('save').onclick = save;
const { rules = [] } = await chrome.storage.local.get('rules');
rules.forEach(addRow);
if (!rules.length) addRow();
