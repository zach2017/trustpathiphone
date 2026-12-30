# Start here

You have a game called **The Trust Path**. Right now it runs in a web browser. These guides show you how to turn it into an **iPhone app**: an icon on the Home Screen that opens the game.

You do not need to know how to code to follow along. Each guide is a list of small steps. After most steps there is a box that says what you should see, so you know it worked.

## The big idea in four sentences

1. The game is a set of web pages, like a small website.
2. A free tool called **Capacitor** puts those pages inside an empty iPhone app, like putting a letter in an envelope.
3. A free Apple program called **Xcode** turns that into something an iPhone can open. Xcode only runs on a Mac.
4. So you can write the game on any computer, but a Mac has to do the last step.

> **Store example.** Think of cereal. The cereal is the game. The box is the app. The box has a name on the front, a picture, and a barcode, so the store can put it on a shelf. Capacitor makes the box. Xcode is the machine at the factory that seals it.

> **School example.** In art class you can shape your clay at any table. But the school has only one kiln, and every piece has to be baked there. Your Windows PC is a table. The Mac is the kiln.

## Pick your road

There are three ways to do this. Pick the one that matches what you have.

| Your road | What you have | Read these guides |
|---|---|---|
| **Road A** | A Mac | [2](02-get-your-tools-ready.md), [3](03-change-and-try-the-game.md), [4](04-build-on-a-mac.md), then [6](06-put-it-on-an-iphone.md) |
| **Road B** | A Windows PC, and a Mac you are allowed to use that is on the same Wi-Fi | [2](02-get-your-tools-ready.md), [3](03-change-and-try-the-game.md), [5](05-windows-and-a-remote-mac.md), then [6](06-put-it-on-an-iphone.md) |
| **Road C** | A Windows PC, and a Mac you rent on the internet | [2](02-get-your-tools-ready.md), [3](03-change-and-try-the-game.md), [5](05-windows-and-a-remote-mac.md), then [6](06-put-it-on-an-iphone.md) |

No Mac at all? You can still play the game on an iPhone in its web browser, and even put a shortcut on the Home Screen. See [Guide 7](07-play-together.md), "No Mac at all".

## What you need

| | Road A | Roads B and C |
|---|---|---|
| A computer to write on | The Mac | The Windows PC (Windows 10 or 11) |
| A Mac to build on | The same Mac | The other Mac |
| Node.js (free) | On the Mac | On the PC **and** on the Mac |
| Xcode 26 or newer (free) | On the Mac | On the Mac |
| An iPhone | Only if you want the app on a real phone | Same |
| Money | None | Road B: none. Road C: the rent for the Mac |

Everything in these guides is free except two things you may never need. One is renting a Mac (Road C). The other is Apple's paid developer program. You only need that to share the app with other people, or to send it to an iPhone that is far away from the Mac.

## Ask a grown-up first

Some steps need a parent, guardian or teacher:

- Signing in with an **Apple Account**, or making one.
- Anything that costs money.
- Installing programs on a computer that is not yours, such as a school computer.
- Turning on **Remote Login** on a Mac. This lets another computer control it.

## How to read the steps

- Steps are numbered. Do them in order.
- Text in a gray box is something to **type**, or something the computer **shows**.

  ```
  node -v
  ```

- Most guides show each job two ways. **By hand** means you type every command yourself. That is slower, but you learn what each step does. **The shortcut** is a script that does the same steps for you.

> **School example.** Doing it by hand is like long division on paper. The shortcut is the calculator. Learn the paper way once, and you will know what the calculator is doing.

- Boxes like the ones above explain a new idea with something from school or from the grocery store.
- New words are in **bold** the first time. They are all in the [word list](10-words.md).

## All the guides

1. [How it all fits together](01-how-it-works.md): the pieces and what each one does.
2. [Get your tools ready](02-get-your-tools-ready.md): install what you need, on Windows and on a Mac.
3. [Change the game and try it](03-change-and-try-the-game.md): write code and see it in a browser.
4. [Build the app on a Mac](04-build-on-a-mac.md): Road A.
5. [Windows with a Mac somewhere else](05-windows-and-a-remote-mac.md): Roads B and C.
6. [Put it on a real iPhone](06-put-it-on-an-iphone.md)
7. [Play together](07-play-together.md): the game server, and joining from the app.
8. [Make it yours](08-make-it-yours.md): name, icon, colors, questions.
9. [Fixing problems](09-fixing-problems.md): find what you see, read what to do.
10. [Word list](10-words.md)
11. [Scripts and files](11-scripts-and-files.md): every shortcut and what it runs.
12. [What was tested](12-what-was-tested.md): which parts have been tried, and which have not.

## One honest warning

These scripts and guides were written and checked without a Mac. The game, the helper tool and the sending of files to a Mac were all tested. The last step has not been run yet: Xcode building the app, and an iPhone opening it. [Guide 12](12-what-was-tested.md) says exactly what was tried. If a step does not match what you see, [Guide 9](09-fixing-problems.md) is the place to look.

**Next:** [How it all fits together](01-how-it-works.md)
