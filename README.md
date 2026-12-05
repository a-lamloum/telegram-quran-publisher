# Daily Quran Publisher for Telegram

Publish a daily Quran reading from Google Apps Script: a page image and Maher Al-Muaiqly’s recitation for each page, followed by a reading poll and a rotating dhikr poll. The publisher saves its progress between runs and checks for uncertain sends before retrying.

Choose **one folder per Apps Script project**:

| Folder | Telegram destination | Daily reading | Berlin time | Starting page | Dhikr poll choices |
| --- | --- | --- | --- | --- | --- |
| [`one-page`](one-page/) | Channel | 1 page | 06:30 | 14 | 1, 5, 10 |
| [`two-page`](two-page/) | Channel or forum topic | 2 pages | 21:30 | 195 | 3, 5, 10 |

Both examples use `2026-10-31` as the earliest posting date, advance after a completed reading, and repeat after page 604. `Config.gs` contains the editable defaults, including the Arabic prayers, image source (King Saud University) and audio source (EveryAyah). Posting times are approximate because Google schedules the triggers.

## Activate a new publisher

1. Create a Telegram bot with **@BotFather**. Add it as an administrator in the destination; for a channel, grant **Post Messages**. Use a separate destination when trying this alongside an existing publisher.
2. Create a project at [Google Apps Script](https://script.google.com/). Copy **all `.gs` files from one folder** into the editor as separate Script files with matching names (the editor adds `.gs`). In **Project Settings**, enable **Show “appsscript.json” manifest file in editor**, then replace the manifest contents with the `appsscript.json` from that folder.
3. In **Project Settings → Script properties**, add `BOT_TOKEN` (from BotFather) and `CHANNEL_ID` (the channel’s `@username` or numeric chat ID). For a forum group, use its numeric chat ID and also set `TOPIC_ID` to the desired thread number, e.g. `2`. Omit `TOPIC_ID` for a channel. Keep credentials in Script Properties, outside the source files.
4. Optional: set `TEST_CHAT_ID` to a separate test destination where the bot is an administrator. For a test forum, also set `TEST_TOPIC_ID`. Run `sendTest` to send a sample there without advancing the reading.
5. Select **`install`** in the editor, click **Run**, and approve Google’s authorization prompt. Run **`showStatus`** to check the next page in the execution log. Under **Triggers**, look for `scheduledTick`. No web-app deployment is required.

## Operation

- Use `pauseAutomation` and `resumeAutomation` to stop or resume without resetting progress. Re-running `install` in the same project preserves progress. A new project has its own progress and timers.
- If a send cannot be confirmed, run `showStatus`, check Telegram for the indicated message, and follow the log instructions before running `resolveUncertain`. This avoids repeating an already-delivered post.
- The `.gs` files are grouped by feature: scheduling, publishing, post construction, media, Telegram API, state, and administration. Apps Script loads them together. `LegacyRecovery.gs` preserves narrowly targeted recovery commands from the original projects; new installations do not need to run those commands.
