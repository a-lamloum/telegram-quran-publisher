function requestFor_(job, step, media, destination) {
  const base = Object.assign(destinationPayload_(destination), {disable_notification: step !== 0});
  if (step < 4) {
    const face = Math.floor(step / 2);
    const page = job.pages[face];
    const label = (face === 0 ? 'الوجه الأول' : 'الوجه الثاني') + ' — صفحة ' + page + ' — ' + job.date;
    const type = step % 2 === 0 ? 'photo' : 'audio';
    if (job.placeholderId == null) return {method: 'sendMessage', payload: Object.assign({}, base,
      {text: (type === 'photo' ? 'جارٍ تجهيز الصورة — ' : 'جارٍ تجهيز التلاوة — ') + label})};
    const cached = typeof media[step] === 'string';
    const item = {type: type, caption: label, media: cached ? media[step] : 'attach://upload'};
    if (type === 'audio') {
      item.title = 'الصفحة ' + page;
      item.performer = CONFIG.RECITER;
    }
    // يحدّد رقم الرسالة داخل المجموعة المنشور نفسه عند التعديل.
    const payload = {chat_id: destination.chatId, message_id: job.placeholderId, media: item};
    if (!cached) payload.upload = media[step];
    return {method: 'editMessageMedia', payload: payload};
  }
  if (step === 4) return {method: 'sendPoll', payload: Object.assign({}, base,
    {question: 'الورد اليومي', options: [{text: 'الوجه الأول'}, {text: 'الوجه الثاني'}],
      is_anonymous: false, type: 'regular', allows_multiple_answers: true})};
  return {method: 'sendPoll', payload: Object.assign({}, base,
    {question: dhikrQuestion_(job.dhikr), options: job.dhikr.options.map(text => ({text: text})),
      is_anonymous: false, type: 'regular', allows_multiple_answers: false})};
}

function performPost_(c, request, destination) {
  if (request.method !== 'editMessageMedia') {
    const result = telegram_(c, request.method, request.payload);
    verifySent_(result, destination);
    return result;
  }
  const id = request.payload.message_id;
  try {
    const result = telegram_(c, request.method, request.payload);
    verifySent_(result, destination);
    if (result.message_id !== id || !result[request.payload.media.type])
      throw new Error('لم يؤكد تلجرام وجود الوسائط في الرسالة ' + id);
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
    job.placeholderId = result.message_id;
    return; // تُحفظ الرسالة الآن وتبقى الخطوة نفسها إلى أن تكتمل الوسائط.
  }
  delete job.placeholderId;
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
