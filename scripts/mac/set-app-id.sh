#!/bin/sh
# Gives the app its own ID. Do it once, before the first build for a real iPhone.
# Use:   sh scripts/mac/set-app-id.sh com.yourname.trustpath
#
# Run it in Terminal, from the project folder:   sh scripts/mac/set-app-id.sh
# It is a shortcut for:                          node tools/app.mjs id
. "$(dirname "$0")/_env.sh"
exec node tools/app.mjs id "$@"
