#!/usr/bin/env bash
set -euo pipefail

# Generate only the Android host in a temporary Flutter project. Never overwrite
# Edulka's pubspec or lib sources when setting up the platform files locally.
scaffold="$(mktemp -d)"
trap 'rm -rf "$scaffold"' EXIT
flutter create \
  --platforms=android \
  --project-name edulka_mobile \
  --org ru.edulka \
  "$scaffold"
cp -R "$scaffold/android" ./android
cp "$scaffold/.metadata" ./.metadata
python3 - <<'PY'
from pathlib import Path
manifest = Path('android/app/src/main/AndroidManifest.xml')
text = manifest.read_text()
if 'android.permission.INTERNET' not in text:
    text = text.replace('<application', '    <uses-permission android:name="android.permission.INTERNET" />\n\n    <application', 1)
text = text.replace('android:label="edulka_mobile"', 'android:label="Едулька"')
manifest.write_text(text)
PY
