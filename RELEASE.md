# Release checklist

## 1. Signing (user action required)

The old upload key and its password were committed to the public repository.
Treat them as compromised. Full incident response and history-cleanup steps are
in `SECURITY.md`.

1. Create a new upload key in Play Console → App integrity, or locally with `keytool`.
2. Put the new values in `android/keystore.properties` (gitignored):
   ```
   storeFile=your-upload-key.keystore
   storePassword=…
   keyAlias=…
   keyPassword=…
   ```
3. Copy the new keystore to `android/app/your-upload-key.keystore`.
4. Never commit `*.keystore` or `keystore.properties`.
5. Run `npm run release:check-key`; the release build is blocked while the
   exposed keystore is still configured.

## 2. Android build

Requires a JDK 17+ and Android SDK (not available on the current Windows machine).

```bash
npx expo prebuild --platform android --clean
npx expo run:android --variant release
# or
npx eas-cli build --platform android --profile production
```

`eas.json` is committed with `development`, `preview` and `production` profiles.
EAS requires an Expo login/credentials — the current environment is not logged in.

## 3. iOS build (macOS required)

`ios/` still contains the SDK 52 project because Expo cannot generate iOS files on
Windows. On a Mac:

```bash
npx expo prebuild --platform ios --clean
cd ios && pod install
npx expo run:ios --configuration Release
# or
npx eas-cli build --platform ios --profile production
```

## 4. Device test matrix

- [ ] Cold install → onboarding → Home
- [ ] Add a task with a reminder 2 minutes ahead → notification fires
- [ ] Tap **Done** on the notification → task is completed, other reminders still fire
- [ ] Tap **Snooze 10 min** → notification returns after 10 minutes
- [ ] Reboot the device → pending reminder still fires
- [ ] Enable Do Not Disturb → notification is delivered but silenced
- [ ] Kill the app → daily reflection headless task still runs after 7 PM
- [ ] Complete/uncomplete one task → only that task's notification changes
- [ ] Create a recurring task → completing it creates the next occurrence
- [ ] Set a habit goal, complete days → progress bar and trophy update
- [ ] Export JSON → reinstall app → import JSON → data and reminders restored
- [ ] Export encrypted backup → import with the wrong password fails; correct password works
- [ ] Export CSV bundle → four files are shared
- [ ] Search finds a task, note, habit and reflection
- [ ] Weekly review opens and shares an image
- [ ] Switch language to Hindi → Home, onboarding and Settings update
- [ ] Switch accent color → primary buttons update live
- [ ] Add the **Lumi Today** widget → today's tasks and habit check-ins render
- [ ] Complete a task → widget refreshes within a few seconds
- [ ] Tap the iOS widget quick-add link → opens Quick capture
- [ ] Light/dark/system theme persists after relaunch

## 5. Store submission

- [ ] Version code/name aligned (`app.json` and `android/app/build.gradle`)
- [ ] R8 + resource shrinking enabled (`expo-build-properties`)
- [ ] `allowBackup=false`, blocked storage/overlay permissions
- [ ] Privacy policy mentions version-check network access (no analytics)
- [ ] Updated screenshots for the new UI
- [ ] Internal testing track before production
