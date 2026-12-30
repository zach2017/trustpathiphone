#!/bin/sh
# Starts the game server and opens the game in your web browser. Press Ctrl and C to stop it.
#
# Run it in Terminal, from the project folder:   sh scripts/mac/play-in-browser.sh
# It is a shortcut for:                          node tools/app.mjs play
. "$(dirname "$0")/_env.sh"
exec node tools/app.mjs play --open "$@"
