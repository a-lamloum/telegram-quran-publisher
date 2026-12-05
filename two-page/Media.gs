function mediaInfo_(c, page, type) {
  const pattern = type === 'photo' ? CONFIG.PHOTO_PATTERN : CONFIG.AUDIO_PATTERN;
  const url = pattern.replace('{page}', String(page)).replace('{padded}', String(page).padStart(3, '0'));
  // المصدر ضمن المفتاح حتى لا يرجع تغيير المصدر ملفًا قديمًا من الذاكرة.
  const hash = Utilities.base64EncodeWebSafe(Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256, url));
  return {url: url, key: 'MEDIA_' + c.botId + '_' + type + '_' + hash};
}

function prepareMedia_(c, job) {
  const out = {};
  for (let step = job.step; step < 4; step++) {
    const type = step % 2 === 0 ? 'photo' : 'audio';
    const page = job.pages[Math.floor(step / 2)];
    const info = mediaInfo_(c, page, type);
    const cached = PropertiesService.getScriptProperties().getProperty(info.key);
    out[step] = cached || download_(info.url, type, page);
  }
  return out;
}

function download_(url, type, page) {
  let response;
  try { response = UrlFetchApp.fetch(url, {muteHttpExceptions: true, timeoutSeconds: MEDIA_TIMEOUT_SECONDS}); }
  catch (e) { throw new Error('تعذر تحميل ' + type + ' للصفحة ' + page + ' — ' + e.message); }
  if (response.getResponseCode() !== 200)
    throw new Error('مصدر ' + type + ' للصفحة ' + page + ' أعاد HTTP ' + response.getResponseCode());
  const blob = response.getBlob();
  const mime = String(blob.getContentType() || '').toLowerCase();
  const bytes = blob.getBytes();
  if (type === 'photo' && !/^image\/(png|jpeg)/.test(mime)) throw new Error('المصدر لم يرجع صورة.');
  if (type === 'audio' && !/^audio\/(mpeg|mp3)/.test(mime)) throw new Error('المصدر لم يرجع MP3.');
  if (bytes.length < 1000 || bytes.length > (type === 'photo' ? 10 : 49) * 1024 * 1024)
    throw new Error('حجم ملف ' + type + ' غير مناسب.');
  return blob.setName('Page' + String(page).padStart(3, '0') + (type === 'photo' ? '.png' : '.mp3'));
}

function cacheMedia_(c, job, step, result) {
  if (step > 3) return;
  const type = step % 2 === 0 ? 'photo' : 'audio';
  const page = job.pages[Math.floor(step / 2)];
  const fileId = type === 'photo' ?
    (result.photo && result.photo.length && result.photo[result.photo.length - 1].file_id) :
    (result.audio && result.audio.file_id);
  if (fileId) {
    try { PropertiesService.getScriptProperties().setProperty(mediaInfo_(c, page, type).key, fileId); }
    catch (_) { console.log('لم تحفظ ذاكرة الوسائط؛ الإرسال محفوظ ويمكن متابعة الورد.'); }
  }
}
