# Lumi — Test Plan

Version: 1.1 · App under test: Lumi (`com.lumi.mobile`) · Platforms: Android, iOS

This document covers **manual QA** and maps the **automated Jest suite** to the same
behaviour. Test IDs are stable — reference them in bug reports and PRs.

---

## 1. Scope

| In scope | Out of scope |
|---|---|
| Tasks, recurring reminders, habits, notes/memories, reflections | Server-side API (`lumi-server`) — no client code uses it today |
| Notifications (schedule, cancel, permission, reboot) | Native Android/iOS build tooling (covered by release checklist) |
| Onboarding, settings, theme, update prompt | App Store / Play Store listing assets |
| Local SQLite persistence, upgrade, backup behaviour | Third-party SDK internals (Notifee, Notifee alarm manager) |
| Accessibility, performance with large datasets, privacy | |

## 2. Test environments

| Env | Device / OS | Notes |
|---|---|---|
| E1 | Pixel 6, Android 14 | Primary. Exact alarms allowed. |
| E2 | Android 12, low-RAM device | Doze / battery saver tests. |
| E3 | iPhone 13, iOS 17 | Notifee + speech permission behaviour. |
| E4 | 5" Android (360×640) | Small-screen layout. |
| E5 | Android 15 | 16 KB page-size build, edge-to-edge. |
| T1 | Device set to **IST** | Reference timezone. |
| T2 | Device set to **America/New_York** | Timezone regression. |
| T3 | Device set to **Pacific/Kiritimati (UTC+14)** | Date-line edge cases. |

Common setup: fresh install (clear app data), notifications allowed, usage-access
granted (Android), device clock set to automatic.

## 3. Entry / exit criteria

**Entry:** debug or release build installs and reaches onboarding.

**Exit:** all P0 cases pass; no open P0/P1 defects; automated suite green;
known defects listed in §8 remain documented and ticketed.

---

## 4. Automated suite

| Item | Detail |
|---|---|
| Runner | Jest 29 + `jest-expo` (already a dev dependency) |
| Setup | `jest.setup.js` fakes SQLite, Notifee, AsyncStorage, speech, background-fetch, device-info, version-check |
| Command | `npm test` (CI: `npm run test:ci`) |
| Location | `__tests__/**` |
| Timezone assumption | IST. Scheduling assertions are skipped when the runner is not UTC+05:30 |

| Suite | File | Covers |
|---|---|---|
| Natural-language parsing | `__tests__/utils/taskParser.test.ts` | default 9 PM reminder, title cleanup, daily/weekly/monthly recurrence, midnight defect |
| Date formatting | `__tests__/utils/commons.test.ts` | Today/Tomorrow labels, 12-hour clock, IST rendering |
| Database layer | `__tests__/utils/database.test.ts` | table creation, CRUD parameter binding, JSON columns, task/memory tags, boolean columns, archived habits, deletes |
| Recurrence + scheduling | `__tests__/utils/notifications.test.ts` | `computeNextOccurrence`, trigger timestamp, permission flow, month-end defect |
| Tool layer | `__tests__/utils/tools.test.ts` | `clientTools` task/memory/habit/reflection/recurring/usage CRUD, notification side effects |
| Reflection reminder service | `__tests__/utils/reflectionReminder.test.ts` | preference gating, 9 PM boundary, dedupe, cancel-all defect |
| Version checker | `__tests__/utils/versionChecker.test.ts` | 24 h cache, `.dev` bundle ids, store updates, silent failures |
| Usage stats | `__tests__/utils/usageStats.test.ts` | platform gating, permission prompt, 24 h / 7 d windows, native errors |
| Responsive sizing | `__tests__/utils/responsive.test.ts` | width/height scaling breakpoints |
| Stores | `__tests__/store/*.test.ts` | task, habit, memory, reflection, recurring, usage, user, theme, message, saved search filters |
| Hooks | `__tests__/hooks/*.test.tsx` | `useTheme`, `useVoiceRecognition` permissions/events |
| Components | `__tests__/components/*.test.tsx` | all shared components, including gestures, calendar, charts, modal, highlighted text |
| Screens | `__tests__/screens/routes.test.tsx` | smoke tests for 17 routes (onboarding branch covered separately, search/weekly/backup/quick-capture included) |
| Search & tags | `__tests__/utils/search.test.ts`, `__tests__/screens/search.test.tsx`, `__tests__/screens/tasks-tags.test.tsx`, `__tests__/screens/notes-pin.test.tsx`, `__tests__/store/searchFilterStore.test.ts` | tag parsing, date ranges, matching, saved filters, task pin/filter, note pin/archive |
| Appearance & health | `__tests__/utils/textScale.test.ts`, `__tests__/utils/backupHealth.test.ts`, `__tests__/utils/habitInsights.test.ts`, `__tests__/store/recentSearchStore.test.ts` | text scaling, backup age/reminders, habit risk, recent searches |
| Backup & restore | `__tests__/utils/exportImport.test.ts` | JSON/CSV export, AES encryption, restore, notification rescheduling |
| Notification actions | `__tests__/utils/notificationActions.test.ts` | Done / Snooze 10 min handling |
| Localization | `__tests__/utils/i18n.test.ts`, `__tests__/screens/localization.test.tsx` | English/Hindi strings, interpolation, Hindi screen rendering |
| Home-screen widget | `__tests__/utils/widgetData.test.ts`, `__tests__/config/widget.test.ts` | snapshot data, plugin config, generated Android provider |

