#!/usr/bin/env bash
# Build the Lit sidebar panel and copy the ESM bundle to the integration's www/.
# Run this manually after touching anything under frontend/src/.
set -euo pipefail

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
REPO_ROOT="$(cd "$SCRIPT_DIR/.." && pwd)"
FRONTEND_DIR="$REPO_ROOT/frontend"
OUTPUT_DIR="$REPO_ROOT/custom_components/echeances/www"

cd "$FRONTEND_DIR"

if [ ! -d node_modules ]; then
  echo "Installing npm dependencies..."
  npm install --silent
fi

echo "Building panel bundle..."
npm run build --silent

mkdir -p "$OUTPUT_DIR"
cp dist/echeances-panel.js "$OUTPUT_DIR/echeances-panel.js"
echo "Bundle copied to $OUTPUT_DIR/echeances-panel.js"
wc -c "$OUTPUT_DIR/echeances-panel.js" | awk '{ printf("Bundle size: %.1f KB\n", $1 / 1024) }'
