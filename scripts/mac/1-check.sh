#!/bin/sh
# Looks at this Mac and says what is ready for building the iPhone app and what is missing.
#
# Run it in Terminal, from the project folder:   sh scripts/mac/1-check.sh
# It is a shortcut for:                          node tools/app.mjs check
. "$(dirname "$0")/_env.sh"
exec node tools/app.mjs check "$@"
