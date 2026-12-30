#!/bin/sh
# Gets everything ready: fetches the project's packages, makes the Xcode project (the ios folder),
# and puts the game, its icon and its settings inside. Safe to run again.
#
# Run it in Terminal, from the project folder:   sh scripts/mac/2-setup.sh
# It is a shortcut for:                          node tools/app.mjs setup
. "$(dirname "$0")/_env.sh"
exec node tools/app.mjs setup "$@"
