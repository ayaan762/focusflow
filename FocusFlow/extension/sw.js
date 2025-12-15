const DEFAULTS = { blocklist: ['youtube.com', 'instagram.com', 'tiktok.com'] };

async function getState() {
  const stored = await chrome.storage.sync.get(DEFAULTS);
  const blocklist = Array.isArray(stored.blocklist) ? stored.blocklist : DEFAULTS.blocklist;
  return { blocklist };
}

function normalizeDomain(d) {
  return String(d || '').trim().toLowerCase().replace(/^https?:\/\//, '').replace(/\/$/, '');
}

function buildRules(domains) {
  const normalized = [...new Set(domains.map(normalizeDomain).filter(Boolean))].slice(0, 500);
  return normalized.map((domain, idx) => ({
    id: 1000 + idx,
    priority: 1,
    action: { type: 'block' },
    condition: { urlFilter: domain, resourceTypes: ['main_frame'] }
  }));
}

async function applyRules() {
  const { blocklist } = await getState();
  const rules = buildRules(blocklist);
  const existing = await chrome.declarativeNetRequest.getDynamicRules();
  const removeRuleIds = existing.map(r => r.id);

  await chrome.declarativeNetRequest.updateDynamicRules({ removeRuleIds, addRules: rules });
  await chrome.storage.local.set({ lastAppliedAt: Date.now(), ruleCount: rules.length });
}

chrome.runtime.onInstalled.addListener(async () => {
  const state = await getState();
  await chrome.storage.sync.set(state);
  await applyRules();
});

chrome.storage.onChanged.addListener(async (changes, areaName) => {
  if (areaName !== 'sync') return;
  if (changes.blocklist) await applyRules();
});

chrome.runtime.onMessage.addListener((msg, sender, sendResponse) => {
  if (msg && msg.type === 'APPLY_RULES') {
    applyRules().then(() => sendResponse({ ok: true })).catch(e => sendResponse({ ok: false, error: String(e) }));
    return true;
  }
});
