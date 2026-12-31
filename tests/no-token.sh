#!/usr/bin/env bash
# A build command must not get the signed message.
if [ -n "${ACTIONS_ID_TOKEN_REQUEST_TOKEN:-}${ACTIONS_ID_TOKEN_REQUEST_URL:-}" ]; then echo "The build command got the signed message." >&2; exit 1; fi
