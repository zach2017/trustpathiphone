# 9. Fixing problems

Things go wrong for everyone. Find the heading that matches what you see, and try the steps under it.

Three habits fix half of all problems:

1. **Read the message.** The last few lines usually say what is wrong, in words.
2. **Run the checkup.** `node tools/app.mjs check` (or `1-check` in the scripts folders) looks for the common causes.
3. **Close the command window and open a new one.** A window opened before you installed something does not know about it.

> **School example.** When a math answer is wrong, you do not start the whole worksheet over. You go back one line at a time until you find the slip. Do the same here: find the *first* message that looks like an error, not the last.

## On any computer

### "node is not recognized" or "command not found: node"

Node.js is not installed, or this window is older than the install.

- Install the LTS version from <https://nodejs.org> ([Guide 2](02-get-your-tools-ready.md), Part 2).
- Close the command window and open a new one.

### In PowerShell: "npm.ps1 cannot be loaded because running scripts is disabled"

Windows PowerShell is blocking npm's script. Nothing is wrong with the project.

- Use **Command Prompt** instead: click Start, type `cmd`, press Enter. These guides are written for Command Prompt.

### Windows shows a warning when I double-click a script

Windows warns about files that came from the internet.

- Click **More info**, then **Run anyway**, or **Run** if that is the button you see.
- To stop the warning for one script: right-click that file, choose **Properties**, check **Unblock**, and click **OK**.

### `npm install` stops with errors

- Check that the computer is on the internet.
- On a school network, downloads may be blocked. Ask the teacher, or do this step at home.
- Try again. A download that stopped halfway usually works the second time.

### `npm test` shows an error after I changed the game

Read the lines above the error. It names what is wrong.

- A question with no right answer, or with two.
- A verse that the game has no text for.
- A missing comma, bracket or quotation mark in `scenes.js`. Your editor often marks the spot in red.
- A new icon that is the wrong size or has see-through parts ([Guide 8](08-make-it-yours.md)).

### The browser shows the old game after I changed a file

- Did you **save** the file?
- Reload the page. If that is not enough, hold **Shift** and reload, which makes the browser fetch everything fresh.

### A phone cannot open the game

The phone shows a blank page or "cannot connect" for an address like `http://192.168.1.20:3000`.

- The phone and the computer have to be on the **same Wi-Fi**. Mobile data does not count.
- The server window has to stay open.
- Use the **Wi-Fi line** the server printed, not `localhost`.
- **Windows firewall:** if someone clicked Cancel when Windows asked about Node.js, Windows keeps blocking it. Open Start, type `Allow an app through Windows Firewall`, find the line that starts with **Node.js** in the list, and check the box under **Private**. A grown-up may need to approve this.
- **School or library Wi-Fi** often stops devices from talking to each other. That is on purpose. Try a home Wi-Fi.
- The computer's address can change from day to day. Read it again from the server window.

## On the Mac

### The App Store will not give me Xcode

The App Store offers the newest Xcode, and the newest Xcode needs a new version of macOS.

- Update macOS first: **System Settings > General > Software Update**. Then try the App Store again.
- If the Mac cannot be updated that far, this project also works with **Xcode 26**, which runs on macOS Sequoia 15.6 or later. A grown-up can download older versions of Xcode from Apple's developer site with a free Apple Account. Apple's list of which Xcode fits which macOS is at <https://developer.apple.com/support/xcode/>.

### "tool 'xcodebuild' requires Xcode, but active developer directory … is a command line tools instance"

The Mac has only the small Command Line Tools selected, not the full Xcode app.

- If Xcode is not installed, install it from the App Store.
- If it is installed, point the Mac at it. This asks for the Mac's password:

  ```
  sudo xcode-select -s /Applications/Xcode.app/Contents/Developer
  ```

### "You have not agreed to the Xcode license agreements"

- Open Xcode once and click **Agree**. Or type `sudo xcodebuild -license accept` in Terminal.

### There are no pretend iPhones

The check says "Xcode has no pretend iPhones", or the device list in Xcode has no iPhones.

Xcode needs its **iOS platform**, which is a separate large download.

- In Xcode: **Xcode > Settings > Components**. Click **Get** next to **iOS**.
- Or in Terminal: `xcodebuild -downloadPlatform iOS`

### "Node.js was not found on this Mac" (when building from Windows)

The Mac scripts look for Node.js in the usual places. If you installed it from <https://nodejs.org>, it is in one of them.

- Check on the Mac itself: open Terminal and type `node -v`.
- If that works but the script still cannot find it, Node was installed in an unusual way. Installing the LTS version from nodejs.org, on top of what is there, fixes it.

### The build fails

The script prints the lines that contain `error:` and saves everything Xcode said in `build/xcodebuild.log` (from Windows: `build\from-mac\xcodebuild.log`). Look for the first `error:` line.

- **Words like "package", "resolve" or "github":** the first build downloads Capacitor from GitHub. Check the Mac's internet and run the build again.
- **"No such module 'Capacitor'":** the same download did not finish. Run the build again. If it keeps happening, open the project in Xcode and choose **File > Packages > Reset Package Caches**.
- **"Signing for "App" requires a development team":** you are building for a real iPhone and have not chosen a team yet. [Guide 6](06-put-it-on-an-iphone.md), Step 3. (Pretend iPhones do not need a team.)
- **It worked before and now it does not:** delete the `build` folder in the project and build again. That folder only holds things the build can make again.
- **Still stuck:** run `sh scripts/mac/2-setup.sh` again. It is safe to repeat, and it puts back anything that is missing.

