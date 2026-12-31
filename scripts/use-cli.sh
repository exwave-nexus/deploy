#!/usr/bin/env bash
# Points the workflow at a release of the Exwave CLI: scripts/use-cli.sh 0.15.0
set -euo pipefail
version="${1:?Usage: scripts/use-cli.sh <version>}"
release="https://github.com/exwave-nexus/exwave-cli/releases/download/v$version"
sum="$(curl -fsSL "$release/SHA256SUMS" | awk '$2 ~ /^\*?exwave-linux-x64$/ { print $1 }')"
[[ "$sum" =~ ^[0-9a-f]{64}$ ]] || { echo "No checksum for exwave-linux-x64 in $release" >&2; exit 1; }
file="$(dirname "$0")/../.github/workflows/deploy.yml"
sed -i "/# Not released yet/d; s|^\( *CLI_URL:\).*|\1 $release/exwave-linux-x64|; s|^\( *CLI_SHA256:\).*|\1 $sum|" "$file"
grep -E 'CLI_(URL|SHA256):' "$file"
