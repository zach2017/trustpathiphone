# 6. Put it on a real iPhone

So far the app has run on a pretend iPhone. This guide puts it on a real one.

There are two ways.

| | Way 1: with a cable | Way 2: TestFlight |
|---|---|---|
| Cost | Free | Apple's paid developer program |
| Whose iPhone | Your own | Yours, and people you invite |
| Where the Mac is | Next to the iPhone | Anywhere |
| How long it lasts | 7 days, then build again | About 3 months for each build |
| Who can set it up | You, with an Apple Account | An adult |

Most people start with Way 1.

## Before you start

- The app runs on a pretend iPhone ([Guide 4](04-build-on-a-mac.md) or [Guide 5](05-windows-and-a-remote-mac.md)).
- The app has **your own app ID**, not the sample `com.example.trustpath`. Apple gives each ID to one person only, so the sample will not work for you. If you have not changed it yet:

  ```
  sh scripts/mac/set-app-id.sh com.yourname.trustpath
  ```

- You can see the Mac's screen. These steps are clicks in Xcode. (From Windows, that means Part 6 of Guide 5.)
- The iPhone runs iOS 15 or newer and you know its passcode.
- A grown-up is OK with you using an **Apple Account** in Xcode.

## Way 1: with a cable and a free Apple Account

### Step 1. Sign in to Xcode

1. In Xcode, open the **Xcode** menu and choose **Settings**.
2. Click **Apple Accounts**. (Older versions call this tab **Accounts**.)
3. Click **+**, choose **Apple Account**, and sign in.

Type the password yourself, or have your grown-up type it. Never type an Apple Account password into anything except Apple's own window.

### Step 2. Open the project

```
sh scripts/mac/4-open-in-xcode.sh
```

This also syncs your newest game files.

### Step 3. Sign the app

1. In the list on the left, click the blue **App** at the very top.
2. In the middle, under **TARGETS**, click **App**.
3. Click the **Signing & Capabilities** tab.
4. If you see a button named **Set Up Signing**, click it. Choose your **Team**. With a free account it is your name followed by **(Personal Team)**. Check that the **Bundle Identifier** is your own app ID, then click **Set Up**.

   If there is no such button, check the box **Automatically manage signing** and choose your **Team** from the menu.

> **School example.** This is the grown-up signing your permission slip. "Team" is who is signing. "Bundle Identifier" is which trip the slip is for.

### Step 4. Connect the iPhone

1. Plug the iPhone into the Mac with a cable and unlock it.
2. The iPhone asks **Trust This Computer?** Tap **Trust** and enter the passcode.
3. Tell Xcode about the phone:
   - **Xcode 27:** choose **Xcode > Open Developer Tool > Device Hub**. Click your iPhone in the list. If a **Pair** button appears, click it and follow what it says.
   - **Xcode 26:** choose **Window > Devices and Simulators**. Your iPhone appears in the list after a moment.

### Step 5. Turn on Developer Mode on the iPhone

An iPhone does not run home-made apps until you tell it that you are the one making them.

1. On the iPhone, open **Settings > Privacy & Security**.
2. Scroll down to **Developer Mode** and turn it on. (It only appears after Step 4.)
3. Tap **Restart**.
4. When the iPhone comes back, it asks once more. Confirm, and enter the passcode.

> **School example.** A visitor has to sign in at the front office and wear a badge before walking the halls. Developer Mode is the iPhone handing your app a visitor badge.

### Step 6. Run it

1. At the top of the Xcode window, click the device name and pick **your iPhone** instead of a pretend one.
2. Press **Run** (the triangle).
3. Keep the iPhone unlocked. The first build for a phone takes a few minutes.

The first time, the iPhone may say **Untrusted Developer** instead of opening the app. That is expected:

1. Make sure the iPhone is on the internet.
2. On the iPhone, open **Settings > General > VPN & Device Management**.
3. Under **Developer App**, tap your Apple Account, then tap **Trust**.
4. Press **Run** in Xcode again, or tap the app's icon.

You should see the Trust Path icon on the Home Screen, and the game opens when you tap it.

### What a free account cannot do

Apple sets these limits on free accounts:

- The app stops opening after **7 days**. To get it back, plug in and press **Run** again. Your saved game is kept.
- Up to **3** home-made apps on one iPhone at a time.
- Up to **10** new app IDs every 7 days. So pick one ID and keep it.

> **Store example.** Milk has a date on it. After that date the store has to bring fresh milk. A free build is fresh for 7 days.

### After you change the game

```
sh scripts/mac/4-open-in-xcode.sh
```

Then press **Run** with your iPhone chosen. The script syncs first, so the app gets your newest files.

After the first time you may not need the cable. If the iPhone and the Mac are on the same Wi-Fi, Xcode can often find the phone without it.

## Way 2: when the Mac is far away

You cannot plug an iPhone into a rented Mac in another city. For that, Apple has **TestFlight**: Xcode sends the app to Apple, and Apple delivers it to an iPhone through a free app called TestFlight.

> **Store example.** Free samples. Before a new snack goes on the shelf for everyone, the store hands it to a few invited tasters. TestFlight is the sample table.

TestFlight needs the **Apple Developer Program**. Apple lists it at 99 US dollars a year, and the person who joins has to be an adult. So this is a job for a parent, guardian or teacher.

The steps, in short:

1. The adult joins at <https://developer.apple.com/programs/> and signs in to Xcode with that account.
2. In Xcode, choose the adult's team in **Signing & Capabilities**.
3. At the top of the window choose **Any iOS Device**, then **Product > Archive**.
4. When the archive is ready, click **Distribute App** and follow Xcode's steps to send it to Apple.
5. On the iPhone, install the **TestFlight** app from the App Store and accept the invitation.

Apple changes these screens from time to time, so follow Apple's own guide for the details: <https://developer.apple.com/testflight/>.

## Putting it in the App Store

That is a bigger project than these guides cover. It also needs the paid program, plus screenshots, a description, a privacy form and Apple's review. One thing in your favor: everything borrowed in this game may be shared. The Bible text is the World English Bible, which is in the public domain, and Three.js, Socket.io and the three fonts come with licenses that allow it. Their license files are inside `public/vendor` and `public/fonts`.

**Next:** [Play together](07-play-together.md)
