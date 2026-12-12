#!/usr/bin/env bash
# Runs the app's filters on the phone against CamScanner reference scans.
# Expects filter-refs/<page>/{original,enhance,magic,noshadow,bw,eco,gray}.jpg
set -euo pipefail
cd "$(dirname "$0")/.."

device=/sdcard/Android/data/com.nyx.scanner/files/filter-refs
bun run build
./android/gradlew -p android installDebug installDebugAndroidTest

adb shell rm -rf "$device"
adb shell mkdir -p "$device"
for page in filter-refs/*/; do
	adb push "$page" "$device/$(basename "$page")" >/dev/null
done
adb shell am instrument -w \
	-e class com.nyx.scanner.FilterCompareTest \
	com.nyx.scanner.test/androidx.test.runner.AndroidJUnitRunner
for page in filter-refs/*/; do
	for name in original enhance magic noshadow bw eco gray; do
		adb pull "$device/$(basename "$page")/ours_$name.jpg" "$page" >/dev/null
	done
done

uv run --with pillow --with numpy python scripts/compare_filters.py filter-refs
