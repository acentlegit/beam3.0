#!/usr/bin/env bash
# smoke-test.sh — out-of-tree end-to-end smoke for @beaml1ve/app-sdk +
# @beaml1ve/widget-sdk.
#
# Packs the two SDK packages, sets up /tmp/sdk-smoke as a plain Node
# project with the two tarballs + mqtt + typescript + @types/node
# installed, copies the example source into it, compiles, runs against
# the sandbox, and asserts the output looks right.
#
# Acceptance (PRD §5.4, T-C5):
#   exit 0, stdout contains `created page`, `published message`,
#   and either `received <N> samples` or `no samples in window`.
#
# Requires:
#   * a running sandbox at $MQTT_URI (default mqtt://localhost:1883)
#   * the three SDK packages already built (npm run build:packages)
#   * jq, tar, node >= 22 on PATH

set -euo pipefail

REPO_ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/../../.." && pwd)"
SMOKE_DIR="/tmp/sdk-smoke"
EXAMPLE_DIR="${REPO_ROOT}/examples/hello-app-external"

# Default env — caller can override. Defaults match the shipped sandbox
# (mosquitto on :1883 with `allow_anonymous false`, same creds apps/ride-emulator
# uses). Production tokens come from the multi-client identity stack (B-09).
: "${MQTT_URI:=mqtt://localhost:1883}"
: "${MQTT_USERNAME:=server}"
: "${MQTT_PASSWORD:=beamL1ve}"
: "${ECOSYSTEM:=sandbox}"
: "${SOURCE_ID:=hello-app-external-smoke}"
: "${SAMPLE_WINDOW_MS:=3000}"
: "${CORE_PAGE_URI:=mqtt://localhost:1883/service/page}"
: "${CORE_TS_OBJECT_URI:=mqtt://localhost:1883/service/ts-object}"
: "${CORE_QUERY_URI:=mqtt://localhost:1883/service/query}"
: "${CORE_PAGE_MESSAGING_URI:=mqtt://localhost:1883/service/page-messaging}"
: "${CORE_NOTIFICATION_URI:=mqtt://localhost:1883/service/notification}"
: "${CORE_LOCATION_URI:=mqtt://localhost:1883/service/location}"
: "${CORE_MEDIA_URI:=mqtt://localhost:1883/service/media}"
: "${CORE_SCHEDULER_URI:=mqtt://localhost:1883/service/scheduler}"
: "${CORE_CALCULATOR_URI:=mqtt://localhost:1883/service/calculator}"
: "${CORE_WEBHOOK_URI:=mqtt://localhost:1883/service/webhook}"
export MQTT_URI MQTT_USERNAME MQTT_PASSWORD ECOSYSTEM SOURCE_ID SAMPLE_WINDOW_MS
export CORE_PAGE_URI CORE_TS_OBJECT_URI CORE_QUERY_URI CORE_PAGE_MESSAGING_URI
export CORE_NOTIFICATION_URI CORE_LOCATION_URI CORE_MEDIA_URI
export CORE_SCHEDULER_URI CORE_CALCULATOR_URI CORE_WEBHOOK_URI

echo "[1/6] Packing SDK packages from ${REPO_ROOT}/packages"
PACK_DIR="$(mktemp -d)"
trap 'rm -rf "${PACK_DIR}"' EXIT

pack_one() {
  local pkg="$1"
  local dir="${REPO_ROOT}/packages/${pkg}"
  (cd "${dir}" && npm pack --silent --pack-destination "${PACK_DIR}" >/dev/null)
}
pack_one app-sdk
pack_one widget-sdk

TGZ_APP_SDK="$(ls "${PACK_DIR}"/beaml1ve-app-sdk-*.tgz | head -1)"
TGZ_WIDGET_SDK="$(ls "${PACK_DIR}"/beaml1ve-widget-sdk-*.tgz | head -1)"
echo "  app-sdk    : $(basename "${TGZ_APP_SDK}")"
echo "  widget-sdk : $(basename "${TGZ_WIDGET_SDK}")"

echo "[2/6] Preparing ${SMOKE_DIR}"
rm -rf "${SMOKE_DIR}"
mkdir -p "${SMOKE_DIR}/src"
cd "${SMOKE_DIR}"

cat >package.json <<'EOF'
{
  "name": "sdk-smoke",
  "private": true,
  "version": "0.0.0",
  "type": "module",
  "scripts": {
    "build": "tsc",
    "start": "node build/main.js"
  }
}
EOF

cat >tsconfig.json <<'EOF'
{
  "compilerOptions": {
    "target": "ES2020",
    "lib": ["ES2020"],
    "module": "NodeNext",
    "moduleResolution": "NodeNext",
    "strict": true,
    "esModuleInterop": true,
    "skipLibCheck": true,
    "declaration": false,
    "sourceMap": false,
    "resolveJsonModule": true,
    "rootDir": "./src",
    "outDir": "./build"
  },
  "include": ["src/**/*.ts"]
}
EOF

echo "[3/6] Installing tarballs + mqtt + typescript into ${SMOKE_DIR}"
npm install --no-fund --no-audit \
  "${TGZ_APP_SDK}" \
  "${TGZ_WIDGET_SDK}" \
  mqtt@^5.0.0 \
  typescript@5.8.3 \
  @types/node@20.8.2 \
  >/tmp/sdk-smoke-install.log 2>&1 || {
    echo "smoke-test: npm install failed — log at /tmp/sdk-smoke-install.log" >&2
    tail -40 /tmp/sdk-smoke-install.log >&2
    exit 1
  }

if [[ -d node_modules/@beaml1ve/common ]] || [[ -d node_modules/@nestjs ]]; then
  echo "smoke-test: forbidden transitive dependency landed in node_modules" >&2
  ls node_modules/@beaml1ve node_modules/@nestjs 2>/dev/null >&2 || true
  exit 1
fi

echo "[4/6] Copying example source"
cp "${EXAMPLE_DIR}/src/main.ts" src/main.ts
cp "${EXAMPLE_DIR}/src/publish.ts" src/publish.ts
cp "${EXAMPLE_DIR}/src/subscribe.ts" src/subscribe.ts

echo "[5/6] Compiling"
./node_modules/.bin/tsc

echo "[6/6] Running against ${MQTT_URI}"
OUTPUT_FILE="$(mktemp)"
set +e
node build/main.js | tee "${OUTPUT_FILE}"
EXIT_CODE=$?
set -e

if [[ ${EXIT_CODE} -ne 0 ]]; then
  echo "smoke-test: example exited ${EXIT_CODE}" >&2
  rm -f "${OUTPUT_FILE}"
  exit ${EXIT_CODE}
fi

require_line() {
  local pattern="$1"
  if ! grep -qE "${pattern}" "${OUTPUT_FILE}"; then
    echo "smoke-test: expected output line matching: ${pattern}" >&2
    echo "----- captured output -----" >&2
    cat "${OUTPUT_FILE}" >&2
    rm -f "${OUTPUT_FILE}"
    exit 1
  fi
}

require_line '^created page '
require_line '^published message$'
if ! grep -qE '^received [0-9]+ samples$' "${OUTPUT_FILE}" \
  && ! grep -qE '^no samples in window$' "${OUTPUT_FILE}"; then
  echo "smoke-test: expected either 'received N samples' or 'no samples in window'" >&2
  cat "${OUTPUT_FILE}" >&2
  rm -f "${OUTPUT_FILE}"
  exit 1
fi

rm -f "${OUTPUT_FILE}"
echo "smoke-test: OK"
