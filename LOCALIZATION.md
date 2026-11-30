# Localization

Languages: **English (`en`)**, **Hindi (`hi`)**.
Store: `app/store/languageStore.ts` (persisted).
Dictionary/helper: `utils/i18n.ts` (`useTranslation`, `t(key, params)`).

## Covered

- Home, onboarding, Settings (including the language picker and accents).
- Screen headers/subtitles and empty states for Tasks, Notes, Reflections,
  Search, Weekly review, Backup & restore, Quick capture, Task History,
  Analysis, New Streak, Note details, Reflection wall, and Streak details.
- Primary actions: Save, Cancel, Create, Delete, Done, Share, Export JSON/CSV,
  Export encrypted, Import backup, Restore, Next/Skip/Continue.
- Habit detail: stats, monthly stats, sharing, archive/unarchive, delete
  confirmation, weekly target, color picker and accessibility labels.
- Task flow: repeat selector, interval input, edit dialog, recurring rows,
  natural-language examples, dismiss/skip labels and accessibility labels.
- Task History + chart: time ranges, totals, averages, day/time legends,
  best day/time and empty states.
- Weekly review summary/share text and the momentum/fresh-start insight.
- Reflection wall: mood names/descriptions, theme tags, stats, monthly shelf,
  capsule/open-book dialogs and energy labels.
- Backup & restore: success messages, restore confirmation, error alerts and
  password placeholders.
- Shared components: InputContainer placeholders, ReflectionPrompt hints,
  UpdateModal, RecentTimeline, TaskHistoryChart, HabitHeatmap, InfoContainer.
- Home-screen widget: static labels (`No tasks for today`, `Open Lumi to add`,
  `+ Quick add`) are sent in the snapshot from the app language.

## Tests

- `__tests__/utils/i18n.test.ts` — English/Hindi strings + interpolation.
- `__tests__/screens/localization.test.tsx` — renders Home, Notes, Reflections,
  Tasks, Settings, New Streak and the task-history chart in Hindi.
- `__tests__/utils/widgetData.test.ts` — English/Hindi widget snapshot labels.
- Full suite: **54 suites / 377 tests**.

## Remaining

- Month and weekday names rendered through Luxon (`MMMM yyyy`, `MMM d`) still
  use English formatting. Making them locale-aware requires setting a Luxon
  locale from the language store; no UI strings are blocked on this.
- User-entered task, note, habit and reflection content is never translated.
