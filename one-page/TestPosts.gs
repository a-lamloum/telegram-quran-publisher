// تجربة حقيقية إلى قناة اختبار منفصلة؛ لا تغير تقدم القناة الأصلية.
function sendTest() {
  withLock_(() => {
    const c = settings_();
    const testId = PropertiesService.getScriptProperties().getProperty('TEST_CHAT_ID');
    if (!testId) throw new Error('أضف TEST_CHAT_ID لقناة اختبار منفصلة والبوت مشرف فيها.');
    const target = telegram_(c, 'getChat', {chat_id: c.target});
    const test = telegram_(c, 'getChat', {chat_id: testId});
    if (String(test.id) === String(target.id)) throw new Error('اختر قناة اختبار مختلفة عن قناة النشر.');
    if (test.type !== 'channel') throw new Error('اختر قناة اختبار.');
    const job = {date: 'تجربة', page: CONFIG.START_PAGE, dhikr: CONFIG.DHIKR[0], step: 0, messageIds: []};
    const media = prepareMedia_(c, job.page, 0);
    while (job.step < 4) {
      const step = job.step;
      const request = requestFor_(job, step, media, test.id);
      const result = performPost_(c, request);
      recordPost_(job, request, result);
      cacheMedia_(c, job.page, step, result);
      if (job.step < 4) Utilities.sleep(1100);
    }
    console.log('أرسلت التجربة إلى قناة الاختبار فقط.');
  });
}
