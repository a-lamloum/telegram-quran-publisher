function telegram_(c, method, payload) {
  const form = {};
  Object.keys(payload).forEach(k => {
    const v = payload[k];
    form[k] = v && typeof v.getBytes === 'function' ? v :
      (typeof v === 'object' ? JSON.stringify(v) : String(v));
  });
  let response;
  try {
    response = UrlFetchApp.fetch('https://api.telegram.org/bot' + c.token + '/' + method,
      {method: 'post', payload: form, muteHttpExceptions: true, timeoutSeconds: TELEGRAM_TIMEOUT_SECONDS});
  } catch (cause) {
    const detail = cleanError_(cause, c.token);
    const e = new Error(method + ' — ' + detail);
    // رفض خدمة UrlFetch استدعاءً لتجاوز الحصة. أخطاء الشبكة الأخرى تحتاج مراجعة.
    e.safeToRetry = /^(?:Exception:\s*)?Service invoked too many times(?: in a short time| for one day)?:\s*url\s*fetch(?:app)?[.\s]*$/i.test(detail.split(/\. Try /i)[0]);
    throw e;
  }
  const status = response.getResponseCode();
  let body;
  try { body = JSON.parse(response.getContentText()); }
  catch (_) { throw new Error(method + ' — HTTP ' + status + '؛ تعذر قراءة رد تلجرام.'); }
  if (!body || typeof body.ok !== 'boolean') throw new Error(method + ' — HTTP ' + status + '؛ رد تلجرام غير متوقع.');
  if (status === 200 && body.ok === true) return body.result;
  const e = new Error('Telegram ' + method + ': ' + status + ' — ' + (body.description || 'خطأ'));
  e.safeToRetry = status >= 400 && status < 500 && body.ok === false;
  e.status = status;
  e.retryAfter = body.parameters && body.parameters.retry_after;
  throw e;
}
