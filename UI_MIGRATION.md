# UI migration — React Native Reusables + NativeWind

Status: **in progress**. The foundation and the first screens are converted; the
remaining screens still render the legacy StyleSheet components (but already use
the new neutral palette from `themeStore`).

## Stack

- `nativewind@4.2.7` + `tailwindcss@3.4.19`
- RN Reusables primitives copied into `components/ui/`
- `@rn-primitives/*`, `class-variance-authority`, `clsx`, `tailwind-merge`
- `lucide-react-native` via `lib/icons.ts` (per-icon imports)
- Tokens in `global.css`; `tailwind.config.js` maps them to `bg-background`, `text-foreground`, etc.
- App shell primitives in `components/app/` (`Screen`, `ScreenHeader`, `SectionTitle`, `EmptyState`, `IconButton`)

## Converted

| Area | Files |
|---|---|
| Foundation | `babel.config.js`, `metro.config.js`, `global.css`, `tailwind.config.js`, `components.json`, `lib/utils.ts`, `lib/theme.ts`, `lib/icons.ts`, `components/ui/*` |
| Shell | `app/_layout.tsx` (ThemeProvider, PortalHost, color-scheme sync) |
| Screens | `app/index.tsx`, `app/settings.tsx`, `app/notes.tsx`, `app/reflections.tsx` |
| Components | `HomeCard`, `UsageChart`, `OnboardingScreens`, `inputContainer`, `Message`, `InfoContainer`, `ReleaseNotesModal`, `ReflectionPrompt`, `SplashScreen` |
| Theme | `themeStore` palettes updated to shadcn neutral |

## Remaining (legacy StyleSheet)

- Screens: `tasks.tsx`, `habits.tsx`, `task-history.tsx`, `habits-analysis.tsx`,
  `reflection-wall.tsx`, `details.tsx`, `habit/[id].tsx`, `habits/new.tsx`,
  `reflection/[id].tsx`
- Components: `RecentTimeline`, `TaskHistoryChart`, `HabitHistory`,
  `HabitHeatmap`, `HeartAnimation`

## Conventions for the next pass

1. Wrap screens with `<Screen>` and use `<ScreenHeader>`; no `SafeAreaView` / `StatusBar` per screen.
2. Use `Text`, `Button`, `Card`, `Input`, `Dialog`, `Switch`, `Progress`, `Badge`, `Separator` from `components/ui`.
3. Import icons from `@/lib/icons` (never the `lucide-react-native` barrel).
4. Style with tokens: `bg-background`, `bg-card`, `text-foreground`, `text-muted-foreground`, `border-border`, `bg-muted`, `text-destructive`.
5. Keep existing stores, DB calls, notification logic, and testIDs (`input-action`, `reflection-prompt`, `toggle-item-*`, `delete-item-*`).
6. Tests run with the NativeWind Babel transform disabled (see `babel.config.js`); style assertions are not allowed, behaviour/text assertions are.

## Design notes

- Neutral shadcn palette; radius `0.75rem`; cards `rounded-2xl`.
- Primary actions are pill-shaped (`rounded-full`).
- Use `text-xs uppercase tracking-widest text-muted-foreground` for section labels.
- Keep destructive actions in `text-destructive` or the `destructive` button variant.
