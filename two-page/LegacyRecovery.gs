// ترحيل مرة واحدة بعد إتمام الصفحة 209 يدويًا في هذا التوبك.
function installAfterPage209() {
  const installed = withLock_(() => {
    const c = settings_();
    const dest = destination_(c, c.target, c.topicId, 'TOPIC_ID');
    const s = loadState_();
    if (!s || s.botId !== c.botId || String(s.chatId) !== String(dest.chatId) ||
        s.topicId !== 2 || dest.topicId !== s.topicId)
      throw new Error('افتح مشروع التوبك 2 الأصلي وراجع BOT_TOKEN وCHANNEL_ID وTOPIC_ID.');
    const now = new Date();
    const today = Utilities.formatDate(now, CONFIG.TIME_ZONE, 'yyyy-MM-dd');
    const tonight = Utilities.parseDate(today + ' ' + CONFIG.PUBLISH_TIME, CONFIG.TIME_ZONE, 'yyyy-MM-dd HH:mm');
    if (!s.manualThrough209) {
      const job = s.job;
      if (s.nextPage !== 207 || !s.uncertain || !job || job.date !== '2026-11-16' ||
          !Array.isArray(job.pages) || job.pages.length !== 2 || job.pages[0] !== 207 || job.pages[1] !== 208 ||
          job.step !== 0 || job.inFlight !== 0 || !Array.isArray(job.messageIds) || job.messageIds.length !== 0 ||
          !s.lastCompleted || !Array.isArray(s.lastCompleted.pages) || s.lastCompleted.pages[1] !== 206)
        throw new Error('تغيّرت حالة الصفحات منذ فحص 207 و208. شغّل showStatus قبل أي ترحيل.');
      const properties = PropertiesService.getScriptProperties();
      const backupKey = STATE_KEY + '_BEFORE_210';
      if (!properties.getProperty(backupKey)) properties.setProperty(backupKey, JSON.stringify(s));
      properties.deleteProperty('RESOLUTION');
      // الساعة 12 ظهرًا بالتوقيت المحلي تبقي حساب يوم الغد صحيحًا عند تبدّل التوقيت.
      const noon = Utilities.parseDate(today + ' 12:00', CONFIG.TIME_ZONE, 'yyyy-MM-dd HH:mm');
      const tomorrow = Utilities.formatDate(new Date(noon.getTime() + 86400000), CONFIG.TIME_ZONE, 'yyyy-MM-dd');
      s.manualThrough209 = {throughPage: 209, recordedAt: now.toISOString(),
        firstDate: now <= tonight ? today : tomorrow};
      s.nextPage = 210;
      s.job = null;
      s.uncertain = false;
      s.retryAt = 0;
      s.lastErrorDate = '';
      delete s.lastError;
      delete s.lastErrorAt;
      s.enabled = true;
    }
    s.boundTarget = c.target;
    saveState_(s);
    const timers = ScriptApp.getProjectTriggers();
    replaceDailyTrigger_(timers);
    // عند التثبيت اليوم قد يبدأ المشغّل اليومي غدًا. احجز موعد الليلة أيضًا.
    if (s.enabled && today === s.manualThrough209.firstDate && s.nextPage === 210 && !s.job &&
        s.lastDate !== today && !timers.some(t => t.getHandlerFunction() === 'firstEvening')) {
      ScriptApp.newTrigger('firstEvening').timeBased().at(new Date(Math.max(tonight.getTime(), Date.now() + 60000))).create();
    }
    setRetryTimer_(Boolean(s.enabled && s.job && !s.uncertain && s.job.inFlight == null));
    console.log('تم ضبط التوبك ' + s.topicId + '. الصفحتان التاليتان: ' + pagesFor_(s.nextPage).join(' و') +
      '. أول موعد بعد الاستعادة: ' + s.manualThrough209.firstDate + '، الساعة ' + CONFIG.PUBLISH_TIME + ' بتوقيت ' + CONFIG.TIME_ZONE);
    return true;
  });
  if (!installed) throw new Error('هناك فحص قيد التشغيل. أعد تشغيل التثبيت بعد انتهائه.');
}
