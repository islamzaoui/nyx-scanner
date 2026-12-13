# Nyx Scanner

A lightweight, offline document scanner for Android: no subscription, no network.
The UI is ReactLynx with lynx-ui; camera, image processing and export are Kotlin
with CameraX and OpenCV.

## Run

The app has its own native elements, so LynxExplorer cannot run it.

```bash
bun install
bun dev               # installs and opens NyxScanner (dev), which hot-reloads JS changes
bun preview           # builds, installs and opens NyxScanner (debug)
bun preview --release # builds, installs and opens NyxScanner
```

The three are separate apps (`dev.islamzaoui.nyxscanner.dev`,
`dev.islamzaoui.nyxscanner.debug`, `dev.islamzaoui.nyxscanner`), so they install side by
side with their own data. The scripts live in `scripts/*.ts`.

NyxScanner (dev) has no packaged bundle: it loads it from `localhost:3000` on the
computer through `adb reverse`. `bun dev` rebuilds and reinstalls it first, so Kotlin
changes are picked up by restarting `bun dev`. Dev and debug both include DevTool.

`bun run build` builds the bundle and the debug APK; `bun run build --release` builds the
release APK (arm64 only). It is signed with the key `NYX_KEYSTORE_FILE`,
`NYX_KEYSTORE_PASSWORD`, `NYX_KEY_ALIAS` and `NYX_KEY_PASSWORD` point at, or with the
debug key when they are not set.

`bun run test` and `bun run lint` check the JavaScript;
`./android/gradlew -p android testDebugUnitTest` checks the Kotlin.

## Layout

```
src/routes/                     one file per screen: home (index), capture, transform, filter, crop, export, reorder
src/lib/native/                 typed bridge to the Kotlin modules
src/lib/store/                  the pages being edited
android/.../nyxscanner/ui/      <nyx-camera>, <nyx-crop>, <nyx-warp>
android/.../nyxscanner/scan/    detection, warp, filters, storage, PDF
android/.../nyxscanner/modules/ NyxDocs, NyxImage, NyxExport
```

## Release

Versions are managed by [Tegami](https://tegami.fuma-nama.dev). The version lives in
`package.json`; the APK's `versionName` and `versionCode` are derived from it.

1. Add a changelog file under `.tegami/` (`bun tegami`, or write one by hand; see AGENTS.md).
2. On `main`, the Publish workflow opens a Version Packages pull request that bumps the
   version and updates `CHANGELOG.md`.
3. Merging it builds the signed release APK, tags `v<version>` and attaches
   `nyx-scanner-v<version>.apk` to the GitHub release.

Publishing needs these repository secrets: `ANDROID_KEYSTORE_BASE64` (the keystore,
base64-encoded), `ANDROID_KEYSTORE_PASSWORD`, `ANDROID_KEY_ALIAS` and `ANDROID_KEY_PASSWORD`.

## License

Nyx Scanner is licensed under the [GNU General Public License v3.0 only](LICENSE).
