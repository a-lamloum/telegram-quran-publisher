function install() {
  withLock_(() => {
    const c = settings_();
    const bot = telegram_(c, 'getMe', {});
    const chat = telegram_(c, 'getChat', {chat_id: c.target});
    if (chat.type !== 'channel') throw new Error('CHANNEL_ID يجب أن يكون لقناة تلجرام.');
    const member = telegram_(c, 'getChatMember', {chat_id: chat.id, user_id: bot.id});
    if (!member.can_post_messages) throw new Error('أضف البوت مشرفًا بصلاحية نشر الرسائل.');
    let s = loadState_();
    if (s && (String(s.chatId) !== String(chat.id) || s.botId !== c.botId))
      throw new Error('هذا المشروع مرتبط بقناة وبوت آخرين. استخدم مشروعًا جديدًا للقناة الجديدة.');
    if (!s) {
      s = {enabled: true, botId: c.botId, chatId: chat.id, nextPage: CONFIG.START_PAGE,
        completed: 0, lastDate: '', job: null, uncertain: false, retryAt: 0, lastErrorDate: ''};
      saveState_(s);
    }
    const previous = ScriptApp.getProjectTriggers().filter(t => t.getHandlerFunction() === 'scheduledTick');
    const [hour, minute] = CONFIG.PUBLISH_TIME.split(':').map(Number);
    // نافذة Google تمتد 15 دقيقة قبل الدقيقة المحددة وبعدها. أبقها داخل الساعة المطلوبة.
    ScriptApp.newTrigger('scheduledTick').timeBased().atHour(hour)
      .nearMinute(Math.max(15, Math.min(44, minute))).everyDays(1).inTimezone(CONFIG.TIME_ZONE).create();
    previous.forEach(t => ScriptApp.deleteTrigger(t));
    setRetryTimer_(Boolean(s.enabled && s.job && !s.uncertain && s.job.inFlight == null));
    console.log('تم ضبط الموعد اليومي بتوقيت ' + CONFIG.TIME_ZONE + '. التقدم محفوظ.');
  });
}

function setRetryTimer_(needed) {
  const timers = ScriptApp.getProjectTriggers().filter(t => t.getHandlerFunction() === 'retryPending');
  if (needed && timers.length === 0)
    ScriptApp.newTrigger('retryPending').timeBased().everyMinutes(15).create();
  timers.slice(needed ? 1 : 0).forEach(t => ScriptApp.deleteTrigger(t));
}

function scheduledTick() { runPublisher_(false); }

function retryPending() { runPublisher_(true); }
