const DEFAULTS = { blocklist: ['youtube.com', 'instagram.com', 'tiktok.com'] };

function normalizeDomain(d) {
  return String(d || '').trim().toLowerCase().replace(/^https?:\/\//, '').replace(/\/$/, '');
}

function setStatus(msg) { document.getElementById('status').textContent = msg; }

async function load() {
  const stored = await chrome.storage.sync.get(DEFAULTS);
  const blocklist = Array.isArray(stored.blocklist) ? stored.blocklist : DEFAULTS.blocklist;
  document.getElementById('list').value = blocklist.join('\n');
  setStatus('Loaded.');
}

async function save() {
  const raw = document.getElementById('list').value || '';
  const domains = raw.split(/\r?\n/).map(normalizeDomain).filter(Boolean);
  const unique = [...new Set(domains)].slice(0, 500);
  await chrome.storage.sync.set({ blocklist: unique });
  setStatus(`Saved ${unique.length} domains.`);
}

document.getElementById('saveBtn').addEventListener('click', save);

document.getElementById('applyBtn').addEventListener('click', async () => {
  setStatus('Applying…');
  const resp = await chrome.runtime.sendMessage({ type: 'APPLY_RULES' });
  setStatus(resp?.ok ? 'Applied.' : `Error: ${resp?.error || 'unknown'}`);
});

document.getElementById('resetBtn').addEventListener('click', async () => {
  await chrome.storage.sync.set(DEFAULTS);
  await load();
  setStatus('Reset to defaults.');
});

document.getElementById('exportBtn').addEventListener('click', async () => {
  const stored = await chrome.storage.sync.get(DEFAULTS);
  const payload = JSON.stringify({ blocklist: stored.blocklist || DEFAULTS.blocklist }, null, 2);
  await navigator.clipboard.writeText(payload);
  setStatus('Exported JSON to clipboard.');
});

document.getElementById('importBtn').addEventListener('click', async () => {
  const input = document.getElementById('importInput').value.trim();
  if (!input) return setStatus('Paste JSON first.');
  try {
    const parsed = JSON.parse(input);
    const list = Array.isArray(parsed.blocklist) ? parsed.blocklist : null;
    if (!list) return setStatus('Invalid JSON: expected {"blocklist":[...]}');
    const unique = [...new Set(list.map(normalizeDomain).filter(Boolean))].slice(0, 500);
    await chrome.storage.sync.set({ blocklist: unique });
    await load();
    setStatus(`Imported ${unique.length} domains.`);
  } catch {
    setStatus('Invalid JSON.');
  }
});

load();
