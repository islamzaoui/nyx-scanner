<div align="center">

<img src="assets/logo.svg" alt="NyxScanner" width="112" height="112" />

# NyxScanner

**A fast, private document scanner for Android.**<br />
No account, no subscription, no network: your scans never leave your phone.

[![Latest release](https://img.shields.io/github/v/release/islamzaoui/nyx-scanner?style=flat-square&color=7477F5&label=release)](https://github.com/islamzaoui/nyx-scanner/releases/latest)
[![CI](https://img.shields.io/github/actions/workflow/status/islamzaoui/nyx-scanner/ci.yaml?branch=main&style=flat-square&label=CI)](https://github.com/islamzaoui/nyx-scanner/actions/workflows/ci.yaml)
[![Android 7.0+](https://img.shields.io/badge/Android-7.0%2B-3DDC84?style=flat-square&logo=android&logoColor=white)](#install)
[![License: GPL-3.0](https://img.shields.io/github/license/islamzaoui/nyx-scanner?style=flat-square&color=33368F)](LICENSE)

[**Download**](https://github.com/islamzaoui/nyx-scanner/releases/latest) · [Report a bug](https://github.com/islamzaoui/nyx-scanner/issues/new?template=bug_report.yml) · [Suggest a feature](https://github.com/islamzaoui/nyx-scanner/issues/new?template=suggestion.yml)

</div>

## Features

- **Smart capture**: automatic edge detection, single or batch mode, and flash off, auto, on or torch.
- **Precise crop**: drag the corners to fix any edge the detector missed; perspective is corrected for you.
- **Seven filters**: Original, Enhanced, Vivid, No Shadows, B&W, Ink Saver and Grayscale.
- **Multi-page documents**: add, reorder and remove pages before you export.
- **Export your way**: one PDF with every page, one image per page, or share straight to another app.
- **Private by design**: works fully offline, with no account, analytics or ads. Every image is processed on the device.
- **Light and dark themes**.

## Install

Download the latest `nyx-scanner-v<version>.apk` from
[GitHub Releases](https://github.com/islamzaoui/nyx-scanner/releases/latest) and open it on your phone.
NyxScanner needs Android 7.0 (API 24) or later on an arm64 device.

## Built with

| Layer    | Stack                                                                                                                                                      |
| -------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------- |
| UI       | [ReactLynx](https://lynxjs.org) and [lynx-ui](https://lynxjs.org), [TanStack Router](https://tanstack.com/router), [Zustand](https://zustand.docs.pmnd.rs) |
| Native   | Kotlin, [CameraX](https://developer.android.com/media/camera/camerax), [OpenCV](https://opencv.org)                                                        |
| Tooling  | [Bun](https://bun.sh), [Rspeedy](https://lynxjs.org/rspeedy/), [Rstest](https://rstest.rs), [Biome](https://biomejs.dev)                                   |
| Releases | [Tegami](https://tegami.fuma-nama.dev), GitHub Actions                                                                                                     |

## Development

### Prerequisites

- [Bun](https://bun.sh) 1.4+
- JDK 17 and the Android SDK
- An Android device or emulator connected through `adb`

### Run

The app ships its own native elements, so LynxExplorer cannot run it. Use the scripts instead:

```bash
bun install
bun dev               # NyxScanner (dev): hot-reloads JS changes
bun preview           # NyxScanner (debug): builds, installs and opens it
bun preview --release # NyxScanner: the release build
```

Each variant is its own app (`dev.islamzaoui.nyxscanner.dev`, `.debug` and the bare ID),
so they install side by side with separate data.

> [!NOTE]
> The dev build has no packaged bundle: it loads it from `localhost:3000` through
> `adb reverse`. `bun dev` rebuilds and reinstalls it first, so restart `bun dev` to pick up
> Kotlin changes. Dev and debug both include DevTool.

### Build

```bash
bun run build            # the bundle and the debug APK
bun run build --release  # the release APK (arm64 only)
```

The release APK is signed with the key that `NYX_KEYSTORE_FILE`, `NYX_KEYSTORE_PASSWORD`,
`NYX_KEY_ALIAS` and `NYX_KEY_PASSWORD` point at, or with the debug key when they are not set.
Bun loads them from `.env` (see `.env.example`); keep the keystore in the git-ignored `.keystore/`.

### Check

```bash
bun run test                                     # JavaScript tests (Rstest)
bun run lint                                     # Biome
bun typecheck                                    # TypeScript
./android/gradlew -p android testDebugUnitTest   # Kotlin tests
```

### Project structure

```
src/routes/                      one file per screen: home, capture, transform, filter, crop, export, reorder
src/features/<screen>/           each screen's store, constants and components
src/lib/native/                  typed bridge to the Kotlin modules
src/lib/store/                   the scan session being edited
android/.../nyxscanner/ui/       <nyx-camera>, <nyx-crop>, <nyx-warp>
android/.../nyxscanner/scan/     detection, warp, filters, storage, PDF
android/.../nyxscanner/modules/  NyxDocs, NyxImage, NyxExport
```

## Contributing

Bug reports and ideas are welcome in [Issues](https://github.com/islamzaoui/nyx-scanner/issues).
For pull requests, run the checks above and add one changelog file with `bun tegami`,
holding a single one-line entry that sums up the whole pull request;
[AGENTS.md](AGENTS.md) describes the code layout and the changelog format.

<details>
<summary><strong>Release process</strong></summary>

Versions are managed by [Tegami](https://tegami.fuma-nama.dev). The version lives in
`package.json`, and the APK's `versionName` and `versionCode` are derived from it.

1. Each change adds a changelog file under `.tegami/`.
2. On `main`, the Publish workflow opens a Version Packages pull request that bumps the
   version and updates `CHANGELOG.md`.
3. Merging it builds the signed release APK, tags `v<version>` and attaches
   `nyx-scanner-v<version>.apk` to the GitHub release.

Publishing needs these repository secrets: `ANDROID_KEYSTORE_BASE64` (the keystore,
base64-encoded), `ANDROID_KEYSTORE_PASSWORD`, `ANDROID_KEY_ALIAS` and `ANDROID_KEY_PASSWORD`.

</details>

## License

NyxScanner is free software, licensed under the [GNU General Public License v3.0 only](LICENSE).
