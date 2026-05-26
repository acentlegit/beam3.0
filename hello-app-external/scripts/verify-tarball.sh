#!/usr/bin/env bash
# verify-tarball.sh — assert the @beaml1ve/app-sdk tarball ships zero
# @beaml1ve/common (or @nestjs/*) references and that its runtime
# dependencies list is empty (mqtt + zod come via peerDependencies).
#
# Run from the monorepo root or anywhere — uses an explicit REPO_ROOT.
#
# Exit codes:
#   0 — boundary held
#   non-zero — forbidden reference or unexpected dependency snuck in

set -euo pipefail

REPO_ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/../../.." && pwd)"
PKG_DIR="${REPO_ROOT}/packages/app-sdk"
EXTRACT_DIR="/tmp/sdk-check"

if ! command -v jq >/dev/null 2>&1; then
  echo "verify-tarball: jq is required (apt-get install -y jq)" >&2
  exit 2
fi

echo "[1/5] Packing @beaml1ve/app-sdk from ${PKG_DIR}"
PACK_TMP="$(mktemp -d)"
cd "${PKG_DIR}"
# npm pack's stdout can include unrelated lifecycle output ("Skipping prepare")
# before the tarball filename, so emit the artefact into a dedicated dir and
# discover the path that way instead of parsing stdout.
npm pack --silent --pack-destination "${PACK_TMP}" >/dev/null
TARBALL_PATH="$(ls "${PACK_TMP}"/beaml1ve-app-sdk-*.tgz | head -1)"

cleanup() {
  rm -rf "${EXTRACT_DIR}" "${PACK_TMP}"
}
trap cleanup EXIT

echo "[2/5] Extracting tarball to ${EXTRACT_DIR}"
rm -rf "${EXTRACT_DIR}"
mkdir -p "${EXTRACT_DIR}"
tar -xzf "${TARBALL_PATH}" -C "${EXTRACT_DIR}"

EXTRACTED_PKG="${EXTRACT_DIR}/package/package.json"
EXTRACTED_BUILD="${EXTRACT_DIR}/package/build"

if [[ ! -f "${EXTRACTED_PKG}" ]]; then
  echo "verify-tarball: extracted package.json not found at ${EXTRACTED_PKG}" >&2
  exit 1
fi
if [[ ! -d "${EXTRACTED_BUILD}" ]]; then
  echo "verify-tarball: extracted build/ not found at ${EXTRACTED_BUILD}" >&2
  exit 1
fi

echo "[3/5] Checking runtime dependencies"
DEPS_JSON="$(jq -c '.dependencies // {}' "${EXTRACTED_PKG}")"
EXPECTED_DEPS='{}'
if [[ "${DEPS_JSON}" != "${EXPECTED_DEPS}" ]]; then
  echo "verify-tarball: dependencies mismatch" >&2
  echo "  expected: ${EXPECTED_DEPS}" >&2
  echo "  actual:   ${DEPS_JSON}" >&2
  exit 1
fi
echo "  dependencies = ${DEPS_JSON}"

echo "[4/5] Grepping build/ for forbidden refs (@beaml1ve/common, @nestjs)"
if grep -rE "@beaml1ve/common|@nestjs" "${EXTRACTED_BUILD}" >/tmp/sdk-check-leaks.log 2>/dev/null; then
  echo "verify-tarball: forbidden references found in build/:" >&2
  cat /tmp/sdk-check-leaks.log >&2
  rm -f /tmp/sdk-check-leaks.log
  exit 1
fi
rm -f /tmp/sdk-check-leaks.log
echo "  build/ has zero @beaml1ve/common or @nestjs references"

echo "[5/5] Authoritative leakage check"
cd "${REPO_ROOT}"
node tools/check-sdk-leakage.mjs app-sdk

echo "verify-tarball: OK"
