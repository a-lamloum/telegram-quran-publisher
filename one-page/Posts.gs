function requestFor_(job, step, media, chatId) {
  const base = {chat_id: chatId, disable_notification: step !== 0};
  const label = 'ورد ' + job.date + ' — صفحة ' + job.page;
  if (step === 0) return {method: 'sendPhoto', payload: Object.assign({}, base,
    {photo: media.photo, caption: label})};
  if (step === 1) {
    if (!job.audioPlaceholderId) return {method: 'sendMessage', payload: Object.assign({}, base,
      {text: 'جارٍ تجهيز التلاوة — ' + label})};
    const cached = typeof media.audio === 'string';
    const payload = {chat_id: chatId, message_id: job.audioPlaceholderId,
      media: {type: 'audio', media: cached ? media.audio : 'attach://recording',
        title: 'الصفحة ' + job.page, performer: CONFIG.RECITER, caption: label}};
    if (!cached) payload.recording = media.audio;
    return {method: 'editMessageMedia', payload: payload};
  }
  if (step === 2) return {method: 'sendPoll', payload: Object.assign({}, base,
    {question: 'الورد اليومي — صفحة ' + job.page + ' — ' + job.date,
      options: [{text: 'قرأت الورد'}, {text: 'استمعت إلى الورد'}],
      is_anonymous: true, type: 'regular', allows_multiple_answers: true})};
  return {method: 'sendPoll', payload: Object.assign({}, base,
    {question: dhikrQuestion_(job.dhikr), options: job.dhikr.options.map(text => ({text: text})),
      is_anonymous: true, type: 'regular', allows_multiple_answers: false})};
}

function performPost_(c, request) {
  if (request.method !== 'editMessageMedia') return telegram_(c, request.method, request.payload);
  const id = request.payload.message_id;
  try {
    const result = telegram_(c, request.method, request.payload);
    if (!result || result.message_id !== id || !result.audio)
      throw new Error('لم يؤكد تلجرام وجود التسجيل في الرسالة ' + id);
    return result;
  } catch (e) {
    if (e.status === 400 && /\bmessage is not modified\b/i.test(e.message)) return {message_id: id};
    throw e;
  }
}

function recordPost_(job, request, result) {
  if (!result || !Number.isSafeInteger(result.message_id) || result.message_id < 1)
    throw new Error(request.method + ' — تعذر التحقق من رقم الرسالة.');
  if (request.method === 'sendMessage') {
    job.audioPlaceholderId = result.message_id;
    return; // تُحفظ الرسالة الآن وتبقى الخطوة نفسها إلى أن تصبح تسجيلًا.
  }
  job.messageIds.push(result.message_id);
  job.step++;
}

function clearInFlight_(job) {
  job.inFlight = null;
  delete job.inFlightMethod;
  delete job.sendStartedAt;
}

function dhikrQuestion_(d) {
  return d.text;
}
