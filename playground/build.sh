#!/bin/sh
# Builds playground/index.html (one file, the wasm inside). Needs wasm-ld:
# set BLOOD_WASM_LD, or the one bundled with the stable Rust toolchain is used.
set -eu
cd "$(dirname "$0")/.."
export PATH="$HOME/.blood/bin:$PATH"
if [ -z "${BLOOD_WASM_LD:-}" ] && command -v rustc >/dev/null; then
  BLOOD_WASM_LD=$(find "$(rustc --print sysroot)" -name wasm-ld | head -1)
  export BLOOD_WASM_LD
fi
blood build hemogram.main --target wasm32-unknown-unknown --emit cdylib --release --lto full -o playground/mermaid.wasm
# The official Mermaid, kept next to the page so it works offline.
if [ ! -s playground/vendor/mermaid.min.js ]; then
  mkdir -p playground/vendor
  tmp=$(mktemp -d "${TMPDIR:-/tmp}/hemogram.XXXXXX")
  (cd "$tmp" && npm pack --silent mermaid@12.4.1 >/dev/null && tar -xzf mermaid-12.4.1.tgz package/dist/mermaid.min.js)
  mv "$tmp/package/dist/mermaid.min.js" playground/vendor/
  rm -rf "$tmp"
fi
python3 -I - <<'PY'
import base64
wasm = base64.b64encode(open("playground/mermaid.wasm", "rb").read()).decode()
page = open("playground/template.html").read().replace("__WASM__", wasm)
open("playground/index.html", "w").write(page)
PY
echo "ok: playground/index.html"
