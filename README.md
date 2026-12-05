# Daily Quran Publisher for Telegram

Publish a daily Quran reading from Google Apps Script: a page image and Maher Al-Muaiqly’s recitation for each page, followed by a reading poll and a rotating dhikr poll. The publisher saves its progress between runs and checks for uncertain sends before retrying.

## Sample reading: Al-Fatihah (page 1)

<img src="examples/page-001.png" alt="Quran page 1: the seven verses of Surah Al-Fatihah in Arabic" width="360">

**Recitation by Sheikh Maher Al-Muaiqly**

<audio controls preload="none" aria-label="Al-Fatihah recited by Sheikh Maher Al-Muaiqly" src="examples/page-001.mp3"></audio>

[Listen if your README viewer hides the player](https://a-lamloum.github.io/telegram-quran-publisher/). Page image: King Saud University. Audio: EveryAyah.

## Publisher examples

Choose **one folder per Apps Script project**:

| Folder | Telegram destination | Daily reading | Berlin time | Starting page | Dhikr poll choices |
| --- | --- | --- | --- | --- | --- |
| [`one-page`](one-page/) | Channel | 1 page | 06:30 | 1 | 3 options |
| [`two-page`](two-page/) | Channel or forum topic | 2 pages | 21:30 | 1 | 3 options |

Both examples use `2026-10-31` as the earliest posting date, advance after a completed reading, and repeat after page 604. `Config.gs` contains the editable defaults, including the Arabic prayers, image source (King Saud University) and audio source (EveryAyah). Posting times are approximate because Google schedules the triggers.

## Activate a new publisher

**Choose your starting page:** Before running `install` for the first time, open `Config.gs`. Leave `START_PAGE: 1` to begin with Al-Fatihah, or set it to any whole number from 1 to 604. For example, `START_PAGE: 42` starts the one-page publisher on page 42 and the two-page publisher on pages 42 and 43. Changing this setting after installation does not reset saved progress.

1. Create a Telegram bot with **@BotFather**. Add it as an administrator in the destination; for a channel, grant **Post Messages**. Use a separate destination when trying this alongside an existing publisher.
2. Create a project at [Google Apps Script](https://script.google.com/). Copy **all `.gs` files from one folder** into the editor as separate Script files with matching names (the editor adds `.gs`). In **Project Settings**, enable **Show “appsscript.json” manifest file in editor**, then replace the manifest contents with the `appsscript.json` from that folder.
3. In **Project Settings → Script properties**, add `BOT_TOKEN` (from BotFather) and `CHANNEL_ID` (the channel’s `@username` or numeric chat ID). For a forum group, use its numeric chat ID and also set `TOPIC_ID` to the desired thread number, e.g. `2`. Omit `TOPIC_ID` for a channel. Keep credentials in Script Properties, outside the source files.
4. Optional: set `TEST_CHAT_ID` to a separate test destination where the bot is an administrator. For a test forum, also set `TEST_TOPIC_ID`. Run `sendTest` to send a sample there without advancing the reading.
5. Select **`install`** in the editor, click **Run**, and approve Google’s authorization prompt. Run **`showStatus`** to check the next page in the execution log. Under **Triggers**, look for `scheduledTick`. No web-app deployment is required.

## Change the dhikr poll choices

Both publishers default to **1, 5, and 10**. To change the choices for every dhikr poll, edit this one line at the top of your project's `Config.gs` and save:

```javascript
const DHIKR_OPTIONS = ['1', '5', '10'];
```

For example, use `['3', '7', '15']`. Keep each choice in quotes. The next new reading uses the new choices; a reading already in progress keeps its original poll.

## Change the reciter

The audio comes from [EveryAyah’s reciter directory](https://everyayah.com/data/). The page images come from [King Saud University’s Quran website](https://quran.ksu.edu.sa/); changing the voice does not change the images.

1. Choose a reciter on EveryAyah and open their `PageMp3s` folder. This publisher needs one MP3 per **page**, so choose a folder with files such as `Page001.mp3`, rather than individual verse recordings.
2. In your Apps Script project’s `Config.gs`, set `AUDIO_PATTERN` (the recording URL) and `RECITER` (the name shown in Telegram). The example below uses **Maher Al-Muaiqly**, the current default. To use another reciter, replace the EveryAyah folder name and update the displayed name to match.

   ```javascript
   AUDIO_PATTERN: 'https://everyayah.com/data/Maher_AlMuaiqly_64kbps/PageMp3s/Page{padded}.mp3',
   RECITER: 'الشيخ ماهر المعيقلي',
   ```

   Keep `{padded}` in the URL. The script replaces it with the three-digit page number, as in [Maher Al-Muaiqly’s recording of page 014](https://everyayah.com/data/Maher_AlMuaiqly_64kbps/PageMp3s/Page014.mp3).
3. Save `Config.gs`. If you configured a separate test destination, run `sendTest` to hear the new voice. The next scheduled reading uses the saved settings; there is no need to run `install` again or reset your page.

## Operation

- Use `pauseAutomation` and `resumeAutomation` to stop or resume without resetting progress. Re-running `install` in the same project preserves progress. A new project has its own progress and timers.
- If a send cannot be confirmed, run `showStatus`, check Telegram for the indicated message, and follow the log instructions before running `resolveUncertain`. This avoids repeating an already-delivered post.
- The `.gs` files are grouped by feature: scheduling, publishing, post construction, media, Telegram API, state, and administration. Apps Script loads them together. `LegacyRecovery.gs` preserves narrowly targeted recovery commands from the original projects; new installations do not need to run those commands.
