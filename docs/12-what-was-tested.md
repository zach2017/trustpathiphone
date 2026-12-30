# 12. What was tested

Good instructions say what has been tried and what has not. This page is that list, so you know which parts to trust most and where to look first if something does not work.

The short version: **everything up to Xcode was tested. Xcode itself, and a real iPhone, were not.** This project was prepared on a computer that is not a Mac. No Windows PC was at hand either, so the Windows shortcut files were checked by reading them, not by running them.

> **School example.** A student who built a model rocket and tested the parachute, the fins and the launch pad, but has not been allowed to light the engine yet. Everything that could be checked on the ground was checked. The first real launch is yours.

## Tested, and passed

**The game, in a browser.** A desktop browser was driven by a test program at the size of a phone, with touch turned on.

- All nine scenes played start to finish, including wrong answers, falling, and the end summary.
- The on-screen stick, the jump and shoot buttons, and tapping an orb.
- Playing together: rooms, both ways to play, six players, a seventh turned away, a dropped player coming back, chat.
- Saving, continuing, and starting over.
- The game loads with **no internet**: its fonts, Three.js and the Socket.io client all come from the project folder.

**The screens only the app shows.** The game was opened the way the app opens it.

- The **Game server address** box appears, tidies what you type, and remembers it.
- Two players joined one room through a typed address on a different web origin, which is the app's situation.
- Wrong addresses give clear messages.
- **Safe areas:** with the numbers a real iPhone reports for its notch and home bar, in both directions, every button stayed clear of them and nothing overlapped.

**The helper tool, on stand-ins.** Xcode's command-line tools were replaced by small stand-in programs that record what they are asked to do. Capacitor itself was the real thing.

- `check`, `setup`, `sync`, `sim`, `sims`, `open` and `id` ran, and asked the stand-ins for the right things in the right order, for both the Xcode 26 layout and the Xcode 27 layout.
- Capacitor really created the Xcode project, and the helper's changes to it (icon, opening picture, name, three settings) were read back and checked.
- Every "something is missing" path: no Xcode, only the Command Line Tools, license not accepted, Xcode too old, no pretend iPhones, a failed build, an unknown device name.

**Reaching a remote Mac, on stand-ins.** `ssh` and `scp` were replaced by stand-ins that treat a folder on the same computer as "the Mac".

- `mac:connect`, `mac:key`, `mac:send`, `mac:check`, `mac:build` and `mac:shell` ran from start to finish.
- The files arrived byte for byte the same. A file deleted on one side was deleted on the other, and nothing else was.
- The bundle the project travels in was unpacked correctly by three different tar readers.
- The Mac scripts found Node.js when it was in each of the usual places, and said so clearly when it was nowhere.

**The automatic checks** (`npm test`) pass. They cover the questions and scoring, the address rules, the shortcut files, the pictures, and that these guides only mention files and commands that exist.

## Not tested

**Xcode and the iPhone.**

- Xcode building the project. The build command is the same one Capacitor's own tool uses, but it has not been run here.
- The app running on a pretend iPhone or a real one.
- How the game behaves inside the iPhone's built-in web view: drawing, touch, sound, the keyboard, turning the phone.
- The iPhone's local-network question, and the app reaching a game server on Wi-Fi. This is the least certain part. If the app cannot connect, Safari on the same phone can.
- Signing, Developer Mode, trusting the developer, and TestFlight. Those steps were written from Apple's instructions as they stood in December 2026, not from doing them. Apple moves buttons around between versions, so a name may differ slightly from what you see.

**Windows.**

- The `.cmd` shortcut files were not run. They are short, and an automatic check confirms each one calls a real command.
- The by-hand Windows commands in Guide 5 (`tar`, `scp`, `ssh`, the key command) are standard ones, but were not run on Windows here.

**Real networks.**

- Real `ssh` and `scp`, real passwords, and a real remote or rented Mac.
- Building over SSH on a Mac where nobody is logged in at the screen.
- Seeing the Mac's screen from Windows.

## If you find a mistake

You probably will find one or two. That is normal for a first real run. Note the guide, the step, and the exact message, then look in [Guide 9](09-fixing-problems.md). The helper is written so that a problem stops with a message, not with a half-finished change, and every step is safe to run again.

**Back to:** [Start here](00-start-here.md)
