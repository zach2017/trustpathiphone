# 3. Change the game and try it

This guide works the same on Windows and on a Mac. No Xcode is needed yet. You will start the game on your own computer, change something, and see the change.

This is where you will spend most of your time. Trying a change in a browser takes a few seconds. Building the app takes minutes. So get the game right in the browser first, then build the app.

> **School example.** You write a rough draft in pencil before you copy it in pen. The browser is the pencil. The app is the pen.

## Start the game

**By hand**

1. Open a command window in the project folder ([Guide 2](02-get-your-tools-ready.md) shows how).
2. If you have not done it yet, get the packages:

   ```
   npm install
   ```

3. Start the game server:

   ```
   npm start
   ```

You should see:

```
The Trust Path is running.
  On this computer:   http://localhost:3000
  On the same Wi-Fi:  http://192.168.1.20:3000
Phones and tablets: open the Wi-Fi address in a browser, or type it into the iPhone app.
To stop the server, press Ctrl and C together.
```

4. Open a web browser and go to `http://localhost:3000`. The title screen appears. Click **Walk alone** to play.

**The shortcut**

- Windows: double-click `scripts\windows\2-play-in-browser.cmd`
- Mac: `sh scripts/mac/play-in-browser.sh`

The shortcut starts the server and opens the browser for you.

### What is "localhost:3000"?

`localhost` means "this computer". `3000` is a **port**: a numbered door on the computer. The game server listens at door 3000.

> **School example.** The school has one street address, but many rooms. "Room 12" tells you which door to knock on. The address of your computer is the building. The port is the room number.

The second line, with numbers like `192.168.1.20`, is your computer's address on the Wi-Fi. Other devices on the same Wi-Fi use that one. Yours will have different numbers.

### Windows may ask about the firewall

The first time, Windows may show a box asking whether to let Node.js be reached from your network. Allow it. If the box offers a choice, pick **Private networks** (home), not Public. If you say no, the game still works on this PC, but phones cannot join.

### Stop the game

Click the command window, hold **Ctrl**, and press **C**. On Windows it may ask "Terminate batch job (Y/N)?" Type `Y` and press Enter.

## Make your first change

Leave the server running. Open the project folder in your code editor.

### Change 1: the line on the title screen

1. Open `public/index.html`.
2. Find this line (use the editor's Find, Ctrl+F or Command+F):

   ```
   <p class="thesis">Whose word will you stand on?</p>
   ```

3. Change the words between `>` and `<`. Leave the rest alone.
4. Save the file.
5. Go back to the browser and reload the page (F5, or Command+R on a Mac).

You should see your new words under the title.

### Change 2: the words of a question

1. Open `public/js/content/scenes.js`. All nine scenes are in this file.
2. Find this line near the top:

   ```
   prompt: "God speaks, and light appears. What does that tell you about His word?",
   ```

3. Change the words inside the quotation marks. Keep the quotation marks and the comma at the end.
4. Save, then reload the browser. Walk to the first question to see it.

### Change 3: jump higher

1. Open `public/js/config.js`. Every number that tunes the game is here.
2. Find `jumpVel: 10.8` and change it to `jumpVel: 13`.
3. Save, reload, and jump.

Put it back to `10.8` when you are done, or some jumps in the game will be too easy.

## Check your work

The project has a checker that reads the questions and the scoring and looks for mistakes, such as a question with no right answer.

```
npm test
```

You should see:

```
All rule checks passed.
…
All 10 app-tool checks passed.
```

If it prints an error instead, read the last few lines. They say what is wrong. The most common mistake is a missing quotation mark or comma.

> **Store example.** The cashier scans every item before you pay. If a barcode will not scan, you find out at the register, not at home. `npm test` is the scanner.

## Try it on a phone, before there is any app

A phone can already play the game in its web browser.

1. Make sure the phone is on the **same Wi-Fi** as your computer.
2. On the phone, open Safari and type the Wi-Fi address the server printed, for example `http://192.168.1.20:3000`.

You should see the title screen, with a stick and buttons for your thumbs once you start.

If it does not load, see [Guide 9](09-fixing-problems.md), "A phone cannot open the game".

## Where things are

| To change | Open |
|---|---|
| Questions, answers, verses shown, the story | `public/js/content/scenes.js` |
| Speeds, jump, sizes | `public/js/config.js` |
| Colors and layout of the buttons and cards | `public/css/style.css` |
| The words on the title screen and menus | `public/index.html` |
| How each scene looks (trees, sky, animals) | `public/js/game/environments.js` |

`README.md` in the project folder has a longer map of the code and explains how to add a new question or scene.

## Remember

A change you make here shows up in the **browser** as soon as you reload. It does **not** show up in the **iPhone app** until the app is built again. Guide 4 (Mac) and Guide 5 (Windows) show how.

**Next:** [Build the app on a Mac](04-build-on-a-mac.md), or [Windows with a Mac somewhere else](05-windows-and-a-remote-mac.md)
