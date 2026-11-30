# Home-screen widget

## Implementation

- `expo-widgets@58.0.30` (official Expo SDK 58 widgets).
- Plugin config in `app.json` with `enableAndroid: true`.
- Widget name: **TodayWidget** / display name **Lumi Today**.
- Layouts:
  - Android: `widgets/TodayWidget.tsx` (`@expo/ui/jetpack-compose`)
  - iOS: `widgets/TodayWidget.ios.tsx` (`@expo/ui/swift-ui`)
- Shared props: `widgets/types.ts`.
- Data bridge: `utils/widgetData.ts` reads the DB and pushes a snapshot with
  `TodayWidget.updateSnapshot()`.
- Refresh triggers:
  - app start (after the DB opens),
  - task/habit store changes (debounced in `app/_layout.tsx`),
  - app returning to the foreground,
  - notification **Done/Snooze** actions,
  - backup restore.

## Data shown

- Up to 4 open tasks that are due today/overdue or have no due date.
- Up to 4 active habits with today's check-in state.
- Last-updated time.
- Static labels follow the in-app language (English/Hindi) via the snapshot.
- **Quick add** opens `myapp://quick-capture` from the iOS widget via `Link`.
  Android's Expo widgets API does not expose a URL/link action, so Android
  shows “Open Lumi to add” instead.

## Generated native files (Android)

`npx expo prebuild --platform android --no-install` generated:

- `android/app/src/main/java/com/lumi/mobile/TodayWidgetProvider.kt`
- `android/app/src/main/res/xml/today_widget_info.xml`
- `android/app/src/main/res/values/expo_widgets.xml`
- `android/app/src/main/expo-widgets-layout-registry.config.json`
- `<receiver android:name=".TodayWidgetProvider">` in `AndroidManifest.xml`

## Verification

- `npx tsc --noEmit` → 0 errors.
- `npx jest __tests__/utils/widgetData.test.ts __tests__/config/widget.test.ts` → 6 passed.
- Full suite → 377 tests passed.
- `npx expo export --platform android` → Hermes bundle 9.1 MB.
- `npx expo-doctor` → 19/19.
- `npx expo prebuild --platform android` → widget provider + manifest receiver generated.

## Native build blocker

`./android/gradlew.bat :app:assembleDebug` fails with:

```
ERROR: JAVA_HOME is not set and no 'java' command could be found in your PATH.
```

A JDK 17+ and Android SDK are required to compile and run the widget. iOS
widget generation also requires macOS. See `RELEASE.md`.
