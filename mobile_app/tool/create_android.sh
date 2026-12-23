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
