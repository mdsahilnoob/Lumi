# Localization

Languages: **English (`en`)**, **Hindi (`hi`)**.
Store: `app/store/languageStore.ts` (persisted).
Dictionary/helper: `utils/i18n.ts` (`useTranslation`, `t(key, params)`).

## Covered

- Home, onboarding, Settings (including the language picker and accents).
- Screen headers/subtitles and empty states for Tasks, Notes, Reflections,
  Search, Weekly review, Backup & restore, Quick capture, Task History,
  Analysis, New Streak, Note details, Reflection wall.
- Primary actions: Save, Cancel, Create, Delete, Done, Share, Export JSON/CSV,
  Export encrypted, Import backup, Next/Skip/Continue.
- Shared components: InputContainer placeholders, ReflectionPrompt hints,
  UpdateModal, RecentTimeline, TaskHistoryChart, HabitHeatmap, InfoContainer.
- Task section labels (Overdue/Today/Tomorrow/No Date/Recurring).

## Tests

- `__tests__/utils/i18n.test.ts` — English/Hindi strings + interpolation.
- `__tests__/screens/localization.test.tsx` — renders Home, Notes, Reflections,
  Tasks and Settings in Hindi and asserts translated headers/cards/sections.
- Full suite: **41 suites / 317 tests**.

## Remaining microcopy

These are still English and are the next incremental pass:

- Habit detail statistics labels and habit creation helper text.
- Task repeat selector labels and edit/delete dialog microcopy.
- Task-history chart legends and Weekly-review prose/insight text.
- Reflection-wall mood names and insight sentences.
- Backup success/error sentences and permission-alert bodies.
- Android widget body text (widget runtime uses static labels).

Translating these requires adding keys to both dictionaries and replacing the
remaining literals; no structural changes are needed.
