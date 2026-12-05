// أضف BOT_TOKEN و CHANNEL_ID و TEST_CHAT_ID في Project Settings → Script Properties.
// لا تضع التوكن في رابط المتصفح أو سجل التنفيذ أو محادثة عامة.
function settings_() {
  const p = PropertiesService.getScriptProperties();
  const token = p.getProperty('BOT_TOKEN');
  const target = p.getProperty('CHANNEL_ID');
  if (!token || !/^\d+:[\w-]+$/.test(token)) throw new Error('أضف BOT_TOKEN الصحيح في Script Properties.');
  if (!target) throw new Error('أضف CHANNEL_ID: @username أو رقم القناة الخاصة.');
  if (!Number.isInteger(CONFIG.START_PAGE) || CONFIG.START_PAGE < 1 || CONFIG.START_PAGE > 604)
    throw new Error('اضبط START_PAGE من 1 إلى 604.');
  const date = CONFIG.START_DATE;
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date) || isNaN(Date.parse(date)) ||
      new Date(date).toISOString().slice(0, 10) !== date) throw new Error('اضبط START_DATE بصيغة YYYY-MM-DD.');
  if (!/^([01]\d|2[0-3]):[0-5]\d$/.test(CONFIG.PUBLISH_TIME)) throw new Error('وقت النشر غير صالح.');
  Utilities.formatDate(new Date(), CONFIG.TIME_ZONE, 'yyyy-MM-dd');
  if (!Array.isArray(CONFIG.DHIKR) || !CONFIG.DHIKR.length) throw new Error('أضف ذكرًا واحدًا على الأقل.');
  CONFIG.DHIKR.forEach(d => {
    if (!d || typeof d.text !== 'string' || !d.text.trim() || d.text.length > 300)
      throw new Error('راجع نص الذكر: يجب أن يكون نصًا غير فارغ، بحد أقصى 300 حرف.');
    if (!Array.isArray(d.options) || d.options.length < 2 || d.options.length > 12 ||
        d.options.some(o => typeof o !== 'string' || !o.trim() || o.length > 100))
      throw new Error('ضع لكل ذكر options من 2 إلى 12 اختيارًا نصيًا، كل اختيار من 1 إلى 100 حرف.');
    if (new Set(d.options.map(o => o.trim())).size !== d.options.length)
      throw new Error('اختيارات الأعداد داخل استبيان الذكر يجب أن تكون مختلفة.');
  });
  return {token: token, target: target, botId: token.split(':')[0]};
}
