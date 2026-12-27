#!/usr/bin/env bash
# Starts the stand-in API and points the next steps at it. Tests pass it as the build command.
set -euo pipefail
nohup node "$GITHUB_WORKSPACE/tests/fake-api.mjs" > "$RUNNER_TEMP/fake-api.log" 2>&1 &
until grep -q ready "$RUNNER_TEMP/fake-api.log"; do sleep 0.1; done
echo "EXWAVE_API_URL=http://127.0.0.1:8099" >> "$GITHUB_ENV"
if [ -n "${ACTIONS_ID_TOKEN_REQUEST_TOKEN:-}" ]; then echo "The build command must not get the signed message." >&2; exit 1; fi
