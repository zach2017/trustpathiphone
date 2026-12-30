# 2. Get your tools ready

You do this guide once. It takes a while, mostly waiting for downloads.

> **School example.** This is the first day of school: getting your locker, your books and your supplies. It is not the fun part, but nothing else works until it is done.

**Roads B and C:** do Parts 1, 2, 3 and 6 on the Windows PC. Parts 2 and 4 also have to be done on the Mac. If the Mac belongs to someone else, ask them, or do those parts together.

## Part 1. Unpack the project

The project comes as one **zip** file. A zip is many files squeezed into one, like clothes in a suitcase.

**On Windows**

1. Find `trust-path.zip` in your Downloads folder.
2. Right-click it and choose **Properties**. If you see a box that says **Unblock**, check it and click **OK**. (Windows puts a warning on files from the internet. This removes it, so the shortcut scripts open without extra questions.)
3. Right-click the zip again and choose **Extract All**, then click **Extract**. A window opens that shows one folder named `trust-path`. That folder is the project.
4. Move that `trust-path` folder to a short, plain place. A good one is `C:\code\trust-path`. Avoid a place with spaces in its name.

**On a Mac**

1. Double-click `trust-path.zip` in Downloads. A `trust-path` folder appears.
2. Drag that folder into your **home folder** (the one with the house icon and your name). Do not keep it in Documents or on the Desktop if those are stored in iCloud, because iCloud can move files away while Xcode is using them.

## Part 2. Install Node.js (Windows and Mac)

**Node.js** runs JavaScript outside a web browser. The game server and all the helper scripts need it.

1. Go to <https://nodejs.org>.
2. Download the version marked **LTS**. LTS means "long-term support": the steady one.
3. Open the file you downloaded and click through the installer. The normal choices are fine.
4. Open a **new** command window (see the box below) and type:

   ```
   node -v
   ```

You should see a version number that starts with 22 or a higher number:

```
v24.12.0
```

If you see "not recognized" or "command not found", close the window, open a new one, and try again. A window that was open before the install does not know about Node yet.

### How to open a command window

A **command window** is a place where you type commands instead of clicking.

> **Store example.** Most of the store is self-service: you point and take. The deli counter is different. You have to say exactly what you want, in words. A command window is the deli counter of your computer.

- **Windows:** click Start, type `cmd`, and press Enter. The app is called **Command Prompt**. (These guides use Command Prompt, not PowerShell. A few commands behave differently in PowerShell.)
- **Mac:** hold Command and press the space bar, type `Terminal`, and press Return.

### How to go to the project folder

Commands work in one folder at a time. Before you use this project, you move into its folder. The command is `cd`, for "change directory".

- **Windows, the quick way:** open the `trust-path` folder in File Explorer, click the address bar at the top, type `cmd`, and press Enter. A Command Prompt opens already in that folder.
- **Mac, the quick way:** in Terminal type `cd` and a space, then drag the `trust-path` folder from Finder into the Terminal window, and press Return.
- **By typing:**

  ```
  cd C:\code\trust-path        (Windows)
  cd ~/trust-path              (Mac)
  ```

> **School example.** `cd` is walking to the right classroom. You cannot hand in your math homework while you are standing in the gym.

## Part 3. A place to edit code (Windows and Mac)

You can open the game's files in any plain-text editor. A good free one is **Visual Studio Code**, from <https://code.visualstudio.com>. After you install it, use **File > Open Folder** and choose the `trust-path` folder.

## Part 4. Install Xcode (Mac only)

1. Open the **App Store** app on the Mac.
2. Search for **Xcode** and click **Get**. It is free. It is also very large, so this can take an hour or more.
3. Open Xcode. The first time, it asks you to agree to its license and it installs some extra parts. Say yes.
4. It asks which platforms you want. Make sure **iOS** is checked, then let it download. This is what gives you pretend iPhones.

This project needs **Xcode 26 or newer**. In December 2026, Apple's list says Xcode 27 needs macOS Tahoe 26.6 or later, and Xcode 26 needs macOS Sequoia 15.6 or later. If the App Store says your Mac's system is too old for Xcode, see [Guide 9](09-fixing-problems.md), "The App Store will not give me Xcode".

To check from Terminal:

```
xcodebuild -version
```

You should see something like:

```
Xcode 27.1
Build version …
```

## Part 5. Let the helper check your computer

The project has a helper that looks at your computer and tells you what is ready.

**By hand** (in the project folder):

```
node tools/app.mjs check
```

**The shortcut**

- Windows: double-click `scripts\windows\1-check.cmd`
- Mac: `sh scripts/mac/1-check.sh`

On a Mac that is ready you should see lines like these:

```
== This computer ==
  A Mac. Project folder: /Users/sam/trust-path
  OK    Node.js 24.12.0
  NOTE  The project's packages are not installed yet (11 missing). Get them with:  npm install

== Building iPhone apps on this Mac ==
  OK    Xcode 27.1
  OK    7 pretend iPhones, for example iPhone 17 (iOS 27.1)
  NOTE  The Xcode project is not made yet. Make it with:  node tools/app.mjs setup

== Nothing to fix ==
```

How to read it:

- **OK** means ready.
- **NOTE** is good to know. There is nothing to fix.
- **FIX** means something is missing. The lines under it say what to do.

## Part 6. Get the project's packages (Windows and Mac)

The project uses some free tools made by other people. Those tools are called **packages**. The file `package.json` lists them. This command downloads them:

```
npm install
```

You should see a line like this one (your numbers may differ):

```
added 178 packages in 9s
```

A new folder named `node_modules` appears. It is large, and that is normal. You never change anything inside it.

On the Mac you can skip this step if you use the setup script in Guide 4 or 5. It runs `npm install` for you.

## You are ready when

- `node -v` shows 22 or higher.
- The check shows no **FIX** lines.
- On the Mac, `xcodebuild -version` shows Xcode 26 or higher.

**Next:** [Change the game and try it](03-change-and-try-the-game.md)
