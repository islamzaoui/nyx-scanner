# Nyx Scanner

A lightweight, offline document scanner for Android: no subscription, no network.
The UI is ReactLynx with lynx-ui; camera, image processing and export are Kotlin
with CameraX and OpenCV.

## Run

The app has its own native elements, so LynxExplorer cannot run it.

```bash
bun install
bun run apk:install   # builds the bundle and installs the debug APK
```

`bun run test` and `bun run lint` check the JavaScript;
`./android/gradlew -p android testDebugUnitTest` checks the Kotlin.

Release APK (arm64 only, signed with the debug key):

```bash
bun run build && ./android/gradlew -p android assembleRelease
```

## Layout

```
src/screens/                 home, capture, transform, filter, crop, export
src/lib/native/              typed bridge to the Kotlin modules
src/lib/store/               the pages being edited
android/.../scanner/ui/      <nyx-camera>, <nyx-crop>, <nyx-warp>
android/.../scanner/scan/    detection, warp, filters, storage, PDF
android/.../scanner/modules/ NyxDocs, NyxImage, NyxExport
```

## Tuning filters

Put CamScanner exports of the same crop in
`filter-refs/<page>/{original,enhance,magic,noshadow,bw,eco,gray}.jpg`, connect a
phone and run `scripts/compare-filters.sh` (needs `uv`). Each page folder gets a
`sheet.jpg` comparing both side by side.

## License

Nyx Scanner is licensed under the [GNU General Public License v3.0 only](LICENSE).
