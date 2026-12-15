#!/usr/bin/env bash
# Builds the Local Bazaar delivery app from the open-source multi-store rider
# app (the Multi-Store-Delivery-App submodule) with Local Bazaar's public
# brand (brands/delivery) and a private Firebase config.
#
#   scripts/build-delivery.sh <firebase-config-dir> [flutter build args...]
#   scripts/build-delivery.sh ~/lb-private/delivery appbundle --release
#
# <firebase-config-dir> holds firebase_options.dart, google-services.json and
# (for iOS) GoogleService-Info.plist. Keep it outside this repo. In CI it is
# written from GitHub Actions secrets (see .github/workflows/build-delivery.yml).
# Default build target: `apk --release`.
set -euo pipefail

root="$(cd "$(dirname "$0")/.." && pwd)"
app="$root/Multi-Store-Delivery-App"
brand="$root/brands/delivery"

if [ $# -lt 1 ]; then
  echo "usage: $0 <firebase-config-dir> [flutter build args...]" >&2
  exit 1
fi
firebase_dir="$(cd "$1" && pwd)"
shift
[ $# -eq 0 ] && set -- apk --release

# Check the submodule out at its pinned commit, unless it is already checked out
# (then whatever commit you have there is built).
[ -e "$app/.git" ] || git -C "$root" submodule update --init Multi-Store-Delivery-App
if [ ! -f "$app/tool/brand/apply_brand.dart" ]; then
  echo "The delivery submodule predates the brand script; update it to the latest main." >&2
  exit 1
fi

cd "$app"
flutter pub get
dart run tool/brand/apply_brand.dart --brand "$brand" --firebase "$firebase_dir" --icons
flutter build "$@"

echo
echo "Built $(sed -n 's/.*"appName": *"\([^"]*\)".*/\1/p' "$brand/brand.json")."
echo "The submodule now has Local Bazaar branding applied as local changes."
echo "Reset it with: git -C Multi-Store-Delivery-App checkout -- . && git -C Multi-Store-Delivery-App clean -fd"
