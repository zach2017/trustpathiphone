# The Trust Path: Genesis to the Fall

A 3D Bible game built with Three.js. It runs in a web browser, and this project can also package it as an **iPhone app**. Players walk through Genesis 1 to 3 in nine scenes laid out as a 3×3 grid:

| | 1 | 2 | 3 |
|---|---|---|---|
| **Creation** (Genesis 1) | Light & Separation | Land, Plants & Stars | Creatures & Humanity |
| **Garden of Eden** (Genesis 2) | The Garden Is Planted | The Animals & Eve | The Two Trees |
| **The Fall** (Genesis 3) | The Serpent's Question | The Choice at the Tree | Consequences & Promise |

In every scene the same question is asked in a new way: **will I trust God's word, or my own understanding?**

- **Jump to choose.** Each question has two to four floating answer platforms. Stand on the one you believe. A word that holds lifts you to the next terrace. One that does not gives way beneath you.
- **Shoot to read.** Glowing orbs drift overhead carrying a claim or a temptation. Shoot one and the Bible verse that speaks to it opens ("It is written").
- **The Trust meter** runs from *Trust self* to *Trust God*. Only your first step on each question moves it.
- **One to six players.** *Together* shares one path and one meter. *Friendly race* gives everyone their own and compares scores at the end.

## Making the iPhone app

**Open `docs/guide.html` in a web browser.** It is a set of step-by-step guides in plain language, for a Mac alone, or for a Windows PC that sends the work to a Mac. The same guides are in `docs/` as `.md` files, starting with `docs/00-start-here.md`.

The short version, on a Mac with Xcode 26 or newer and Node.js 22 or newer:

```bash
sh scripts/mac/set-app-id.sh com.yourname.trustpath   # once: the app's own ID
sh scripts/mac/2-setup.sh                             # packages, the Xcode project, icon, settings
sh scripts/mac/3-run-in-simulator.sh                  # build and run on a pretend iPhone
sh scripts/mac/4-open-in-xcode.sh                     # open in Xcode, for a real iPhone
```

From Windows, with a Mac reachable over SSH: `scripts\windows\3-connect-to-mac.cmd`, then `scripts\windows\5-build-on-mac.cmd`.

Every script is a shortcut for one command of `node tools/app.mjs`. Run `node tools/app.mjs help` to see them all.

Nothing here has been built with Xcode yet. `docs/12-what-was-tested.md` lists what was tested and what was not.

## Run it in a browser

