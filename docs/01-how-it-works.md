# 1. How it all fits together

This guide has no steps. It is a map. Read it once so the other guides make sense.

## The pieces

```
  YOUR GAME                 CAPACITOR                 XCODE                    IPHONE
  web pages in the    -->   puts the pages in   -->   builds the app     -->   shows the icon
  "public" folder           an empty app shell        (only on a Mac)          and runs the game
```

### The game: web pages

The game lives in the folder called `public`. It is made of three kinds of files:

- **HTML** says what is on the page (buttons, the title).
- **CSS** says how it looks (colors, sizes).
- **JavaScript** says what happens (jumping, questions, scoring).

A web browser such as Safari, Chrome or Edge knows how to read these files. That is why the game already runs in a browser.

### Capacitor: the app shell

A web page is not an app. To an iPhone, an **app** is one sealed package with a name, an icon and an ID.

**Capacitor** is a free tool that makes that package. Inside the package is one small window that works like a web browser with no buttons, and inside that window is your game. The game files are copied into the app, so the app works with no internet.

> **Store example.** At the bakery you can buy a loose roll in a paper bag. A supermarket shelf needs it wrapped, with a label, a list of what is in it, and a barcode. Same roll. Capacitor is the wrapping.

### Xcode: the builder

**Xcode** is Apple's free program for making apps. It takes the package from Capacitor and **builds** it. To build means to turn the project into the finished thing an iPhone can run.

Apple makes Xcode only for Mac computers. This is the one reason you need a Mac.

> **School example.** Anyone can write a story at home. To turn it into the school yearbook, it has to go through the one printing machine in the office. Xcode is that machine, and it sits on a Mac.

### The Simulator: a pretend iPhone

Xcode comes with pretend iPhones that show up as a window on the Mac. Older versions call this the **Simulator**. Xcode 27 calls the window **Device Hub**. You can try your app there without owning an iPhone, and without signing anything.

> **School example.** A fire drill. Everyone walks the real route, but nothing is on fire. The Simulator lets you practice the whole thing safely.

### Signing: saying who made it

Before a real iPhone will open your app, Apple wants to know who made it. Xcode does this by **signing** the app with your Apple Account.

> **School example.** A permission slip. The trip is planned, the bus is ready, but you cannot go until a grown-up signs. A free Apple Account can sign for your own iPhone. The slip is good for 7 days, then you sign again by building again.

### The server: for playing together

When friends play together, their phones have to share one scoreboard. A small program called the **game server** keeps it. It runs on a computer, not in the app. The file is `server.js`.

> **School example.** The teacher at the whiteboard keeping score for a quiz game. Each team says its answer to the teacher. The teacher writes it down where everyone can see. The teams never have to shout at each other.

The app carries the game, but it does not carry the server. So when you tap **Walk together** in the app, it asks you where the server is. [Guide 7](07-play-together.md) covers this.

## Why Windows needs help from a Mac

A Windows PC can do everything except the Xcode step:

| Job | Windows | Mac |
|---|---|---|
| Write and change the game | Yes | Yes |
| Try the game in a browser | Yes | Yes |
| Run the game server | Yes | Yes |
| Build the iPhone app | **No** | Yes |
| Put the app on an iPhone | **No** | Yes |

So on Roads B and C the PC sends the project to a Mac and asks the Mac to build it. The PC does this with a tool called **SSH**, which lets you type commands on another computer.

> **Store example.** You phone in an order to the deli counter. You are not in the store, but the person at the counter makes your sandwich exactly as you say. SSH is the phone call. The Mac is the deli counter.

## A tour of the project folder

| Folder or file | What it is |
|---|---|
| `public/` | The game. This is what goes inside the app. |
| `server.js` | The game server, for playing together. |
| `capacitor.config.json` | The label for the app: its name, its ID, and where the game files are. |
| `ios-resources/` | The app icon and the picture shown while the app opens. |
| `tools/app.mjs` | The helper. Every shortcut script runs this. |
| `scripts/mac/` | Shortcuts for a Mac. |
| `scripts/windows/` | Shortcuts for a Windows PC. |
| `docs/` | These guides. |
| `package.json` | The list of free tools the project needs. |

Three more folders appear later. You never edit them by hand.

| Appears later | Made by | What it is |
|---|---|---|
| `node_modules/` | `npm install` | The free tools from the list, downloaded. |
| `ios/` | The setup step, on the Mac | The Xcode project. The Mac keeps this one. |
| `build/` | The build scripts | Things the build makes: logs and screenshots. |

> **Store example.** `package.json` is a shopping list. `npm install` is the trip to the store. `node_modules` is the pantry after you unpack the bags. You never write on the food. If the pantry gets messy, you can empty it and shop again from the same list.

## The whole trip, in order

1. You change a file in `public/`.
2. You try it in a browser. This is fast, so you do it a lot.
3. **Sync**: the newest game files are copied into the app shell.
4. **Build**: Xcode turns the project into an app.
5. **Run**: the app starts on a pretend iPhone or a real one.

> **School example.** Steps 3 to 5 are like packing your backpack the night before. If you finish your homework after the bag is packed, the homework is not in the bag. You have to pack again. In the same way, a change to the game is not in the app until you sync and build again.

**Next:** [Get your tools ready](02-get-your-tools-ready.md)
