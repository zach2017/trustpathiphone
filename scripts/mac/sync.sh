#!/bin/sh
# Copies your newest game files into the app. Run it after you change the game, before pressing Run in Xcode.
#
# Run it in Terminal, from the project folder:   sh scripts/mac/sync.sh
# It is a shortcut for:                          node tools/app.mjs sync
. "$(dirname "$0")/_env.sh"
exec node tools/app.mjs sync "$@"