You need [Node.js](https://nodejs.org) 22 or newer.

```bash
npm install
npm start
```

Open <http://localhost:3000>. The server prints the address that other devices on the same Wi-Fi can use. Everyone who types the same room code lands in the same room.

To play alone you do not need the server at all: serve the `public` folder with any static web server.

| Address option | What it does |
|---|---|
| `?room=EDEN` | Opens the "Walk together" panel with the code filled in. Handy for a shared link. |
| `?server=https://my-server.example` | Uses a multiplayer server at another address (for when the game files are hosted somewhere else). |
| `?app` | Shows the screens the iPhone app shows, such as the box for the game server's address. |

To put the server online, deploy this folder to any host that runs Node (set `PORT` if the host asks for it). The iPhone app can use such a server if its address starts with `https://`.

## Controls

| | Phone or tablet | Computer |
|---|---|---|
| Move | Left stick | W A S D or arrow keys |
| Look | Drag the view | Mouse (click the view first) |
| Jump | Arrow button | Space |
| Shoot | Tap an orb, or the star button | Click, or F |
| Map, verses, menu | Buttons at the top | M, J, Esc |
| Chat (multiplayer) | Speech button | T or Enter |

Jumps are forgiving on purpose: if you are heading for a platform and would just miss it, the game eases your landing onto it.

## How the code is organized

```
server.js                    Express + Socket.io server: rooms, shared state, positions, chat
capacitor.config.json        The iPhone app's name, ID, and which folder goes inside it (public)
public/                      ← the game; this whole folder goes into the iPhone app
  index.html, css/style.css  The page and every overlay (meter, cards, map, menu, summary)
  css/fonts.css, fonts/      The three typefaces, shipped with the game
  vendor/                    Three.js r170 and the Socket.io client, so the game works with no internet
  icons/                     The icon for "Add to Home Screen"
  js/
    main.js                  Start here: title screen, saving, keyboard shortcuts
    config.js                Every tuning number (speed, jump, sizes, camera)
    content/
      scenes.js              ★ All nine scenes: questions, answers, orbs, narration
      verses.js              Verse text (generated; do not edit by hand)
    shared/rules.js          ★ Scoring and unlocking. Runs in the browser AND on the server
    net/session.js           Solo or online behind one interface
    net/address.js           Tidies the server address typed into the iPhone app
    game/
      game.js                The frame loop; mirrors shared state onto the screen
      level.js               Where terraces, platforms and stairs go
      environments.js        ★ How each scene looks and what happens in it
      station.js             Answer platforms          bots.js    Shootable orbs
      portal.js              Doors between scenes      avatars.js Players
      props.js               Trees, animals, figures, all built from simple shapes
    engine/                  Input, physics, camera, particles, text labels, sound
    ui/hud.js                Everything drawn in HTML
ios-resources/               The app icon and opening picture (PNG), and the drawings they come from (SVG)
scripts/mac, scripts/windows Shortcut scripts for building the iPhone app
docs/                        The guides (guide.html has them all on one page)
tools/
  app.mjs, app/              The helper behind every shortcut script
  test-rules.mjs             Checks the content and the scoring       (npm test)
  test-app-tools.mjs         Checks the helper, scripts and guides    (npm test)
  build-verses.mjs           Pulls verse text from a Bible text file into verses.js
  build-guide.mjs            Puts the guides into docs/guide.html
  copy-vendor.mjs            Copies Three.js, Socket.io and the fonts into public/
  make-icons.mjs             Turns the icon drawings into PNG files
  make-hosted.mjs            Makes a copy that loads Three.js and fonts from the web
```

The files marked ★ are the ones you will edit to add content. The `ios` folder (the Xcode project) is not in this list because the setup script creates it on the Mac.

### One rule keeps multiplayer simple

The world on screen only ever mirrors a small `progress` object (which answers were tried, which orbs were shot, the Trust score, the furthest scene). A player acts, the rules in `shared/rules.js` update `progress`, and the game shows whatever is new. Alone, those rules run in the browser. Online, the server runs the same file and sends the result to everyone. That is why late joiners and revisited scenes always look right.

### How the iPhone app is put together

The app is the `public` folder inside an app shell made by [Capacitor](https://capacitorjs.com) 8. The game needed only a few changes for that:

- It loads nothing from the internet (fonts, Three.js and the Socket.io client are in `public`).
- `viewport-fit=cover` plus the `--sat`, `--sar`, `--sab`, `--sal` variables at the top of `style.css` keep buttons clear of the notch and the home bar.
- Inside the app there is no server at the page's own address, so "Walk together" asks for one (`main.js`, `net/address.js`).

There is no Swift code of our own. `tools/app/ios.mjs` sets the icon, the opening picture, the display name and three `Info.plist` settings on Capacitor's stock project.

## Adding content

### Change or add a question

Open `public/js/content/scenes.js`. Each scene has one or more `stations`; a station is one question:

```js
{
  id: "s2q1", weight: 8,                    // how far the first answer moves the Trust meter
  prompt: "…the question…",
  choices: [                                // 2 to 4; exactly one has correct: true
    { id: "a", short: "On the sign", text: "The full answer.", correct: true,
      verse: "Genesis 1:29", feedback: "Shown with the verse after the step." },
    …
  ],
  bots: [                                   // the orbs that float above this question
    { id: "s2b1", label: "DRY LAND", kind: "word", verse: "Genesis 1:9", note: "A line of reflection." },
    { id: "s2b9", label: "A TEMPTATION", kind: "whisper", verse: "Psalm 84:11",
      compare: "Genesis 2:16-17", compareLabel: "What God had said", note: "…" },
  ],
  requireBots: true,                        // optional: platforms appear only after every whisper is shot
}
```

Keep all the `weight` values adding up to 100. Then run `npm test`, which checks the weights, the ids and that every verse has text.

### Add or change a verse

Verses are written as plain references (`"Proverbs 3:5-6"`). The text is never typed by hand: `tools/build-verses.mjs` copies it from a Bible text file.

```bash
mkdir data
curl -o data/vref.txt        https://raw.githubusercontent.com/BibleNLP/ebible/main/metadata/vref.txt
curl -o data/eng-engwebu.txt https://raw.githubusercontent.com/BibleNLP/ebible/main/corpus/eng-engwebu.txt
npm run verses
```

If a book is not yet listed in the `BOOKS` table at the top of that script, add it. Long verses can be shortened in its `EXCERPTS` table; cuts are always marked with an ellipsis.

**Translation.** The game ships with the World English Bible Updated (WEBU), a modern-English translation in the public domain. To use another translation, point the script at its text file and change `TRANSLATION` at the top. Check the copyright terms of any translation you swap in.

### Add a scene

1. Add the scene to `SCENES` in `scenes.js` with its `row`, `col`, questions and orbs.
2. Add `ENV[id]` in `game/environments.js`: island colors, a starting sky, and a `build(e)` function that places trees and props. The comment at the top of that file lists the toolbox (`e.put`, `e.beat`, `e.atmos`, …). Copy the scene closest to what you want.
3. Run `npm run verses` and `npm test`.

The layout (terraces, platforms, stairs, portals) is generated from the number of questions, so there is no level to build by hand.

### Change the scoring

Edit `applyAnswer()` in `public/js/shared/rules.js`. Because the server imports the same file, both sides stay in step.

### Add a new shared action

Write an `apply…()` function in `rules.js`, add a `Room` method that calls it, add a `socket.on(…)` in `server.js` that calls the method and then `sendProgress()`, and add a matching method to `Session` in `net/session.js`.

After any change to the game, the iPhone app has to be built again before the change shows up there.

## Notes

- **Movement and looking** use the browser's Pointer Lock API (what Three.js's `PointerLockControls` wraps) with a third-person camera, plus touch controls. Where a browser refuses pointer lock, the game falls back to hold-and-drag.
- **Sound** is synthesized in the browser, so there are no audio files. The music moves from stillness through peace and Eden to unease, the Fall, and hope.
- **Saving.** A solo journey is saved on that device (the browser's local storage, or the app's).
- **Chat** is text only.
- **Three.js** and **Socket.io** are © their authors, MIT license (see the files in `public/vendor`).
- **Fonts.** Atkinson Hyperlegible, IM Fell English and IM Fell English SC, under the SIL Open Font License (see the files in `public/fonts`).
- **Scripture** quotations are from the World English Bible, which is in the public domain. "World English Bible" is a trademark of eBible.org.
# trustpathiphone
