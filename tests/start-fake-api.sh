#!/usr/bin/env bash
# Starts the stand-in for Exwave and points the next steps at it.
set -euo pipefail
nohup node "$GITHUB_WORKSPACE/tests/fake-api.mjs" > "$RUNNER_TEMP/fake-api.log" 2>&1 &
until grep -q ready "$RUNNER_TEMP/fake-api.log"; do sleep 0.1; done
echo "EXWAVE_API_URL=http://127.0.0.1:8099" >> "$GITHUB_ENV"
