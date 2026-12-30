# 5. Windows with a Mac somewhere else

This is **Road B** (a Mac on your Wi-Fi) and **Road C** (a rented Mac on the internet). You write the game on a Windows PC. A Mac you cannot touch does the building.

```
   YOUR WINDOWS PC                                   THE MAC
   you write the game       -- sends the files -->   keeps a copy of the project
   you type the commands    -- over SSH -->          Xcode builds the app
   you see the result       <-- a picture --         a pretend iPhone runs it
```

Everything here also works from a Mac or a Linux computer to another Mac. The commands are the same.

## Words you will meet

- **Remote** means "far away, reached over a network". The Mac is the remote computer.
- **SSH** is a way to type commands on another computer. What you type and what comes back travel in a locked form that others on the network cannot read.
- **Address** is where the Mac is on the network. It looks like `192.168.1.50` or like `sams-mac.local`.

> **School example.** SSH is like passing a note to a friend in another classroom through a teacher you trust, inside a sealed envelope. The note gets there, nobody in the hall can read it, and the answer comes back the same way.

## Part 1. Get the Mac ready (once)

Someone has to do this part **at the Mac**, or while looking at its screen. If the Mac belongs to a parent, a friend or the school, do it with them.

### 1. Install the tools on the Mac

Install **Node.js** and **Xcode** on the Mac. [Guide 2](02-get-your-tools-ready.md), Parts 2 and 4. Open Xcode once so it can finish setting itself up.

### 2. Turn on Remote Login

Remote Login is the Mac's name for "allow SSH".

1. On the Mac, open the Apple menu and choose **System Settings**.
2. Click **General** in the sidebar, then **Sharing**.
3. Find **Remote Login** and click the small **(i)** next to it.
4. Turn **Remote Login** on.
5. Next to **Allow access for**, choose **Only these users**, click **+**, and add the Mac account you will use.
6. The window now shows a line like `ssh sam@192.168.1.50`. Write it down. The part before the `@` is the **user name**. The part after it is the **address**.

Apple's own page for this is <https://support.apple.com/guide/mac-help/mchlp1066>.

### 3. Keep the Mac awake

A sleeping Mac does not answer. In **System Settings**, type `sleep` into the search box and set the Mac to stay awake while you are working with it.

### 4. Safety rules

Remote Login lets another computer run commands on the Mac. So:

- Turn it on only on a Mac you own, or with the owner's permission.
- Use a strong password on that Mac account.
- Use it only on a network you trust, such as your home Wi-Fi.
- When the project is finished, turn Remote Login off again.

### If the Mac is rented (Road C)

Some companies rent out Macs that you reach over the internet, by the hour or the month. A few of the names are MacinCloud, MacStadium, Scaleway and Amazon (EC2 Mac). A grown-up has to set this up, because it costs money.

The company gives you an address, a user name and a password. Before paying, check four things, because plans differ:

1. Can you connect with **SSH**? The scripts here need it.
2. Is **Xcode 26 or newer** installed, or are you allowed to install it?
3. Are you allowed to install **Node.js**?
4. Can you see the Mac's **screen**? You need that for a few clicks in Xcode.

One more thing to know: you cannot plug your iPhone into a Mac that is far away. A rented Mac can run the app on a pretend iPhone. Getting it onto a real iPhone from there takes Apple's paid program. See [Guide 6](06-put-it-on-an-iphone.md), "When the Mac is far away".

## Part 2. Connect from Windows

### By hand

1. Open **Command Prompt**. Check that Windows has SSH:

   ```
   ssh -V
   ```

   You should see a line that starts with `OpenSSH`. If Windows says it does not know `ssh`, see [Guide 9](09-fixing-problems.md), "Windows does not know ssh".

2. Connect, using the line you wrote down:

   ```
   ssh sam@192.168.1.50
   ```

3. The first time, it asks:

   ```
   Are you sure you want to continue connecting (yes/no/[fingerprint])?
   ```

   Type `yes` and press Enter. This is your PC meeting the Mac for the first time. It will remember the Mac from now on.

4. It asks for the password of that Mac account. Type it and press Enter. **Nothing shows on the screen while you type.** That is normal.

5. You are now typing on the Mac. Try:

   ```
   sw_vers
   ```

   The Mac answers with its system version. To come back to Windows, type:

   ```
   exit
   ```

> **Store example.** The "are you sure" question is the cashier checking a new customer's card the first time. After that, the cashier knows you.

### The shortcut

Double-click `scripts\windows\3-connect-to-mac.cmd`. It asks for the same facts, saves them in a small file named `remote-mac.json`, and tests the connection:

```
== Where is your Mac? ==
  The Mac's address, or the whole  user@address: sam@192.168.1.50
  Folder to keep the project in on the Mac (inside your home folder) [trust-path]:
  OK    Saved in remote-mac.json:  sam@192.168.1.50, folder "trust-path"

== Testing the connection ==
  OK    Connected. It is a Mac running macOS 26.6.
  OK    Node.js 24.12.0 is installed there.
  OK    Xcode 27.1 is installed there.
```

A **FIX** line tells you what is still missing on the Mac.

Your password is typed into SSH's own question. The script never sees it and never saves it.

## Part 3. Stop typing the password (optional)

Every command asks for the Mac's password. A **key** stops that.

A key is a pair of files. The **private** half stays on your PC. The **public** half goes on the Mac. When the two match, the Mac lets you in.

> **School example.** A locker. The school keeps a record of your lock (the public half). Only you carry the key that opens it (the private half). You never hand your key to anyone.

### By hand

