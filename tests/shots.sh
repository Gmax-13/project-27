#!/bin/sh
# Rebuilds the UI, then runs each quoted group of shot.mjs arguments at the same time.
npx vite build --logLevel error && npm run -s build:shell >/dev/null 2>&1 || exit 1
for g in "$@"; do eval "node tests/shot.mjs '$SHOTS' $g" & done; wait
