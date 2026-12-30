#!/usr/bin/env bash
# Sculpt → rig → export → compress. Takes about 20 seconds.
set -euo pipefail
here="$(cd "$(dirname "$0")" && pwd)"
work="${1:-$(mktemp -d)}"
mkdir -p "$work"
cp "$here/optimise.mjs" "$work/"
cd "$work"
[ -d node_modules/meshoptimizer ] || { [ -f package.json ] || npm init -y >/dev/null; npm i --silent @gltf-transform/core @gltf-transform/extensions @gltf-transform/functions meshoptimizer; }
python3 -W ignore "$here/build_avatar.py" "$work/raw.glb" 2>&1 | grep -E "sculpted|built|exported|Error|Traceback" || true
node optimise.mjs raw.glb "$here/../../public/avatar/priyanshu.glb"
ls -la "$here/../../public/avatar/priyanshu.glb"
