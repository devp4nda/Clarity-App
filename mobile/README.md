# Clarity for Android

Clarity is an offline payday budget tracker in Philippine pesos. A new installation opens to setup or encrypted restore. Each installation holds one independent budget. A backup can replace the budget on a second phone after review. Changes on either phone stay local until you explicitly transfer another backup.

## Project layout

- `app/` holds the Android entry screen and navigation.
- `src/features/` holds setup, Today, purchase entry, Activity, Your plan, and backup screens.
- `src/domain/` holds integer-cent accounting, bill scheduling, reporting, and the backup file format.
- `src/data/` connects the domain to SQLCipher, Android Keystore via SecureStore, Android notifications, and document sharing.

## Build and verify

Use Node 24, pnpm, a JDK supported by the project’s Gradle wrapper, and the Android SDK versions required by the generated Android project. Run these commands from this directory.

On Windows, point `ANDROID_HOME` at the SDK installation made with Android Studio or Google’s Android command-line tools. The SDK catalog checked for this version includes Android platform 37.0, Build-Tools 37.0.0, NDK 27.1.12297006, and Platform-Tools.

```powershell
pnpm install --frozen-lockfile
pnpm typecheck
pnpm test
pnpm exec expo prebuild --platform android --no-install
pnpm export
```

Use a release APK to test offline startup. Expo Go cannot exercise this project’s SQLCipher configuration. The generated native project enables SQLCipher and disables Android app backup.

Set the following variables in the build process using the release owner's secret store. Reuse the same keystore and alias for all updates to this application ID.

- `CLARITY_RELEASE_KEYSTORE` (absolute path to the keystore)
- `CLARITY_RELEASE_STORE_PASSWORD`
- `CLARITY_RELEASE_KEY_ALIAS`
- `CLARITY_RELEASE_KEY_PASSWORD`

On the Windows account that created the local Clarity keystore, load its protected password directly into the build process. Run from the `mobile` directory.

```powershell
$env:CLARITY_RELEASE_KEYSTORE = (Resolve-Path '.android-tools/signing/clarity-release.p12').Path
$env:CLARITY_RELEASE_KEY_ALIAS = 'clarity-release'
$clarityPassword = Get-Content -LiteralPath '.android-tools/signing/clarity-release-password.dpapi' -Raw | ConvertTo-SecureString
$env:CLARITY_RELEASE_STORE_PASSWORD = [System.Net.NetworkCredential]::new('', $clarityPassword).Password
$env:CLARITY_RELEASE_KEY_PASSWORD = $env:CLARITY_RELEASE_STORE_PASSWORD
```

The DPAPI password file is tied to that Windows account and machine. For portable recovery, keep a secure copy of the keystore and retain its password in a password manager.

```powershell
Set-Location android
.\gradlew.bat :app:assembleRelease
Remove-Item Env:CLARITY_RELEASE_STORE_PASSWORD, Env:CLARITY_RELEASE_KEY_PASSWORD
```

The signed APK is under `android/app/build/outputs/apk/release/`. Verify it with `apksigner verify --verbose --print-certs` and record its SHA-256. The signing plugin leaves release builds unsigned when the keystore is absent.

Before uploading to a private GitHub release, install the signed APK on two Android phones and verify these flows.

1. Fresh setup starts empty. Save a split-funded expense in airplane mode, restart the app, and confirm cash, allowance, and funding match the preview.
2. Check a matching balance and reopen Your plan. Include a backdated purchase in the current cycle and verify the spending summary.
3. Itemize a bill included in the estimate and add one due exactly on payday. Verify reminder permission, changed timing, a rescheduled occurrence, and cancellation after payment.
4. Transfer an encrypted backup to the second phone. Try an incorrect passphrase and a damaged copy before confirming a valid restore. Verify CSV includes the full cash payment and personal share separately.
5. Check TalkBack, larger text, the amount keyboard, system Back, and reduced motion. Verify that a later APK with the same signature can install as an update and reopen the existing ledger.

Upload only the verified signed APK, its checksum, and release notes. Keep the signing key and all user data out of the release.
