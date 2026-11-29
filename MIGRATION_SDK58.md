# Expo SDK 58 migration

Branch: `chore/expo-58-migration`

## Versions

| Package | Before | After |
|---|---|---|
| Expo SDK | 52.0.49 | 58.1.0 |
| React Native | 0.76.9 | 0.88.1 |
| React | 18.3.1 | 19.3.0 |
| expo-router | 4.0.22 | 58.0.33 |
| Reanimated | 3.16.7 | 4.7.1 (+ `react-native-worklets` 0.13.0) |
| Gesture Handler | 2.20.2 | 3.3.0 |
| AsyncStorage | 1.23.1 | 2.2.0 (Expo-pinned) |
| Jest / jest-expo | 29 / 52 | 30 / 58 |
| TypeScript | 5.9.3 | 6.0.3 (Expo-pinned) |

## Verified

| Check | Result |
|---|---|
| `npm test -- --ci` | 13 suites, 142 tests passing |
| `npx tsc --noEmit` | 0 errors |
| `npx expo export --platform android` | Hermes bundle produced (6.4 MB) |
| `npx expo-doctor` | 18/20 (see remaining warnings) |

## Native projects

- `android/` was regenerated with `expo prebuild --clean`.
- `ios/` is **still the SDK 52 project**. Expo cannot generate the iOS project on
  Windows. On a Mac (or Linux) run:

  ```bash
  npx expo prebuild --platform ios --clean
  cd ios && pod install
  ```

- An APK/AAB build could not be produced here (no JDK/Android SDK on this
  machine). Run `npx expo run:android` or `eas build` before releasing.

## Signing

- `android/app/lumi-release-key.keystore` is no longer tracked. The file still
  exists locally and is ignored by git.
- Release credentials moved to `android/keystore.properties` (gitignored).
  Template: `android/keystore.properties.example`.
- **Rotate the upload key.** The old keystore and its password are in the public
  repository history; removing them from the working tree does not revoke them.

## Removed unused dependencies

`expo-av`, `@supabase/supabase-js`, `axios`, `react-native-fs`,
`react-native-keyboard-aware-scroll-view`, `react-native-url-polyfill`,
`lottie-react-native`, `@react-native-community/datetimepicker`,
`@react-navigation/native`, `@react-navigation/bottom-tabs`,
`react-test-renderer`, `@types/prettier`, `babel-plugin-module-resolver`,
`supabase`, `@react-native-community/cli`.

## Remaining risks

`expo-doctor` warns about native libraries that are unmaintained or untested on
the New Architecture:

- `react-native-sqlite-storage@6.0.1` — core persistence layer. Verify on device
  before shipping; `expo-sqlite` is the long-term replacement.
- `@brighthustle/react-native-usage-stats-manager@0.1.5` — no New Architecture
  metadata.
- `@notifee/react-native@9.1.8` — marked unmaintained by React Native Directory;
  verify scheduled notifications on device.

## Config changes

- Removed invalid `android.buildType` / `enableProguardInReleaseBuilds` /
  `enableShrinkResources` / `enableR8` keys; R8 + resource shrinking now come
  from `expo-build-properties`.
- `allowBackup` is now `false`.
- Blocked `READ/WRITE_EXTERNAL_STORAGE` and `SYSTEM_ALERT_WINDOW` (re-added by
  native libraries).
- Added the Notifee Maven repository through `plugins/notifee/withNotifee.js` so
  it survives `prebuild --clean`.
- `expo-speech-recognition` upgraded 2.1.5 → 58.0.2.
- `jest-expo` 58 requires `@react-native/jest-preset`.

## Rollback

`main` is unchanged. To discard the migration:

```bash
git checkout main
git branch -D chore/expo-58-migration
```
