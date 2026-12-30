# Shared by the other scripts in this folder. They read it in; you do not run it yourself.
#
# 1. It moves to the project folder, so the scripts work no matter where you start them.
# 2. It makes sure Node.js can be found. When you reach a Mac from another computer
#    (over SSH), the Mac looks for programs in fewer places than the Terminal app does,
#    so the usual homes of Node.js are added here.
cd "$(dirname "$0")/../.." || exit 1
PATH="/opt/homebrew/bin:/usr/local/bin:$PATH"
export PATH
if ! command -v node >/dev/null 2>&1; then
  for extra in "$HOME/.volta/bin" "$HOME/.asdf/shims" "$HOME/.local/share/fnm/aliases/default/bin"; do
    if [ -x "$extra/node" ]; then PATH="$extra:$PATH"; fi
  done
fi
if ! command -v node >/dev/null 2>&1 && [ -s "$HOME/.nvm/nvm.sh" ]; then
  . "$HOME/.nvm/nvm.sh" >/dev/null 2>&1
fi
if ! command -v node >/dev/null 2>&1; then
  echo ""
  echo "  STOPPED  Node.js was not found on this Mac."
  echo "           Install the LTS version from https://nodejs.org , open a new Terminal window, and try again."
  exit 1
fi
