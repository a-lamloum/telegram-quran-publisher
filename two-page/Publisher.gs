function runPublisher_(retryOnly) {
  // الحد الأقصى للتنفيذ ست دقائق؛ نترك وقتًا لحفظ رد تلجرام.
  const latestSendStart = Date.now() + (360 - TELEGRAM_TIMEOUT_SECONDS - 30) * 1000;
  withLock_(() => {
    const s = loadState_();
    if (!s || !(s.firstPublishDate || s.manualThrough209) || !s.enabled || s.finished || (retryOnly && !s.job)) {
      if (retryOnly) setRetryTimer_(false);
      return;
    }
    const c = settings_();
    if (s.botId !== c.botId) throw new Error('تغير البوت. استخدم التوكن الخاص بالبوت الأصلي.');
    if (c.topicId !== s.topicId || c.target !== s.boundTarget)
      throw new Error('تغيّر إعداد الوجهة. راجع CHANNEL_ID وTOPIC_ID ثم شغّل install ليتحقق منهما.');
    const destination = {chatId: s.chatId, topicId: s.topicId};
    const now = new Date();
    const today = Utilities.formatDate(now, CONFIG.TIME_ZONE, 'yyyy-MM-dd');
    const clock = Utilities.formatDate(now, CONFIG.TIME_ZONE, 'HH:mm');
    if (s.uncertain || (s.job && s.job.inFlight != null)) {
      setRetryTimer_(false);
      const newlyDetected = !s.uncertain;
      if (newlyDetected) {
        s.uncertain = true;
        s.lastError = 'انتهى التنفيذ السابق قبل حفظ تأكيد الإرسال. راجع القناة ثم شغل showStatus.';
        s.lastErrorAt = new Date().toISOString();
      }
      if (newlyDetected || s.lastErrorDate !== today) {
        s.lastErrorDate = today;
        saveState_(s);
        throw new Error(s.lastError || 'راجع الإرسال المعلق في showStatus.');
      }
      console.warn('التشغيل ينتظر التحقق من آخر منشور. شغّل showStatus.');
      return;
    }
    try {
      const firstDate = s.firstPublishDate || s.manualThrough209.firstDate;
      if (today < firstDate || today < CONFIG.START_DATE || s.lastDate === today) return;
      if (!s.job && clock < CONFIG.PUBLISH_TIME && clock.slice(0, 2) !== CONFIG.PUBLISH_TIME.slice(0, 2)) return;
      // احجز إعادة المحاولة قبل الاتصال الخارجي حتى تبقى متاحة إذا انقطع التنفيذ.
      setRetryTimer_(true);
      if (!s.job) {
        s.job = {date: today, pages: pagesFor_(s.nextPage), step: 0, inFlight: null, messageIds: [],
          dhikr: CONFIG.DHIKR[s.completed % CONFIG.DHIKR.length]};
        saveState_(s);
      }
      const job = s.job;
      if ((job.date === today && clock < CONFIG.PUBLISH_TIME) || Date.now() < s.retryAt) return;
      // ترقية ورد محفوظ بالصيغة القديمة قبل إرسال استبيانه؛ لا نعيد المنشورات السابقة.
      if (job.step < STEP_NAMES.length && (!job.dhikr || !Array.isArray(job.dhikr.options))) {
        job.dhikr = CONFIG.DHIKR[s.completed % CONFIG.DHIKR.length];
        saveState_(s);
      }
      // جهز كل الوسائط التي لم ترسل بعد قبل نشر أي جزء جديد.
      const media = prepareMedia_(c, job);
      while (job.step < STEP_NAMES.length) {
        const step = job.step;
        if (Date.now() >= latestSendStart) {
          console.log('سيستأنف الفحص القادم من خطوة ' + STEP_NAMES[step] + ' للصفحتين ' + job.pages.join(' و'));
          return;
        }
        const request = requestFor_(job, step, media, destination);
        const editing = request.method === 'editMessageMedia';
        if (!editing) {
          job.inFlight = step;
          job.inFlightMethod = request.method;
          job.sendStartedAt = new Date().toISOString();
          try {
            saveState_(s);
          } catch (e) {
            clearInFlight_(job);
            throw e;
          }
        }
        let result;
        try {
          result = performPost_(c, request, destination);
          recordPost_(job, request, result);
        } catch (e) {
          if (editing || e.safeToRetry) {
            clearInFlight_(job);
            s.retryAt = Date.now() + Math.max(900, e.retryAfter || 0) * 1000;
            if (editing && e.status === 400) {
              const type = step % 2 === 0 ? 'photo' : 'audio';
              PropertiesService.getScriptProperties().deleteProperty(mediaInfo_(c, job.pages[Math.floor(step / 2)], type).key);
            }
          } else {
            s.uncertain = true;
          }
          throw e;
        }
        clearInFlight_(job);
        s.retryAt = 0;
        saveState_(s); // احفظ تأكيد الإرسال قبل أي عمل اختياري.
        cacheMedia_(c, job, step, result);
        if (job.step < STEP_NAMES.length) Utilities.sleep(1100);
      }
      s.lastDate = Utilities.formatDate(new Date(), CONFIG.TIME_ZONE, 'yyyy-MM-dd');
      s.lastCompleted = {date: job.date, pages: job.pages, messageIds: job.messageIds, topicId: s.topicId};
      s.completed++;
      s.nextPage = job.pages[1] === 604 ? 1 : job.pages[1] + 1;
      s.finished = job.pages.includes(604) && !CONFIG.REPEAT_AFTER_604;
      s.job = null;
      s.lastErrorDate = '';
      delete s.lastError;
      delete s.lastErrorAt;
      saveState_(s);
      setRetryTimer_(false);
    } catch (e) {
      // ألّا يتضمن الخطأ روابط تحمل التوكن. تنبيهات فشل المشغل يديرها Google.
      if (s.job && s.job.inFlight != null) s.uncertain = true;
      const shouldNotify = s.uncertain || s.lastErrorDate !== today;
      s.lastErrorDate = today;
      s.lastErrorAt = new Date().toISOString();
      const context = s.job ? 'الصفحتان ' + s.job.pages.join(' و') + ' (' + s.job.date + ') — ' : '';
      s.lastError = context + cleanError_(e, c.token);
      saveState_(s);
      if (s.uncertain) setRetryTimer_(false);
      if (shouldNotify) throw new Error(s.lastError);
      console.warn(s.lastError);
    }
  });
}

// يستمر الورد عبر نهاية المصحف: 603 و604، ثم 1 و2.
// إذا بدأ من 604 فسيكون الوجه الثاني صفحة 1، والورد التالي 2 و3.
function pagesFor_(firstPage) {
  if (!Number.isInteger(firstPage) || firstPage < 1 || firstPage > 604)
    throw new Error('رقم بداية الورد غير صالح.');
  return [firstPage, firstPage === 604 ? 1 : firstPage + 1];
}
