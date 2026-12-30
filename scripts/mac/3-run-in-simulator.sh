#!/bin/sh
# Builds the app and starts it on a pretend iPhone (the Simulator). Saves a picture in build/simulator.png.
# Choose a model:   sh scripts/mac/3-run-in-simulator.sh --device "iPhone 17"
#
# Run it in Terminal, from the project folder:   sh scripts/mac/3-run-in-simulator.sh
# It is a shortcut for:                          node tools/app.mjs sim
. "$(dirname "$0")/_env.sh"
exec node tools/app.mjs sim "$@"
