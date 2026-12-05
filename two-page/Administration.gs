// للحصول على أرقام القنوات والمجموعات والتوبكات: اكتب رسالة جديدة بعد إضافة البوت مشرفًا.
function discoverChats() {
  const token = PropertiesService.getScriptProperties().getProperty('BOT_TOKEN');
  if (!token) throw new Error('أضف BOT_TOKEN أولًا.');
  const updates = telegram_({token: token}, 'getUpdates', {timeout: 0});
  const seen = {};
  updates.forEach(u => {
    const m = u.message || u.edited_message || u.channel_post || u.edited_channel_post;
    if (m) {
      const topicId = m.message_thread_id || null;
      seen[m.chat.id + ':' + topicId] = {id: m.chat.id, title: m.chat.title,
        type: m.chat.type, topicId: topicId,
        topicName: m.forum_topic_created ? m.forum_topic_created.name : undefined};
    }
  });
  console.log(JSON.stringify(Object.values(seen), null, 2));
}

function showStatus() {
  const s = loadState_();
  console.log(s ? JSON.stringify(s, null, 2) : 'لم يُثبَّت التشغيل بعد.');
  if (s && s.job) console.log('الخطوة التالية: ' + (STEP_NAMES[s.job.step] || 'حفظ اكتمال الورد'));
  if (s && s.job && s.job.inFlight != null) {
    const pending = s.job.inFlightMethod === 'sendMessage' ? 'رسالة تجهيز ' + STEP_NAMES[s.job.inFlight] : STEP_NAMES[s.job.inFlight];
    console.log('افحص القناة بحثًا عن ' + pending + ' للصفحتين ' + s.job.pages.join(' و') +
      ' بتاريخ ' + s.job.date + '. إذا كان المنشور موجودًا فاضبط RESOLUTION على SENT: ثم رقم رسالته،' +
      ' وإذا كان غائبًا فاضبطها على NOT_SENT. احفظ الخاصية ثم شغّل resolveUncertain.');
  }
}

function pauseAutomation() { changeEnabled_(false); }

function resumeAutomation() { changeEnabled_(true); }

function changeEnabled_(enabled) {
  withLock_(() => {
    const s = loadState_();
    if (!s) throw new Error('شغل install أولًا.');
    if (enabled && (s.uncertain || (s.job && s.job.inFlight != null)))
      throw new Error('عالج الإرسال غير المؤكد أولًا حسب الدليل.');
    s.enabled = enabled;
    saveState_(s);
    setRetryTimer_(Boolean(enabled && s.job));
  });
}

function resolveUncertain() {
  withLock_(() => {
    const p = PropertiesService.getScriptProperties();
    applyResolution_(loadState_(), (p.getProperty('RESOLUTION') || '').trim());
  });
}

function applyResolution_(s, value) {
  if (!s || !s.job || s.job.inFlight == null) throw new Error('لا يوجد إرسال معلق يحتاج قرارًا.');
  if (s.job.inFlight !== s.job.step) throw new Error('رقم الخطوة المعلقة لا يطابق خطوة الورد. راجع showStatus.');
  if (/^SENT:\d+$/.test(value)) {
    const id = Number(value.slice(5));
    if (!Number.isSafeInteger(id) || id < 1) throw new Error('رقم الرسالة غير صالح.');
    if (s.job.messageIds.includes(id)) throw new Error('هذا الرقم يخص منشورًا محفوظًا بالفعل. أدخل رقم الخطوة المعلقة.');
    if (s.job.inFlightMethod === 'sendMessage') {
      s.job.placeholderId = id;
    } else {
      s.job.messageIds.push(id);
      s.job.step++;
    }
  } else if (value !== 'NOT_SENT') {
    throw new Error('حدد RESOLUTION بقيمة NOT_SENT أو SENT:123 بعد فحص القناة.');
  }
  clearInFlight_(s.job);
  s.uncertain = false;
  s.retryAt = 0;
  s.lastErrorDate = '';
  PropertiesService.getScriptProperties().deleteProperty('RESOLUTION');
  saveState_(s);
  if (s.enabled) setRetryTimer_(true);
  console.log('حُفظ القرار. سيستكمل المشغل الورد إذا كان التشغيل مفعّلًا.');
}
