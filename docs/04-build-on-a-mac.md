# 4. Build the app on a Mac

This is **Road A**. You sit at the Mac and do everything there. At the end, the game is running as an app on a pretend iPhone on the Mac's screen.

If you are on Roads B or C, read this guide anyway. The Mac does these same steps for you in Guide 5, and it helps to know what they are.

## Before you start

- Node.js and Xcode are installed, and you have opened Xcode once ([Guide 2](02-get-your-tools-ready.md)).
- The `trust-path` folder is in your home folder.
- Terminal is open **in the project folder**.

## By hand

Nine steps. Steps 1 to 4 happen once. After that, the daily loop is only Step 9.

### Step 1. Get the packages

```
npm install
```

This reads the shopping list in `package.json` and downloads everything on it, including Capacitor.

### Step 2. Give the app its own ID

Every app has an **app ID** (Apple calls it a bundle identifier). No two apps in the world may share one.

> **Store example.** The barcode on a box. Two products cannot have the same barcode, or the register would not know which one you are buying.

An app ID is written backwards-website style: two or more words joined by dots. Letters and numbers only. Each word starts with a letter.

1. Open `capacitor.config.json` in your editor.
2. Change the sample ID to your own. Use your name or your family's name in the middle:

   ```
   "appId": "com.samrivera.trustpath",
   ```

3. Save the file.

Do this **before** Step 3. The next step copies the ID into the Xcode project. If you change your mind later, use the shortcut `sh scripts/mac/set-app-id.sh` with the new ID. It changes the ID in both places.

### Step 3. Make the Xcode project

```
npx cap add ios
```

`npx` runs a tool from `node_modules`. `cap` is Capacitor. This unpacks an empty iPhone app into a new folder named `ios` and copies your game into it.

You should see lines like these:

```
✔ Adding native Xcode project in ios
✔ Copying web assets from public to ios/App/App/public
✔ Updating iOS plugins
[success] ios platform added!
```

### Step 4. Put in the icon and settings

A fresh Capacitor app has Capacitor's icon and is missing three settings this game needs. One command fixes that:

```
node tools/app.mjs prepare
```

You should see:

```
== Putting the game's icon, name and settings into the app ==
  OK    set setting NSLocalNetworkUsageDescription
  OK    set setting NSAppTransportSecurity
  OK    set setting UIStatusBarHidden
  OK    set picture AppIcon.appiconset/AppIcon-512@2x.png
  OK    set picture Splash.imageset/splash-2732x2732.png
  …
```

Want to know what those are, or do them by clicking in Xcode instead? See "What prepare changes" at the end of this guide.

### Step 5. Sync

```
npx cap sync ios
```

**Sync** copies the newest files from `public` into the app. You will run this every time you change the game.

### Step 6. Open the project in Xcode

```
npx cap open ios
```

Xcode opens with a project called **App**.

### Step 7. Pick a pretend iPhone

At the top of the Xcode window, in the middle, you see **App** and then the name of a device. Click the device name. A list opens. Under the simulators, pick an iPhone, for example **iPhone 17**.

If the list has no iPhones, Xcode still needs its iOS part. See [Guide 9](09-fixing-problems.md), "There are no pretend iPhones".

### Step 8. Press Run

Click the **Run** button. It is the triangle near the top left. (Or choose **Product > Run**.)

The first build takes several minutes. Xcode downloads Capacitor's own code from GitHub, so the Mac needs internet this one time. Later builds are much faster.

You should see a pretend iPhone appear, show the opening picture for a moment, and then the title screen of The Trust Path. Click **Walk alone**. Hold the Mac's mouse button down on the left stick to move.

To stop the app, click the square **Stop** button in Xcode.

### Step 9. The daily loop

From now on, after you change the game:

```
npx cap sync ios
```

Then press **Run** in Xcode again.

> **School example.** Sync is packing your backpack. Run is walking to school. If you change your homework after you pack, pack again before you leave.

## The shortcut

These scripts do the steps above.

