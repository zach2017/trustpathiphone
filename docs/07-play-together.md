# 7. Play together

Two to six people can walk the path in one room. This guide shows how to set that up at home or in a classroom, in a browser or in the iPhone app.

## How it works

One computer runs a small program called the **game server**. Every player's device talks to that one computer. The server keeps the shared score and tells everyone what the others did.

> **School example.** A quiz game where the teacher keeps score on the whiteboard. Every team tells the teacher its answer, and the whole class can see the board. If each team kept its own score, the numbers would never match.

```
   phone  ---\
   phone  ----+--->  the computer running the game server  (one scoreboard for everyone)
   laptop ---/
```

The iPhone app has the whole game inside it, but **not** the server. That is why the app asks where the server is.

## Step 1. Start the server

Use any computer on the Wi-Fi: the Windows PC or the Mac.

- Windows: double-click `scripts\windows\2-play-in-browser.cmd`
- Mac: `sh scripts/mac/play-in-browser.sh`
- Or by hand, in the project folder: `npm start`

You should see:

```
The Trust Path is running.
  On this computer:   http://localhost:3000
  On the same Wi-Fi:  http://192.168.1.20:3000
```

The **Wi-Fi line** is the one the other players need. Your numbers will be different. Leave this window open for as long as you play.

> **Store example.** The address is like "Aisle 7, shelf 3". The numbers with dots say which computer. The `3000` after the colon says which door on that computer.

## Step 2. Everyone joins

Every device has to be on the **same Wi-Fi** as the computer running the server.

### In a web browser (any phone, tablet or computer)

1. Open the browser and type the Wi-Fi address, for example `http://192.168.1.20:3000`.
2. Type your name and tap **Walk together**.
3. Everyone types the same **room code**. It can be any 3 to 6 letters or numbers, such as `EDEN`. The first person to use a code creates the room.
4. Tap **Join or start the room**.

### In the iPhone app

1. Open the app, type your name, and tap **Walk together**.
2. In **Game server address**, type the Wi-Fi address. You can leave off `http://` and the app will add it.
3. Type the same room code as everyone else and tap **Join or start the room**.
4. The first time, the iPhone asks whether the app may find devices on your local network. Tap **Allow**, then tap **Join or start the room** once more.

The app remembers the address for next time.

> **School example.** The local-network question is a hall pass. Without it the app must stay in its own classroom. With it, the app may walk down the hall to the room where the server is.

### Two ways to play

The first player picks one when making the room:

- **Together**: one shared path and one shared Trust meter. An answer by anyone counts for everyone.
- **Friendly race**: everyone answers alone, and the scores are compared at the end.

## If someone cannot join

Try these in order.

1. **Same Wi-Fi?** A phone on mobile data, or on a guest network, cannot reach the computer.
2. **Is the server still running?** Look at its window. If it was closed, start it again.
3. **Right address?** Use the Wi-Fi line, not `localhost`. `localhost` always means "this device", so on a phone it points at the phone.
4. **Windows firewall.** The first time the server starts, Windows asks whether to allow it. If someone clicked Cancel, see [Guide 9](09-fixing-problems.md), "A phone cannot open the game".
5. **iPhone app only:** open the iPhone's **Settings > Privacy & Security > Local Network** and make sure **Trust Path** is switched on.
6. **School or library Wi-Fi.** Many of these networks stop devices from talking to each other on purpose. Nothing is broken. Ask the teacher or the person who runs the network, or use a home Wi-Fi.

A quick test that separates "network problem" from "app problem": open the Wi-Fi address in Safari on the same iPhone. If Safari cannot load the game either, the problem is the network, not the app.

## Friends who are far away

A server on your home Wi-Fi can only be reached from inside your home. For friends in other houses, the server has to run on a computer on the internet, at an address that starts with `https://`. Setting that up is a job for a grown-up who knows web hosting. `README.md` has a short note on it.

When you have such an address, type it into the app's **Game server address** box just the same, for example `https://trust-path.example.com`.

## No Mac at all

Without a Mac you cannot build the app. But an iPhone can still play in its browser, and you can put a shortcut on the Home Screen:

1. Start the server and open the Wi-Fi address in **Safari** on the iPhone.
2. Tap the **Share** button (the square with an arrow pointing up).
3. Tap **Add to Home Screen**, then **Add**.

You get a Trust Path icon on the Home Screen. It is a shortcut to the web page, not a real app, so it only works while the server is running and the iPhone is on the same Wi-Fi.

## What has been tried

Joining through a typed server address was tested in a desktop browser set up to behave like the app, with two players in one room. It has **not** been tried in the real app on a real iPhone. If the app will not connect and Safari on the same phone will, please treat that as a bug in this project, and play in Safari meanwhile.

**Next:** [Make it yours](08-make-it-yours.md)
