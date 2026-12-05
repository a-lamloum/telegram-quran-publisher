// تشغيل يدوي بعد فحص القناة. عند وجود التسجيل استعمل SENT: ورقم رسالته الفعلي.
function recoverPage39Audio() {
  const resolution = 'NOT_SENT';
  const resolved = withLock_(() => {
    const s = loadState_();
    const job = s && s.job;
    if (!s || !s.enabled || !s.uncertain || !job || job.date !== '2026-11-24' ||
        job.page !== 39 || job.step !== 1 || job.inFlight !== 1 || job.sendStartedAt ||
        job.messageIds.length !== 1 || job.messageIds[0] !== 157)
      throw new Error('الحالة الحالية لا تطابق توقف تسجيل الصفحة 39 في 24 نوفمبر. شغّل showStatus.');
    applyResolution_(s, resolution);
    return true;
  });
  if (!resolved) throw new Error('يجري فحص آخر. أعد المحاولة بعد انتهائه.');
  scheduledTick();
}