Current run: **54 suites / 377 tests**. Statement coverage: **62%+** (run
`npm run test:ci` for the exact table). The remaining uncovered code is native
shell/config and UI branches that require a device.

Pass/fail legend: **P0** blocks release, **P1** must fix next release, **P2** polish.

---

## 5. Manual test suites

### 5.1 Onboarding — ONB

| ID | Pri | Precondition | Steps | Expected result |
|---|---|---|---|---|
| ONB-01 | P0 | Fresh install | Launch app | Splash → onboarding; no crash; no blank screen |
| ONB-02 | P0 | On ONB-01 | Enter `Ada`, tap Continue | Home shows “Hello Ada”; relaunch skips onboarding |
| ONB-03 | P1 | On onboarding username step | Tap Continue with empty field | Continue disabled; no navigation |
| ONB-04 | P1 | On onboarding username step | Enter only spaces | Treated as empty; no onboarding completion |
| ONB-05 | P1 | Fresh install | Observe permission prompts | Microphone/notification prompts are contextual, not fired before onboarding explains them *(known defect: mic prompt fires at launch)* |
| ONB-06 | P2 | Any | Rotate device | Layout stays portrait; no clipped text |
| ONB-07 | P1 | Onboarding completed | Set username to 60 characters in Settings | No overflow in header; persisted after relaunch |

### 5.2 Home & usage chart — HOM

| ID | Pri | Precondition | Steps | Expected result |
|---|---|---|---|---|
| HOM-01 | P0 | Onboarded | Launch app | Greeting, 4 cards (Tasks/Notes/Streaks/Reflections), usage chart render |
| HOM-02 | P0 | Usage access denied | Open Home | Chart shows permission CTA; tapping opens Android usage-access settings |
| HOM-03 | P1 | Usage access granted, apps used today | Open Home | Top-3 apps by foreground time, descending |
| HOM-04 | P1 | Fresh day, no usage | Open Home | Chart shows empty state, not a crash |
| HOM-05 | P2 | Home | Tap each card | Routes to Tasks, Notes, Habits, Reflections respectively |
| HOM-06 | P2 | Home | Tap settings icon | Settings opens; back returns to Home |
| HOM-07 | P1 | Home | Background app 4+ hours, return | Data refreshes without duplicate rows |

### 5.3 Tasks — TSK

