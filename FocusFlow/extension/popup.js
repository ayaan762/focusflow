async function refresh() {
  const { lastAppliedAt, ruleCount } = await chrome.storage.local.get({ lastAppliedAt: 0, ruleCount: 0 });
  document.getElementById('countPill').textContent = `${ruleCount} rules active`;
  document.getElementById('status').textContent = lastAppliedAt ? `Last applied: ${new Date(lastAppliedAt).toLocaleString()}` : 'Not applied yet.';
}

document.getElementById('optionsBtn').addEventListener('click', () => chrome.runtime.openOptionsPage());

document.getElementById('applyBtn').addEventListener('click', async () => {
  const status = document.getElementById('status');
  status.textContent = 'Applying…';
  const resp = await chrome.runtime.sendMessage({ type: 'APPLY_RULES' });
  status.textContent = resp?.ok ? 'Applied.' : `Error: ${resp?.error || 'unknown'}`;
  refresh();
});

refresh();
