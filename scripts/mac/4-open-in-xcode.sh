#!/bin/sh
# Copies your newest game files into the app, then opens the app in Xcode.
# Xcode is where you put the app on a real iPhone (docs/06-put-it-on-an-iphone.md).
#
# Run it in Terminal, from the project folder:   sh scripts/mac/4-open-in-xcode.sh
# It is a shortcut for:                          node tools/app.mjs open
. "$(dirname "$0")/_env.sh"
exec node tools/app.mjs open "$@"
