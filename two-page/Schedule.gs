function install() {
  const existing = loadState_();
  if (existing && !existing.firstPublishDate) return installAfterPage209();

  const installed = withLock_(() => {
    const c = settings_();
    const dest = destination_(c, c.target, c.topicId, 'TOPIC_ID');
    let s = loadState_();
    if (s && (!s.firstPublishDate || s.botId !== c.botId ||
        String(s.chatId) !== String(dest.chatId) || s.topicId !== dest.topicId))
      throw new Error('Use a separate Apps Script project for each bot and destination.');
    if (!s) {
      s = {enabled: true, botId: c.botId, chatId: dest.chatId, topicId: dest.topicId,
        firstPublishDate: CONFIG.START_DATE, nextPage: CONFIG.START_PAGE, completed: 0,
        lastDate: '', job: null, uncertain: false, retryAt: 0, lastErrorDate: ''};
    }
    s.boundTarget = c.target;
    saveState_(s);
    replaceDailyTrigger_(ScriptApp.getProjectTriggers());
    setRetryTimer_(Boolean(s.enabled && s.job && !s.uncertain && s.job.inFlight == null));
    return true;
  });
  if (!installed) throw new Error('Another operation is running. Run install again when it finishes.');
}

function replaceDailyTrigger_(previous) {
  const [hour, minute] = CONFIG.PUBLISH_TIME.split(':').map(Number);
  ScriptApp.newTrigger('scheduledTick').timeBased().atHour(hour)
    .nearMinute(Math.max(15, Math.min(44, minute))).everyDays(1).inTimezone(CONFIG.TIME_ZONE).create();
  previous.filter(t => t.getHandlerFunction() === 'scheduledTick').forEach(t => ScriptApp.deleteTrigger(t));
}

function firstEvening() { scheduledTick(); }

function setRetryTimer_(needed) {
  const timers = ScriptApp.getProjectTriggers().filter(t => t.getHandlerFunction() === 'retryPending');
  if (needed && timers.length === 0)
    ScriptApp.newTrigger('retryPending').timeBased().everyMinutes(15).create();
  timers.slice(needed ? 1 : 0).forEach(t => ScriptApp.deleteTrigger(t));
}

function scheduledTick() { runPublisher_(false); }

function retryPending() { runPublisher_(true); }
