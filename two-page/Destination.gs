// تحقق من نوع الوجهة قبل أي إرسال؛ لا تسمح بالسقوط إلى General عند نسيان التوبك.
function destination_(c, target, topicId, propertyName) {
  const chat = telegram_(c, 'getChat', {chat_id: target});
  if (chat.type === 'supergroup' && chat.is_forum) {
    if (topicId === null) throw new Error('هذه مجموعة Topics. أضف ' + propertyName + ' قبل الإرسال.');
  } else if (chat.type === 'channel') {
    if (topicId !== null) throw new Error('هذه قناة بدون Topics؛ احذف ' + propertyName + ' أو صحح معرف المجموعة.');
  } else throw new Error('الوجهة يجب أن تكون قناة أو مجموعة مفعّلًا فيها Topics.');
  const member = telegram_(c, 'getChatMember', {chat_id: chat.id, user_id: Number(c.botId)});
  if (chat.type === 'channel' ? !member.can_post_messages :
      !['administrator', 'creator'].includes(member.status))
    throw new Error('أضف البوت مشرفًا في الوجهة، مع صلاحية نشر الرسائل في حالة القناة.');
  return {chatId: chat.id, topicId: topicId, title: chat.title || ''};
}

function destinationPayload_(destination) {
  const payload = {chat_id: destination.chatId};
  if (destination.topicId !== null && destination.topicId !== undefined)
    payload.message_thread_id = destination.topicId;
  return payload;
}

// تحقق من رد تلجرام أيضًا. عند عدم التطابق نتوقف ولا نعيد الإرسال تلقائيًا.
function verifySent_(result, destination) {
  if (!result || !Number.isSafeInteger(result.message_id) || result.message_id < 1 || !result.chat ||
      String(result.chat.id) !== String(destination.chatId))
    throw new Error('تعذر تأكيد وجهة الرسالة؛ افحص تلجرام قبل إعادة المحاولة.');
  if (destination.topicId !== null && Number(result.message_thread_id) !== destination.topicId)
    throw new Error('رد تلجرام لا يؤكد التوبك المحدد؛ افحص مكان الرسالة قبل إعادة المحاولة.');
}
