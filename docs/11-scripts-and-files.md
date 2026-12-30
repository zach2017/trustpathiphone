# 11. Scripts and files

A reference page. Come here when you want to know exactly what a shortcut does, or what a file is for.

## One helper, many shortcuts

All the real work is done by one program, `tools/app.mjs`. You can always run it directly:

```
node tools/app.mjs <command>
```

The files in `scripts/windows` and `scripts/mac` are shortcuts. Each one runs a single command of the helper. `npm run …` is a third way to say the same thing. Use whichever you like.

> **Store example.** One kitchen, three ways to order: at the counter, by phone, or with the app. The same cook makes the same sandwich.

To see the list of commands at any time:

```
node tools/app.mjs help
```

## Commands for any computer

| Command | Windows shortcut | Mac shortcut | What it does |
|---|---|---|---|
| `check` | `1-check.cmd` | `1-check.sh` | Looks at the computer and reports **OK**, **NOTE** and **FIX** lines. Changes nothing. |
| `play` | `2-play-in-browser.cmd` | `play-in-browser.sh` | Runs `npm install` if needed, starts `server.js`, and (in the shortcuts) opens the browser. |
| `id <new ID>` | `set-app-id.cmd` | `set-app-id.sh` | Writes the app ID into `capacitor.config.json`, and into the Xcode project if there is one. |

## Commands for a Mac

| Command | Mac shortcut | The same steps by hand |
|---|---|---|
| `setup` | `2-setup.sh` | `npm install`, then `npx cap add ios` (only if there is no `ios` folder), then `prepare`, then `npx cap sync ios` |
| `prepare` | (part of the others) | Puts the icon, the opening picture, the name and three settings into the `ios` folder. See the end of [Guide 4](04-build-on-a-mac.md). |
| `sync` | `sync.sh` | `prepare`, then `npx cap sync ios` |
| `open` | `4-open-in-xcode.sh` | `sync`, then opens `ios/App/App.xcodeproj` in Xcode |
| `sims` | `list-simulators.sh` | `xcrun simctl list devices available`, shown as a short list |
| `sim` | `3-run-in-simulator.sh` | `sync`, then `xcrun xcodebuild …`, then `xcrun simctl boot`, `install`, `launch` and a screenshot. The full commands are in [Guide 4](04-build-on-a-mac.md), "For the curious". |

`sim` picks the pretend iPhone for you: one that is already running, or else the plain model on the newest iOS. To choose, add `--device "iPhone 17 Pro"`.

## Commands that reach a Mac from another computer

| Command | Windows shortcut | The same steps by hand |
|---|---|---|
| `mac:connect` | `3-connect-to-mac.cmd` | Saves the address in `remote-mac.json`, then runs one `ssh` command that asks the Mac for its macOS, Node.js and Xcode versions |
| `mac:key` | `4-use-a-key.cmd` | `ssh-keygen -t ed25519` (only if you have no key), then adds the public half to `~/.ssh/authorized_keys` on the Mac |
| `mac:send` | `send-to-mac.cmd` | Packs the project and unpacks it on the Mac through `ssh`. Deletes on the Mac only the files you deleted on your side since the last send. |
| `mac:check` | `check-mac.cmd` | `mac:send`, then `sh scripts/mac/1-check.sh` on the Mac |
| `mac:build` | `5-build-on-mac.cmd` | `mac:send`, then `sh scripts/mac/3-run-in-simulator.sh` on the Mac, then `scp` brings back `simulator.png` and `xcodebuild.log` |
| `mac:shell` | `open-mac-command-line.cmd` | `ssh` to the Mac, then `cd` into the project folder |

These work from a Mac or a Linux computer too. There are no shortcut files for that, so type `node tools/app.mjs mac:build` and so on.

### What is sent, and what is not