| ID | Pri | Precondition | Steps | Expected result |
|---|---|---|---|---|
| TSK-01 | P0 | Tasks screen | Enter `Buy milk`, submit | Task appears with title “Buy milk”; persisted after relaunch |
| TSK-02 | P0 | Tasks | Enter `Call mom tomorrow at 5pm` | Title “Call mom”; due/reminder set for tomorrow 17:00 |
| TSK-03 | P1 | Tasks | Enter `at 6pm buy groceries` | Title “buy groceries”; no leftover “at 6pm” |
| TSK-04 | P1 | Tasks | Enter `###` or `'); DROP TABLE tasks;--` | Stored and displayed literally; task list still loads |
| TSK-05 | P1 | Tasks | Enter 500-character title | Input accepted; row wraps or truncates without layout break |
| TSK-06 | P0 | One task | Tap checkbox | Checkbox fills, title struck through; relaunch keeps “done” |
| TSK-07 | P0 | Completed task | Tap checkbox again | Returns to todo; `completed_at` cleared (history excludes it) |
| TSK-08 | P1 | Task | Swipe right 15–29% | Row snaps open; delete affordance visible |
| TSK-09 | P0 | Task | Swipe right >30% | Row animates out and task is deleted; relaunch confirms |
| TSK-10 | P1 | Task | Double-tap title | Inline editor focused with current title |
| TSK-11 | P1 | Inline editor | Change title, dismiss keyboard | Title saved once; no duplicate save alert |
| TSK-12 | P1 | Inline editor | Cancel/back without changes | Original title retained |
| TSK-13 | P0 | Two tasks with reminders | Delete the first task | Only that task’s reminder is cancelled; the second still fires *(known defect: all notifications are cancelled)* |
| TSK-14 | P1 | Empty list | Open Tasks | Friendly empty state, no infinite spinner |
| TSK-15 | P2 | 300 tasks | Scroll and complete items | Scrolling stays responsive; no blank cells |
| TSK-16 | P1 | Tasks screen | Pull to refresh | List re-sorts; no duplicates |
| TSK-17 | P1 | Task with reminder | Complete task, then reopen as todo | Notification is cancelled on completion and re-armed on reopen |

### 5.4 Recurring reminders — REC

| ID | Pri | Precondition | Steps | Expected result |
|---|---|---|---|---|
| REC-01 | P0 | Tasks | Enter `Take meds every day at 9pm` | Recurring reminder created; next occurrence today/tomorrow 21:00 |
| REC-02 | P1 | Tasks | Enter `Water plants every 3 days at 8am` | Rule `every_n_days`, interval 3, 08:00 |
| REC-03 | P1 | Tasks | Enter `Call mom every Monday at 7pm` | Weekly on Monday 19:00 |
| REC-04 | P1 | Tasks | Enter `Pay rent every month on the 5th at 9am` | Monthly, day 5, 09:00 |
| REC-05 | P1 | Recurring reminder | Tap Skip next | Next occurrence advances by exactly one rule period |
| REC-06 | P0 | Recurring reminder due | Let it fire, open app, log a reflection | Next occurrence advances once (not skipped or repeated) |
| REC-07 | P2 | Recurring reminder | Update title/time | Notification re-scheduled at the new time; old one gone |
| REC-08 | P1 | Recurring reminder | Delete it | No further notifications |
| REC-09 | P1 | `every day at 12am` | Create reminder | Fires at midnight *(known defect: stored as 09:00)* |
| REC-10 | P2 | `every 2 weeks` | Create reminder | Either supported or clearly rejected; no silent no-op |

### 5.5 Notifications — NOT

| ID | Pri | Precondition | Steps | Expected result |
|---|---|---|---|---|
| NOT-01 | P0 | Fresh install | Create first task with a reminder | Permission requested once; on grant, reminder scheduled |
| NOT-02 | P0 | Permission denied | Create task with reminder | Clear error shown; task is not silently lost |
| NOT-03 | P0 | Reminder 2 min ahead | Lock device, wait | Notification arrives within ±1 min with correct title/body |
| NOT-04 | P1 | Reminder 2 min ahead | Force-stop app before trigger | Notification still arrives (headless task registered; device verify) |
| NOT-05 | P1 | Reminder pending | Reboot device | Trigger survives reboot (Notifee boot receiver) |
| NOT-06 | P1 | Reminder pending | Enable Do Not Disturb | Notification is delivered but silenced per OS policy |
| NOT-07 | P1 | Battery saver on | Wait for trigger | Exact alarm still fires; no delay beyond 1 min |
| NOT-08 | P0 | Two reminders at different times | Complete one task | The other reminder still fires *(known defect)* |
| NOT-09 | P0 | Reflection already logged today | Open app | Existing task reminders are NOT cancelled *(known defect: startup cancel-all)* |
| NOT-10 | P1 | Device TZ = America/New_York | Create 9 PM reminder | Fires at 9 PM **local**, not 9 PM IST *(known defect)* |
| NOT-11 | P1 | Device date = 10 Feb | Create 31 Mar reminder | Fires 31 Mar, not 3 Mar *(known defect)* |
| NOT-12 | P1 | Notification | Tap notification | App opens on the relevant screen without duplicate instances |
| NOT-13 | P2 | 10+ pending reminders | Open notification settings | Grouped sanely; all cancellable |

