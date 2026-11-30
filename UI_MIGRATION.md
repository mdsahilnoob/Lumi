# UI migration — React Native Reusables + NativeWind

Status: **complete for every route and shared component.**

## Stack

- `nativewind@4.2.7` + `tailwindcss@3.4.19`
- RN Reusables primitives copied into `components/ui/`
- `@rn-primitives/*`, `class-variance-authority`, `clsx`, `tailwind-merge`
- `lucide-react-native` via `lib/icons.ts` (per-icon imports)
- Tokens in `global.css`; `tailwind.config.js` maps them to `bg-background`, `text-foreground`, etc.
- App primitives in `components/app/` (`Screen`, `ScreenHeader`, `SectionTitle`, `EmptyState`, `IconButton`)

## Converted routes

`index`, `tasks`, `habits`, `habits/new`, `habits-analysis`, `habit/[id]`,
`notes`, `details`, `reflections`, `reflection/[id]`, `reflection-wall`,
`task-history`, `settings`, `search`, `weekly-review`, `backup`, `quick-capture`.

## Converted components

`HomeCard`, `UsageChart`, `OnboardingScreens`, `inputContainer`, `Message`,
`InfoContainer`, `ReleaseNotesModal`, `ReflectionPrompt`, `SplashScreen`,
`RecentTimeline`, `TaskHistoryChart`, `HabitHistory`, `HabitHeatmap`,
`HeartAnimation`.

## Features built on top

- Global search across tasks, notes, habits and reflections, with task tags, tag/date filters, saved filters and highlighted matches.
- Pinned tasks and notes, note archive/unarchive, tag manager (rename/merge/delete).
- Quick reschedule presets, duplicate task/note, clear-completed tasks.
- Backup health reminder, recent searches, at-risk habit badges, text size and compact mode.
- Weekly review with shareable image.
- Export/import: full JSON, CSV bundle, AES-256-GCM encrypted `.lumi` file.
- Notification actions: Done / Snooze 10 min (foreground + background).
- Recurring tasks (daily/weekly/monthly/every N days) with next-occurrence cloning.
- Weekly habit goals (1–7 days) with progress bars.
- Accent palette (neutral/blue/emerald/rose/amber).
- Localization foundation (English/Hindi) for Home, Onboarding and Settings.
- Home-screen widget (`expo-widgets`): today's tasks + habit check-ins, updated on store changes/app foreground; iOS quick-add deep link. See `WIDGETS.md`.
- Hindi now covers all route headers, empty states, primary actions, dialogs, charts, weekly review, reflection-wall moods and widget labels; only Luxon-formatted month/weekday names remain English. See `LOCALIZATION.md`.

## Conventions

1. Wrap screens with `<Screen>` and use `<ScreenHeader>`; no per-screen `SafeAreaView` / `StatusBar`.
2. Use `Text`, `Button`, `Card`, `Input`, `Dialog`, `Switch`, `Progress`, `Badge`, `Separator` from `components/ui`.
3. Import icons from `@/lib/icons` (never the `lucide-react-native` barrel).
4. Style with tokens: `bg-background`, `bg-card`, `text-foreground`, `text-muted-foreground`, `border-border`, `bg-muted`, `text-destructive`.
5. Keep stores, DB calls, notification logic, and testIDs (`input-action`, `reflection-prompt`, `toggle-item-*`, `delete-item-*`).
6. Tests run with the NativeWind Babel transform disabled (see `babel.config.js`); assert behaviour/text, not styles.
