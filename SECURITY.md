# Security and release-key rotation

## Incident summary

The release signing keystore and its passwords were committed to this public
repository in the first app commit:

- Commit: `d40c6c1` — “first app commit” (2026-11-29)
- Keystore: `android/app/lumi-release-key.keystore`
- Passwords/alias: hardcoded in `android/app/build.gradle`

Commit `0c064d4` removed them from the working tree, but **Git history still
contains them**. The current local `android/app/lumi-release-key.keystore` is
byte-identical to the leaked file, so it must never be used for another build.

No secret values belong in this document, code, CI logs or issues.

## 1. Rotate the key (required)

Treat the old key as compromised even if you believe nobody found it.

### Check Play App Signing first

Play Console → **Setup → App integrity → App signing**:

- **Play App Signing enabled** — the exposed key is an upload key. Request an
  **upload key reset**, generate a new key, and upload its public certificate.
- **Play App Signing not enabled** — the exposed key may be your app-signing
  key. Contact Google Play Developer Support before uploading another build.
  Do not reuse the old key.
- **App not published yet** — generate a new key before the first upload.

Also review the release dashboard and App Bundle Explorer for uploads you did
not make.

### Generate a new upload key

Requires JDK 17+ (`keytool`). Keep the keystore outside the repository, or in a
gitignored path.

```powershell
keytool -genkeypair -v -storetype PKCS12 `
  -keystore "$env:USERPROFILE\.android\lumi-upload-key.p12" `
  -alias lumi-upload -keyalg RSA -keysize 2048 -validity 10000
```

Let `keytool` prompt for the passwords; do not put them in shell history.
Back up the keystore and passwords in a password manager.

Update the gitignored `android/keystore.properties`:

```properties
storeFile=C:/Users/<you>/.android/lumi-upload-key.p12
storePassword=<new password>
keyAlias=lumi-upload
keyPassword=<new password>
```

Update EAS/CI credentials as well. Then verify:

```powershell
npm run release:check-key
```

The command fails if the configured keystore is the exposed file. After the new
key is registered, delete the old local keystore and old backup copies.

## 2. Clean the Git history

Rotation is the real fix; history cleanup prevents future scans from finding the
old material. It rewrites commit IDs and requires a force-push.

1. Back up the repository and coordinate any collaborators.
2. Install `git-filter-repo` (`pip install git-filter-repo`).
3. Remove `android/app/lumi-release-key.keystore` from all commits.
4. Replace the old password strings in the historical `android/app/build.gradle`
   with `***REMOVED***` using `--replace-text`.
5. Force-push all branches and tags.
6. Ask GitHub Support about cached old commits/views. Consider making the repo
   private during cleanup.

Because the repository was public, assume the old key was downloaded. History
cleanup does **not** replace rotation.

## 3. Audit accounts

- Play Console: users, API access, 2FA, unusual releases/uploads.
- GitHub: sessions, personal access tokens, SSH/GPG keys, Actions secrets.
- Expo/EAS: credentials, access tokens, project members.
- Remove any credentials that may have been reused from the exposed values.

## 4. Prevent recurrence

- Keep `android/keystore.properties`, `*.jks`, `*.keystore`, `*.p12` and
  `*.pfx` gitignored. Only `android/app/debug.keystore` is intentionally tracked
  (it is the public debug key).
- Enable GitHub secret scanning and push protection.
- Run `npm run release:check-key` before every release build.
- Use a pre-commit scanner such as `gitleaks`.
- Store release credentials in EAS/CI secret storage, never in source.