A fresh start, if nothing else helps: delete the `ios` folder and the `build` folder, then run setup again. You will have to choose your signing team in Xcode again afterward.

### Xcode says "Failed to register bundle identifier" or "… is not available"

Someone else already has that app ID. It is probably still the sample.

- Choose your own: `sh scripts/mac/set-app-id.sh com.yourname.trustpath`. Add something that makes it yours, such as your family name.

### The app shows the old version of the game

You changed the game but did not sync. Xcode's **Run** button builds the app, but it does not copy your new game files in.

- Run `sh scripts/mac/sync.sh`, then press **Run** again.
- Or use `sh scripts/mac/3-run-in-simulator.sh` or `4-open-in-xcode.sh`. Both sync first.

### The app opens to a blank screen

- Sync and run again (see above).
- Run `npm test` and try the game in a browser. If the browser version is broken, fix that first. The app shows the same pages.
- In Xcode, look at the gray area at the bottom of the window while the app runs. Lines that start with a red mark or contain `Error` say what went wrong.

## On the iPhone

### Developer Mode is not in Settings

It only appears after the iPhone has met Xcode.

- Plug the iPhone into the Mac, unlock it, tap **Trust**, and do Step 4 of [Guide 6](06-put-it-on-an-iphone.md). Then look in **Settings > Privacy & Security** again, at the very bottom.

### "Untrusted Developer"

- **Settings > General > VPN & Device Management**. Under **Developer App**, tap your account, then **Trust**. The iPhone has to be on the internet for this.

### The app worked last week and now it will not open

A free Apple Account signs an app for 7 days.

- Plug the iPhone into the Mac and press **Run** in Xcode again. Your saved game is still there.

### Xcode says the maximum number of apps has been reached

A free account allows 3 home-made apps on one iPhone.

- Delete one you no longer need from the iPhone and run again.

### Xcode cannot see my iPhone

- Unlock the iPhone and keep it unlocked.
- Unplug the cable and plug it in again. Try another cable. Some cables only charge.
- Look for the **Trust This Computer?** question on the iPhone.
- In Xcode 27, open **Device Hub**, select the iPhone, and follow what it says. If it is listed but not working, Control-click it, choose **Unpair**, and pair it again.
- Make sure Developer Mode is on.

### There is no sound

- Check the volume buttons, and check that the iPhone is not in **Silent mode**. Silent mode also quiets game sounds.
- Sound starts with your first tap in the game. That is a rule iPhones have for all web content.
- In the game's menu, check that it says **Sound: on**.

## Playing together

### "Could not reach a game server at …"

Go through the list in [Guide 7](07-play-together.md), "If someone cannot join". The quickest test: type the same address into Safari on that iPhone. If Safari cannot open it either, it is the network.

### The iPhone never asked about the local network, or I tapped Don't Allow

- **Settings > Privacy & Security > Local Network**. Switch **Trust Path** on. Then try joining again.

### "Something answered …, but it is not a Trust Path game server"

The address points at a different device, such as the Wi-Fi router.

- Check the numbers, and the port after the colon. It is `3000` unless you changed it.

### "That room is full"

A room holds 6 players. Use a second room code for the others.

## Reaching the Mac from Windows

### Windows does not know ssh

- Open **Settings > System > Optional features**. Click **View features**, search for **OpenSSH Client**, and install it. Then open a new Command Prompt. Microsoft's page: <https://learn.microsoft.com/windows-server/administration/openssh/openssh_install_firstuse>.

### "Connection timed out" or "Connection refused"

The PC cannot find the Mac, or the Mac is not listening.

- Is the Mac on, and awake?
- Is **Remote Login** on? ([Guide 5](05-windows-and-a-remote-mac.md), Part 1.)
- Are both on the same network (Road B)?
- Has the Mac's address changed? Look again in the Remote Login window on the Mac, then run `scripts\windows\3-connect-to-mac.cmd` to save the new one.

### "Permission denied"

The Mac answered, but did not accept you.

- Check the user name and the password. The password is the one for that account **on the Mac**.
- On the Mac, check that the account is in the **Allow access for** list under Remote Login.

### "Operation not permitted" on the Mac

A Mac protects its Documents, Desktop and Downloads folders from remote logins.

- Keep the project straight in the home folder, as `trust-path`. That is what the scripts use unless you tell them something else.

### "WARNING: REMOTE HOST IDENTIFICATION HAS CHANGED"

Your PC remembers the Mac from the first visit, and the computer at that address now looks different. Usually the Mac was reset, or a different computer got that address. It can also mean something is wrong on the network.

- **Stop and ask a grown-up.** Do not just make the warning go away.
- If you are sure why it changed, this makes the PC forget the old Mac, so it can meet the new one: `ssh-keygen -R 192.168.1.50` (use your Mac's address).

### It keeps asking for the Mac's password

- Set up a key: [Guide 5](05-windows-and-a-remote-mac.md), Part 3.
- If you made a key with a passphrase, the question you see is for the passphrase, not the Mac password.

### The build worked but no window appeared

That is normal. The pretend iPhone runs on the Mac, and its window can only appear on the Mac's own screen. Look at the picture in `build\from-mac\simulator.png`, or see the Mac's screen ([Guide 5](05-windows-and-a-remote-mac.md), Part 6).

## Still stuck?

Write down three things before you ask someone for help:

1. Which guide and which step you were on.
2. The exact command you typed.
3. The exact message you got. Copy it, do not retell it.

> **Store example.** If you tell the store "my thing is broken", they cannot help. If you bring the receipt and say "this blender, bought Tuesday, makes this noise", they can.

**Next:** [Word list](10-words.md)
