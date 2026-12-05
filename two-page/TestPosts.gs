// تجربة حقيقية إلى قناة أو مجموعة اختبار منفصلة؛ لا تغير تقدم الوجهة الأصلية.
function sendTest() {
  withLock_(() => {
    const c = settings_();
    const testId = PropertiesService.getScriptProperties().getProperty('TEST_CHAT_ID');
    if (!testId) throw new Error('أضف TEST_CHAT_ID لقناة أو مجموعة اختبار منفصلة والبوت مشرف فيها.');
    const target = telegram_(c, 'getChat', {chat_id: c.target});
    const destination = destination_(c, testId, topicId_('TEST_TOPIC_ID'), 'TEST_TOPIC_ID');
    if (String(destination.chatId) === String(target.id)) throw new Error('اختر وجهة اختبار مختلفة عن مجموعة أو قناة النشر.');
    sendTestSet_(c, destination);
  });
}

// تجربة فورية في القناة أو التوبك الأصلي، دون تغيير تقدم الورد أو الجدولة. تحذف رسائلها يدويًا.
function sendTestToMainChannel() {
  withLock_(() => {
    const c = settings_();
    const destination = destination_(c, c.target, c.topicId, 'TOPIC_ID');
    sendTestSet_(c, destination);
  });
}

function sendTestSet_(c, destination) {
  const job = {date: 'تجربة', pages: pagesFor_(CONFIG.START_PAGE), step: 0, messageIds: [], dhikr: CONFIG.DHIKR[0]};
  const media = prepareMedia_(c, job);
  while (job.step < STEP_NAMES.length) {
    const step = job.step;
    const request = requestFor_(job, step, media, destination);
    const result = performPost_(c, request, destination);
    recordPost_(job, request, result);
    cacheMedia_(c, job, step, result);
    if (job.step < STEP_NAMES.length) Utilities.sleep(1100);
  }
  console.log('أُرسلت التجربة دون تغيير التقدم أو الجدولة إلى: ' + JSON.stringify(destination));
}

// رسالة واحدة فقط لتأكيد مكان التوبك بصريًا، دون تحميل صور أو صوت أو تغيير التقدم.
function sendTopicTest() {
  withLock_(() => {
    const c = connectionSettings_();
    if (c.topicId === null) throw new Error('أضف TOPIC_ID أولًا.');
    const destination = destination_(c, c.target, c.topicId, 'TOPIC_ID');
    const payload = Object.assign(destinationPayload_(destination), {
      text: 'تجربة ربط الورد اليومي ✅\nمعرّف التوبك: ' + destination.topicId + '\nيمكن حذف هذه الرسالة يدويًا.',
      disable_notification: true
    });
    const result = telegram_(c, 'sendMessage', payload);
    verifySent_(result, destination);
    console.log('تم تأكيد الإرسال إلى: ' + JSON.stringify(destination) + '، message_id: ' + result.message_id);
  });
}