### 5.6 Habits — HAB

| ID | Pri | Precondition | Steps | Expected result |
|---|---|---|---|---|
| HAB-01 | P0 | Habits | Add “Read” with no colour | New habit with a pastel colour, appended last |
| HAB-02 | P0 | Habit | Tap today’s cell | Fills; survives relaunch |
| HAB-03 | P1 | Habit | Tap same cell again | Unfills; survives relaunch |
| HAB-04 | P1 | Habit | Rapidly tap a cell 5× | Final state is consistent with DB (no lost toggle) |
| HAB-05 | P1 | Habit | Open detail → previous month (Feb 2024) | 29 day cells; leap day selectable |
| HAB-06 | P1 | Habit | Change colour | New colour applied everywhere (list, detail, heatmap) |
| HAB-07 | P1 | Habit | Reorder mode → drag → save | Order persists after relaunch |
| HAB-08 | P1 | Habit | Archive | Removed from active list; appears under archived |
| HAB-09 | P1 | Archived habit | Unarchive | Returns to active list at the end |
| HAB-10 | P1 | Habit with streak | Open analysis | Completion %/streak matches the heatmap |
| HAB-11 | P2 | Heatmap | Share as image | Share sheet opens with a readable PNG |
| HAB-12 | P0 | Habit | Delete | Immediately removed; no orphan completions after relaunch |
| HAB-13 | P2 | 12 habits | Open Habits | No layout overflow; scroll works |

### 5.7 Reflections — REF

| ID | Pri | Precondition | Steps | Expected result |
|---|---|---|---|---|
| REF-01 | P0 | Reflections | Add “Good day” for today | Card appears at top; persisted |
| REF-02 | P0 | Already wrote today | Add “Evening note” | Appends to today’s entry separated by a blank line; no duplicate card |
| REF-03 | P1 | Reflection card | Edit content | Updated in list and detail |
| REF-04 | P1 | Reflection card | Delete | Removed; reminder service re-evaluates |
| REF-05 | P1 | No reflection today, 8 PM | Wait until 9 PM | Daily reflection notification fires |
| REF-06 | P1 | Reflection logged today | Wait until 9 PM | No reflection notification |
| REF-07 | P1 | Reflections disabled in Settings | Wait until 9 PM | No reflection notification; no other reminders cancelled |
| REF-08 | P1 | Reflection wall | Open wall with 30 entries | Word-cloud/mood visualisation renders without jank |
| REF-09 | P2 | Reflection detail | Share | Share sheet opens |
| REF-10 | P1 | 2 AM | Create a reflection | Assigned to the correct calendar day in IST |

### 5.8 Notes / memories — MEM

| ID | Pri | Precondition | Steps | Expected result |
|---|---|---|---|---|
| MEM-01 | P0 | Notes | Add note with 1 tag | Appears newest-first; tag rendered |
| MEM-02 | P1 | Notes | Add note with 5 tags | All tags render or overflow gracefully |
| MEM-03 | P1 | Notes | Edit title/content/tags | Changes persist after relaunch |
| MEM-04 | P1 | Notes | Delete | Removed; no crash if list becomes empty |
| MEM-05 | P1 | 50 notes | Search for a keyword | Matches title, content and tags; case-insensitive |
| MEM-06 | P2 | Notes | Add note with emoji and line breaks | Preserved exactly |
| MEM-07 | P1 | Notes | Kill app mid-save | No partial/corrupt row on relaunch |