| Script | Does these steps |
|---|---|
| `sh scripts/mac/set-app-id.sh com.yourname.trustpath` | Step 2 |
| `sh scripts/mac/2-setup.sh` | Steps 1, 3, 4 and 5. Safe to run again any time. |
| `sh scripts/mac/3-run-in-simulator.sh` | Step 5, then it builds and runs the app without you clicking in Xcode |
| `sh scripts/mac/4-open-in-xcode.sh` | Steps 5 and 6 |

So the short version of this whole guide is:

```
sh scripts/mac/set-app-id.sh com.yourname.trustpath
sh scripts/mac/2-setup.sh
sh scripts/mac/3-run-in-simulator.sh
```

The last one ends like this:

```
== Building the app for iPhone 17 (iOS 27.1) ==
  The first build also downloads Capacitor from GitHub, so it can take several minutes.
  Everything Xcode says is saved in build/xcodebuild.log
    … still building (45 seconds so far)
  OK    Built in 212 seconds

== Starting it on the pretend iPhone ==
  OK    The game is running on iPhone 17
  OK    A picture of its screen is in build/simulator.png
```

To choose a different pretend iPhone:

```
sh scripts/mac/list-simulators.sh
sh scripts/mac/3-run-in-simulator.sh --device "iPhone 17 Pro"
```

And the daily loop becomes one line:

```
sh scripts/mac/3-run-in-simulator.sh
```

## For the curious: building without clicking

The run-in-simulator script uses Xcode's command-line tools. These are the same commands, typed by hand. Replace `THE-LONG-ID` with the ID of a pretend iPhone from the first command, and use your own app ID in the last one.

```
xcrun simctl list devices available

cd ios/App
xcrun xcodebuild -project App.xcodeproj -scheme App -configuration Debug -destination "id=THE-LONG-ID" -derivedDataPath ../../build/ios

xcrun simctl boot THE-LONG-ID
xcrun simctl install THE-LONG-ID ../../build/ios/Build/Products/Debug-iphonesimulator/App.app
xcrun simctl launch THE-LONG-ID com.yourname.trustpath
xcrun simctl io THE-LONG-ID screenshot ../../build/simulator.png
```

The pretend iPhone runs even when its window is closed. To see it, open the window from Xcode's menu: **Xcode > Open Developer Tool**, then **Device Hub** (Xcode 27) or **Simulator** (Xcode 26).

Capacitor also has its own one-line version, which asks you to pick a device: `npx cap run ios`.

## What prepare changes

`node tools/app.mjs prepare` edits two things inside the `ios` folder. It only writes what is different, so running it twice does no harm. Here is each change, and how to make it by clicking in Xcode if you would rather.

**1. The icon and the opening picture.** It copies `ios-resources/icon-1024.png` over Capacitor's icon, and `ios-resources/splash-2732.png` over Capacitor's opening picture.

*By clicking:* in Xcode's left list open **App > App > Assets**. Click **AppIcon** and drag your icon file onto the box. Click **Splash** and drag the opening picture onto each of its three boxes.

**2. Four lines in the app's settings file.** The file is `ios/App/App/Info.plist`. An iPhone reads it before it runs the app.

> **Store example.** The label on the back of the box: ingredients and warnings. The store reads the label, not the cereal.

| Setting | Xcode's name for it | Why the game needs it |
|---|---|---|
| `CFBundleDisplayName` | Display Name | The name under the icon. It is taken from `appName` in `capacitor.config.json`. |
| `NSLocalNetworkUsageDescription` | Privacy - Local Network Usage Description | An iPhone asks the player before an app may talk to other devices on the Wi-Fi. This is the sentence it shows. Needed for **Walk together**. |
| `NSAppTransportSecurity` > `NSAllowsLocalNetworking` | App Transport Security Settings > Allow Local Networking | Lets the app talk to a game server on the same Wi-Fi whose address starts with `http://`. |
| `UIStatusBarHidden` | Status bar is initially hidden | Hides the clock and battery row while you play. |

*By clicking:* click the blue **App** at the very top of the left list, then **App** under TARGETS, then the **Info** tab. Hover over any row, click the **+** that appears, and add each setting from the table. The name under the icon is on the **General** tab, in **Display Name**.

**Next:** [Put it on a real iPhone](06-put-it-on-an-iphone.md), or [Play together](07-play-together.md)
