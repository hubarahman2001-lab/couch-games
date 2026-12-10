**Live → [https://hubarahman2001-lab.github.io/couch-games/](https://hubarahman2001-lab.github.io/couch-games/)**

# Couch Games

Five head-to-head party games for **two players and one webcam**. Stand side by side in front of a laptop or TV: whoever is on the left of the screen is Player 1, on the right is Player 2. Your hands are the controllers.

**Play:** https://hubarahman2001-lab.github.io/couch-games/

| Game | How it works |
| --- | --- |
| **Air Hockey** | Your hand is your paddle on your half of the table. First to 7 goals. |
| **Quick Draw** | Both hold a fist. Wait… on "DRAW!", open your hand. Fastest wins; open too early and you lose the round. First to 3. |
| **Fruit Frenzy** | Fruit flies up on your side. Swipe your finger fast to slice it; bombs cost 3 points. 40 seconds. |
| **Rock Paper Scissors** | Both make a fist, count along, and throw on SHOOT!. First to 3. |
| **Balloon Pump** | Open and close your fist as fast as you can to pump your balloon. It leaks, so keep going. First to pop wins. |
| **Shadow Play** | Your body becomes a shadow on a lamp-lit wall. Glowing critters drop from the ceiling, land on your shadow and walk along it. Every second one rides on your half scores a point (golden ones score triple). Uses MediaPipe Selfie Segmentation; without a camera your hand makes a shadow puppet. |

**Party mode** plays all six in a row and crowns a champion.

## Good to know

- With the camera on, hold your hand over a button for a second to press it, so nobody has to walk back to the laptop.
- Type your names on the home screen; they're remembered on that computer.
- **No camera?** Choose *Keyboard & touch*: Player 1 uses W A S D, F (fist) and 1 2 3 (rock, paper, scissors); Player 2 uses the arrow keys, L and 8 9 0. On a touchscreen, each player touches their own half.
- Everything runs in the browser. Hand tracking is MediaPipe Hands (free, from Google), and the camera picture never leaves your computer.
- Works best in Chrome or Edge, with good light and both players about 1.5–2 metres from the camera.

## Files

| File | What it does |
| --- | --- |
| `index.html`, `styles.css` | Screens and look |
| `core.js` | The two players (camera, touch, keyboard), sound, drawing helpers |
| `hands.js` | Camera and hand tracking: palm, fingertip, fist, rock/paper/scissors |
| `main.js` | Menus, hover-to-press, party mode, the game loop |
| `games/*.js` | One file per game |

## Copyright

© 2026 Huba Rahman. All rights reserved. Do not copy, reuse or sell.

This is not open source. See [LICENSE](LICENSE).

## Design resources used
Checked on 10 Dec 2026 against the free design skills saved in the tool book, read in full: Emil Kowalski's animation review rules (strong ease-out curves, no animation from scale 0, no ease-in on UI, press scale 0.97, reduced motion respected) and Charles' design-principles floors (44px touch targets, 12px minimum text, 16px inputs, hover effects only on real pointers, visible focus, pinch-zoom never locked). Plus the house rules in RULEBOOK.md: drawn SVG icons instead of emoji, self-hosted fonts, its own look.
