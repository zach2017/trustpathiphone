#!/bin/sh
# Lists the pretend iPhones this Mac has.
#
# Run it in Terminal, from the project folder:   sh scripts/mac/list-simulators.sh
# It is a shortcut for:                          node tools/app.mjs sims
. "$(dirname "$0")/_env.sh"
exec node tools/app.mjs sims "$@"