### 5.9 Settings & theme — SET

| ID | Pri | Precondition | Steps | Expected result |
|---|---|---|---|---|
| SET-01 | P1 | Settings | Change username | Home greeting updates; persists |
| SET-02 | P1 | Settings | Set username empty | Alert “Username cannot be empty”; no write |
| SET-03 | P1 | Settings | Toggle Theme: Light / Dark / System | Immediate theme change on every screen |
| SET-04 | P1 | Dark mode | Relaunch | Dark theme restored |
| SET-05 | P1 | System theme = dark, app mode = System | Toggle OS theme | App follows without restart |
| SET-06 | P1 | Settings | Toggle reflection reminders off/on | Persisted; notification behaviour follows |
| SET-07 | P2 | Settings | Tap support / privacy links | Opens browser or in-app sheet; no dead link |
| SET-08 | P2 | Settings | Open local-model section | Hidden or clearly marked unavailable (feature is disabled in code) |

### 5.10 Update prompt — UPD

| ID | Pri | Precondition | Steps | Expected result |
|---|---|---|---|---|
| UPD-01 | P1 | Older installed version | Launch with network | Update modal appears after ~3 s; store button opens listing |
| UPD-02 | P1 | Update modal | Dismiss | Not shown again for that version; re-shown for a newer version |
| UPD-03 | P1 | Offline launch | Launch app | No crash; update check fails silently |
| UPD-04 | P2 | Up-to-date install | Launch | No modal; check runs at most once per 24 h |

### 5.11 Data, upgrade & privacy — DAT / PRV

| ID | Pri | Precondition | Steps | Expected result |
|---|---|---|---|---|
| DAT-01 | P0 | Data in all modules | Kill and relaunch | All data intact |
| DAT-02 | P0 | Previous app version with data | Install new build over it | Tables migrate; no data loss |
| DAT-03 | P1 | Data present | Clear app data | App returns to onboarding; DB recreated |
| DAT-04 | P1 | Android | `adb backup` / cloud backup | Personal DB is **not** exported *(known defect: allowBackup=true)* |
| DAT-05 | P1 | Two accounts/devices | — | Data never syncs; no network calls with personal content |
| DAT-06 | P2 | Device storage full | Save a task | Graceful error, no crash |
| PRV-01 | P0 | Release build | Inspect manifest | No CAMERA/BLUETOOTH/storage/overlay permissions *(known defect)* |
| PRV-02 | P0 | Release APK | Search strings for `sk-`, keystore passwords | No secrets embedded |
| PRV-03 | P1 | Release | Monitor network | Only Play Store version check (and model download if enabled); no OpenAI traffic |
| PRV-04 | P1 | Privacy policy | Compare with actual behaviour | Statements match (currently overstates “no internet”) |

### 5.12 Accessibility — A11Y

| ID | Pri | Precondition | Steps | Expected result |
|---|---|---|---|---|
| A11Y-01 | P1 | TalkBack/VoiceOver on | Swipe through Home | Every icon button has a spoken label *(currently 0 labels)* |
| A11Y-02 | P1 | OS font size = largest | Open Tasks/Habits | Text scales; nothing clipped or overlapping |
| A11Y-03 | P1 | TalkBack | Complete a task | Checkbox announces checked/unchecked state |
| A11Y-04 | P2 | Colour-blind simulation | Habits | Completion is distinguishable without colour alone |
| A11Y-05 | P2 | Switch access | Navigate Home → Settings | Focus order is logical; no focus traps |

### 5.13 Performance & stability — PERF

| ID | Pri | Precondition | Steps | Expected result |
|---|---|---|---|---|
| PERF-01 | P1 | 1,000 tasks / 1 year of habits | Cold start | Home interactive < 3 s on mid-range device |
| PERF-02 | P1 | 1,000 tasks | Scroll task list | ≥ 50 FPS; no dropped-frame stutter |
| PERF-03 | P2 | 500 reflections | Open reflection wall | Renders < 2 s; memory stable |
| PERF-04 | P1 | 30 min session | Navigate all screens repeatedly | No memory growth trend; no duplicate background-fetch configs |
| PERF-05 | P0 | Any | Trigger an error path (deny permission, delete DB) | No red screen / unhandled rejection in release |