| Sent to the Mac | Never sent |
|---|---|
| `public`, `tools`, `scripts`, `docs`, `ios-resources` | `node_modules` (the Mac downloads its own) |
| `package.json`, `package-lock.json` | `ios` (the Mac makes and keeps it) |
| `capacitor.config.json`, `server.js`, `README.md` | `build` (each computer has its own) |
| | `dist-hosted`, `data`, `remote-mac.json`, zip files, the `.git` folder |

The `ios` folder is never sent, so nothing you choose in Xcode on the Mac, such as your signing team, gets overwritten.

## Files you may edit

| File | What it holds |
|---|---|
| `capacitor.config.json` | `appId`: the app's ID. `appName`: the name under the icon. `webDir`: the folder that goes into the app (`public`). `backgroundColor`: the color shown before the game draws. |
| `public/` | The game. See [Guide 3](03-change-and-try-the-game.md) and `README.md`. |
| `ios-resources/icon-1024.png` | The app icon. |
| `ios-resources/splash-2732.png` | The picture shown while the app opens. |
| `remote-mac.json` | Where your Mac is. Made by `mac:connect`. `remote-mac.example.json` shows what it looks like. It holds an address and a user name, never a password. |

## Folders the tools make

| Folder | Made by | Safe to delete? |
|---|---|---|
| `node_modules/` | `npm install` | Yes. Run `npm install` again to get it back. |
| `ios/` | `setup`, on the Mac | Yes, but you will have to choose your signing team in Xcode again. |
| `build/` | `sim` and the `mac:` commands | Yes. It holds build results, `xcodebuild.log`, `simulator.png`, and the list of files last sent. |
| `dist-hosted/` | `npm run hosted` | Yes. It is a copy of the game for publishing on a web page that loads its fonts and Three.js from the internet. The app does not use it. |

## Other tools in the `tools` folder

| Tool | What it does |
|---|---|
| `tools/test-rules.mjs` | Checks the questions and the scoring. Part of `npm test`. |
| `tools/test-app-tools.mjs` | Checks the helper, the shortcuts, the pictures, and that these guides only mention files that exist. Part of `npm test`. |
| `tools/build-guide.mjs` | Puts all the guides into one page, `docs/guide.html`. Run `npm run guide` after you edit a guide. |
| `tools/copy-vendor.mjs` | Copies Three.js, the Socket.io client and the fonts from `node_modules` into `public`. Only needed after you change their versions. |
| `tools/make-icons.mjs` | Turns the drawings `icon.svg` and `splash.svg` into the PNG files. |
| `tools/build-verses.mjs` | Copies Bible verse text into the game. See `README.md`. |
| `tools/make-hosted.mjs` | Makes `dist-hosted`. |

## Settings you can pass

| Setting | Example | What it changes |
|---|---|---|
| `--device` | `node tools/app.mjs sim --device "iPhone 17 Pro"` | Which pretend iPhone to use. Also works with `mac:build`. |
| `--port` | `node tools/app.mjs play --port 4000` | The door number of the game server. |
| `PORT` | `PORT=4000 npm start` on a Mac. On Windows: `set PORT=4000`, then `npm start`. | The same, when you start the server by hand. |
| `CORS_ORIGIN` | `CORS_ORIGIN=capacitor://localhost` | Limits which copies of the game may use your server. Leave it alone unless the server is on the internet. |
| `TRUST_PATH_NO_PAUSE` | `set TRUST_PATH_NO_PAUSE=1` | Stops the Windows shortcuts from waiting for a key press at the end. |

## What the helper will never do

- It never asks for, sees or stores a password. Passwords are typed into `ssh`'s own question.
- It never runs a command with `sudo`. When a fix needs one, it shows you the command and you decide.
- The helper itself only writes inside the project folder. The tools it starts, npm and Xcode, keep their own downloads in their usual places.
- On the remote Mac, it only touches the project folder you named, plus one line in `~/.ssh/authorized_keys` if you say yes to `mac:key`.
- It never sends the project into a folder on the Mac that already holds something else.

**Next:** [What was tested](12-what-was-tested.md)