1. Make a key. Press Enter to accept where it is saved. It then asks for a **passphrase**, which is a password for the key itself. You may press Enter twice for none.

   ```
   ssh-keygen -t ed25519
   ```

   With no passphrase, anyone who can use your Windows account can also reach the Mac. Ask a grown-up which they want.

2. Give the Mac the public half. This is one long line. Type the Mac password one last time when asked.

   ```
   type "%USERPROFILE%\.ssh\id_ed25519.pub" | ssh sam@192.168.1.50 "mkdir -p ~/.ssh && cat >> ~/.ssh/authorized_keys"
   ```

3. Test it. This should connect without asking for the Mac password:

   ```
   ssh sam@192.168.1.50
   ```

### The shortcut

Double-click `scripts\windows\4-use-a-key.cmd`. It explains each step, asks before it changes anything, and does not add the key twice.

To undo a key later, open the file `~/.ssh/authorized_keys` on the Mac in a text editor and delete the line for your PC.

## Part 4. Send the project to the Mac

The Mac needs its own copy of the project. Three folders are never sent, because the Mac makes its own: `node_modules`, `ios` and `build`.

### By hand

These four lines pack the project into one file, copy it over, unpack it on the Mac, and tidy up. (A **tar** file is like a zip: many files in one.)

```
tar -cf trust-path.tar --exclude=node_modules --exclude=ios --exclude=build --exclude=trust-path.tar .
scp trust-path.tar sam@192.168.1.50:
ssh sam@192.168.1.50 "mkdir -p trust-path && tar -xf trust-path.tar -C trust-path && rm trust-path.tar"
del trust-path.tar
```

`scp` means "secure copy". It copies a file to the other computer over SSH. Do not leave off the `:` at the end of the second line.

### The shortcut

Double-click `scripts\windows\send-to-mac.cmd`.

```
== Sending the project to sam@192.168.1.50 ==
  81 files, 1.9 MB. Not sent: node_modules, ios, build (the Mac makes its own).
  OK    Sent.
```

The shortcut also remembers what it sent last time. If you have deleted a file on the PC since then, it deletes that one file on the Mac too, so the two copies stay the same. And it refuses to send into a folder on the Mac that already has other things in it, so it cannot overwrite someone's files by mistake.

> **Store example.** A delivery truck brings what is on today's list. It does not empty the whole store first. It also takes back the one item you canceled.

## Part 5. Build on the Mac

### By hand

1. Connect:

   ```
   ssh sam@192.168.1.50
   ```

2. You are on the Mac now. Go to the project and run the two Mac scripts from [Guide 4](04-build-on-a-mac.md):

   ```
   cd trust-path
   sh scripts/mac/2-setup.sh
   sh scripts/mac/3-run-in-simulator.sh
   exit
   ```

   The first time is slow: it downloads the packages, makes the Xcode project, and Xcode's first build downloads Capacitor.

3. Back on Windows, fetch the picture the Mac took of the pretend iPhone, and open it:

   ```
   scp sam@192.168.1.50:trust-path/build/simulator.png .
   start simulator.png
   ```

### The shortcut

Double-click `scripts\windows\5-build-on-mac.cmd`. It sends the newest files, runs the build on the Mac, shows you what the Mac says while it works, and brings the picture back:

```
== Building on the Mac ==
  From here on, the Mac is doing the work and this window shows what it says.
  …
  OK    The game is running on iPhone 17
  NOTE  Its window could not be shown from here. That is normal when you are connected from another computer.
  OK    A picture of its screen is in build/simulator.png

== Bringing the results back ==
  OK    A picture of the pretend iPhone's screen is in build/from-mac/simulator.png
```

The picture opens by itself. If you see the title screen of The Trust Path in it, the app was built and it runs.

If the build fails, the lines with `error:` are shown, and Xcode's full report is saved on your PC as `build\from-mac\xcodebuild.log`. [Guide 9](09-fixing-problems.md) lists the usual causes.

## Part 6. See the Mac's screen

A picture proves the app runs. To *play* it on the pretend iPhone, or to click in Xcode (you must, to put the app on a real iPhone), you need to see the Mac's screen from Windows.

**On the Mac (once):** System Settings > General > Sharing. Click the **(i)** next to **Screen Sharing** and turn it on. Windows viewers are not made by Apple, so also turn on **VNC viewers may control screen with password** and set a password. (If **Remote Management** is on, turn it off first. The Mac allows only one of the two.) Apple's page: <https://support.apple.com/guide/mac-help/mh11848>.

**On Windows:** install a **VNC viewer** app. Ask a grown-up to help choose one. Open it, type the Mac's address, and enter the password you set.

A rented Mac usually comes with its own way to see the screen. Use what the company tells you.

Once you can see the Mac's screen, open Xcode there and open this file: `trust-path/ios/App/App.xcodeproj`.

## The daily loop

1. Change the game on your PC.
2. Try it in the browser (`scripts\windows\2-play-in-browser.cmd`).
3. Double-click `scripts\windows\5-build-on-mac.cmd`.
4. Look at the picture that comes back.

## Other shortcuts

| Script | What it does |
|---|---|
| `scripts\windows\check-mac.cmd` | Sends the project, then runs the checkup from Guide 2 on the Mac |
| `scripts\windows\open-mac-command-line.cmd` | Connects and puts you in the project folder on the Mac. Type `exit` to come back. |
| `scripts\windows\set-app-id.cmd` | Gives the app its own ID. Run it on the PC **before the first build**, then build. |

A note about the app ID: the Mac copies it into the Xcode project the first time it builds. If you change the ID after that, also run this once on the Mac (through `open-mac-command-line.cmd`):

```
sh scripts/mac/set-app-id.sh com.yourname.trustpath
```

**Next:** [Put it on a real iPhone](06-put-it-on-an-iphone.md)
