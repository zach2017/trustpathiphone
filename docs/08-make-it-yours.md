# 8. Make it yours

Small changes that make the app your own. Each one says where to make the change and how to see it.

A reminder first:

- Changes to the **game** (words, colors, questions) show in the **browser** as soon as you reload the page.
- Nothing shows in the **app** until you build again. On a Mac that is `sh scripts/mac/3-run-in-simulator.sh`. From Windows it is `scripts\windows\5-build-on-mac.cmd`.

## The name under the icon

1. Open `capacitor.config.json`.
2. Change `appName`:

   ```
   "appName": "Trust Path",
   ```

3. Build again.

Keep it short. An iPhone has room for about 12 letters under an icon. A longer name gets cut off with three dots.

> **School example.** A name tag sticker. "Alexander the Great" does not fit. "Alex" does.

## The app icon

The icon is the file `ios-resources/icon-1024.png`.

1. Make your own picture. It must be a **PNG** file, exactly **1024 by 1024** dots, with **no see-through parts**. Leave the corners square. The iPhone rounds them for you.
2. Save it over `ios-resources/icon-1024.png`, with the same name.
3. Run the checker. It measures the picture and looks for see-through parts:

   ```
   npm test
   ```

4. Build again.

If the pretend iPhone still shows the old icon, delete the app from it (press and hold the icon, then **Remove App**) and build once more. iPhones hold on to old icons for a while.

Keep important things away from the edges, and avoid small words. An icon is often shown the size of a thumbnail.

> **Store example.** The front of the cereal box. You can spot your favorite from the far end of the aisle because the picture is simple and big.

The project's own icon was drawn as `ios-resources/icon.svg`, a drawing made of shapes that you can open in a text editor. If you change it, turn it back into the PNG files with:

```
npm install --no-save sharp
node tools/make-icons.mjs
```

## The opening picture

For a second while the app starts, the iPhone shows `ios-resources/splash-2732.png`. The rules are the same as for the icon, but the size is **2732 by 2732**. The iPhone crops it to fit the screen, so keep what matters in the middle. Make its edges the same dark blue as the game (`#0b1024`) so the change from picture to game is smooth.

## The app ID

See [Guide 4](04-build-on-a-mac.md), Step 2. The shortcut changes it everywhere at once:

```
sh scripts/mac/set-app-id.sh com.yourname.trustpath
```

Pick it once and keep it. To an iPhone, an app with a new ID is a different app, with its own saved game.

## The colors

All the colors of the buttons, cards and meters are set at the top of `public/css/style.css`:

```
--deep: #0b1024;      /* night before light: backgrounds */
--ink: #151c3a;       /* raised panels */
--word: #fff8e7;      /* text */
--light: #ffe6a3;     /* first light: accent, "trust God" */
--self: #8fa0c8;      /* cool slate: "trust self" */
```

Each `#` and six letters or digits is one color. Search the web for "color picker", choose a color, and copy its code. Change one line, save, and reload the browser.

Keep the text color and the background color far apart, one light and one dark, or the words become hard to read.

## The questions and the story

Everything the game says is in `public/js/content/scenes.js`. [Guide 3](03-change-and-try-the-game.md) shows how to change the words of a question.

To add a question, an orb or a whole scene, follow "Adding content" in `README.md`. It lists the rules, such as "exactly one answer is the right one" and "the weights add up to 100". After any change there, run:

```
npm test
```

Bible verses are never typed by hand in this project. You write the reference, such as `"Proverbs 3:5-6"`, and a script copies the exact words from a Bible text file. `README.md` explains that too.

## How the game feels

`public/js/config.js` has the numbers for running speed, jump height, how fast the view turns, and more. Each line has a note saying what it does. Change one number at a time and try it.

## The version number

When you share a new version through TestFlight, Apple wants a higher number than last time. In Xcode, click the blue **App**, then **App** under TARGETS, then the **General** tab. **Version** is the number people see, like 1.1. **Build** is a counter that goes up by one each time you send a build to Apple.

> **School example.** The edition of a textbook. "Third edition" tells you it is newer than the second.

## A good habit

Change one thing, then try it. If you change five things and the game breaks, you have five suspects. If you change one, you know who did it.

**Next:** [Fixing problems](09-fixing-problems.md)
