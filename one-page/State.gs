function withLock_(fn) {
  const lock = LockService.getScriptLock();
  if (!lock.tryLock(1000)) return;
  try { return fn(); } finally { lock.releaseLock(); }
}

function loadState_() {
  const raw = PropertiesService.getScriptProperties().getProperty(STATE_KEY);
  return raw ? JSON.parse(raw) : null;
}

function saveState_(s) { PropertiesService.getScriptProperties().setProperty(STATE_KEY, JSON.stringify(s)); }

function cleanError_(error, token) {
  return String(error.message || error).split(token).join('[REDACTED]').slice(0, 500);
}
