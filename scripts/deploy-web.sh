#!/usr/bin/env bash
# Build, smoke-test, and deploy Local Bazaar's web-capable apps to Firebase
# Hosting. Delivery is included with a caveat: it's still primarily a
# mobile rider-tracking app, and location tracking on web only runs in the
# foreground (no native background-location service exists for a browser
# tab) — see docs/deployment/WEB.md. The Delivery hosting site
# (`local-bazaar-delivery`) must exist in the Firebase project before its
# deploy step will succeed (`firebase hosting:sites:create
# local-bazaar-delivery`) — not created by this script.
#
# Usage:
#   ./scripts/deploy-web.sh              # build + smoke test + deploy all apps
#   ./scripts/deploy-web.sh --build-only # build + smoke test, skip deploy
#
# Requires: flutter on PATH, firebase-tools logged in with hosting:write
# access to the vaibhav-s-ecommerce-app project (`firebase login`).

set -euo pipefail

ROOT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
BUILD_ONLY=false
if [[ "${1:-}" == "--build-only" ]]; then
  BUILD_ONLY=true
fi

# app_dir | display_name | hosting_target | public_url
APPS=(
  "Multi-Store-Admin-Panel|Admin Panel|local-bazaar-admin|https://local-bazaar-admin-panel.web.app"
  "Multi-Store-Client-App|Client App|client-app|https://local-bazaar-shop.web.app"
  "Multi-Store-Delivery-App|Delivery App|local-bazaar-delivery|https://local-bazaar-delivery.web.app"
)

build_app() {
  local dir="$1" name="$2"
  echo "==> [$name] flutter pub get"
  (cd "$ROOT_DIR/$dir" && flutter pub get)
  echo "==> [$name] flutter build web --release"
  (cd "$ROOT_DIR/$dir" && flutter build web --release)
}

smoke_test_build() {
  local dir="$1" name="$2"
  local out="$ROOT_DIR/$dir/build/web"
  echo "==> [$name] smoke-testing build output"
  if [[ ! -f "$out/index.html" ]]; then
    echo "FAIL: $name build produced no index.html" >&2
    exit 1
  fi
  if ! find "$out" -maxdepth 1 -iname "main.dart.js" -o -iname "flutter.js" | grep -q .; then
    echo "FAIL: $name build produced no Flutter web runtime (main.dart.js/flutter.js)" >&2
    exit 1
  fi
  echo "OK: $name build output looks complete."
}

deploy_app() {
  local dir="$1" name="$2" target="$3"
  echo "==> [$name] firebase deploy --only hosting:$target"
  (cd "$ROOT_DIR/$dir" && firebase deploy --only "hosting:$target")
}

for entry in "${APPS[@]}"; do
  IFS='|' read -r dir name target url <<< "$entry"
  build_app "$dir" "$name"
  smoke_test_build "$dir" "$name"
done

if [[ "$BUILD_ONLY" == true ]]; then
  echo "Build-only run complete — skipping deploy."
  exit 0
fi

for entry in "${APPS[@]}"; do
  IFS='|' read -r dir name target url <<< "$entry"
  deploy_app "$dir" "$name" "$target"
done

echo ""
echo "Deployed:"
for entry in "${APPS[@]}"; do
  IFS='|' read -r dir name target url <<< "$entry"
  echo "  $name: $url"
done