### 5.14 Release checklist — REL

| ID | Pri | Check | Expected |
|---|---|---|---|
| REL-01 | P0 | `versionName` / `versionCode` / `app.json` version / iOS version | All aligned |
| REL-02 | P0 | Release APK/AAB | R8/Proguard + resource shrinking enabled *(currently off)* |
| REL-03 | P0 | Signing key | New key after rotation; not in repo |
| REL-04 | P1 | `newArchEnabled` + all native modules | App launches on a clean device |
| REL-05 | P1 | 16 KB page-size requirement (Android 15) | App installs and runs |
| REL-06 | P1 | Fresh install → full journey | No dev-only logs or debug DB flag in release |

---

## 6. Known defects (regression candidates)

| ID | Defect | Status |
|---|---|---|
| DEF-01 | Global notification cancel wiped other reminders | **Fixed** — deterministic `task-<id>`, `recurring-<id>`, `daily_reflection_reminder` ids; cancel-by-id everywhere |
| DEF-02 | All dates pinned to Asia/Kolkata | **Fixed** — local device timezone throughout |
| DEF-03 | Month-end reminder shifted by days | **Fixed** — `scheduledTime.toMillis()`; covered in `notifications.test.ts` |
| DEF-04 | Midnight parsed as 09:00 | **Fixed** — `isCertain('hour')`; covered in `taskParser.test.ts` |
| DEF-05 | R8/shrink flags ignored | **Fixed** — `expo-build-properties` |
| DEF-06 | Android backup exposes DB | **Fixed** — `allowBackup: false` |
| DEF-07 | Headless background fetch not registered | **Fixed** — root `index.js` registers the headless task |
| DEF-08 | Release keystore + password committed | **Mitigated** — key untracked/gitignored; **rotate the upload key** |
| DEF-09 | No accessibility labels | **Partial** - new UI ships labels; device TalkBack audit remains |
| DEF-10 | Unused dangerous permissions | **Fixed** — `blockedPermissions` |
| DEF-11 | Update modal re-appeared after "Maybe Later" | **Fixed** — dismissed version is respected |
| DEF-12 | Memory updates nulled columns via `undefined` | **Fixed** — only defined fields are written |
| DEF-13 | Dynamic SQL column names accepted arbitrary keys | **Fixed** — per-table column allowlist |

The regression tests for DEF-01/03/04/11/12/13 are normal passing tests now (no
more `test.failing`). Manual cases TSK-13, NOT-04/08/09/10/11 and REC-09 should be
re-run on a device to close them.

---

## 7. Traceability (review → tests)

| Review finding | Test IDs |
|---|---|
| Notification cancel-all | TSK-13, NOT-08, NOT-09 |
| Hardcoded IST / scheduling math | NOT-10, NOT-11, REF-10, DEF-02/03 |
| Ignored build flags | REL-02 |
| Keystore / secrets | PRV-02, REL-03 |
| allowBackup | DAT-04 |
| Unused permissions | PRV-01 |
| Background fetch headless | NOT-04 |
| Midnight parser bug | REC-09 |
| Store silent failures | TSK-13, TSK-16 |
| No accessibility | A11Y-01…05 |
| Dead code / disabled local model | SET-08 |
| Version drift | REL-01 |

---

## 8. Bug report format

```
Title: [TSK] Completing one task cancels all reminder notifications
ID: TSK-13 (fails)
Build: 1.10.1 (23) · Android 14 · E1
Preconditions: two tasks with reminders at 18:00 and 19:00
Steps:
  1. Complete the 18:00 task.
  2. Wait for 19:00.
Expected: second reminder fires.
Actual: no notification; notifee trigger queue empty.
Evidence: screen recording + `adb shell dumpsys alarm | grep lumi`
Severity: P0
```
