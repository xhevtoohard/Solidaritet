# Spin the Wheel — Gjimnazi “Xhevdet Doda”

A small spin-the-wheel mini game with a winnings calculator, in the school logo's colours.

- 8 equal slices: 3 × **×2** and 5 × **0**.
- Type any bet. The calculator shows what you get for each result, and the payout after each spin.
- No balance is stored. The page only does the maths.
- Three host modes: **F** fair, **R** rigged (always 0), **W** always ×2. See below.

## Run it

Open `index.html` in any browser. No install or server is needed.
The fonts load from Google Fonts. Offline, the page falls back to built-in fonts.

To put it online for free: in the repository on GitHub, go to **Settings → Pages**, set the source to this branch, and save.

## Host modes

Made for a psychology class experiment with fake money.

| Mode | What happens |
| --- | --- |
| **F** fair | Every slice has the same chance (3 in 8 to land on ×2). |
| **R** rigged | Always lands on 0. |
| **W** win | Always lands on ×2. |

**Double-tap the logo in the header** to switch F → R → W → F. A small letter shows in the bottom-left corner for a second.
You can also open the page once with `?mode=f`, `?mode=r` or `?mode=w`. The page then removes this part from the address bar.

The mode is saved on that device. The small dash on the left of the wheel ring shows it: black = F, red = R, yellow = W.

To let rigged mode pay out sometimes, set `RIG_WIN_CHANCE` at the top of `script.js` (for example `0.2` for 1 win in 5 spins).

## Change things

At the top of `script.js`:

- `CURRENCY`: the symbol shown before amounts (default `€`).
- `TYPES`: slice labels and how much each one pays.
- `SLICES`: the order of the slices on the wheel.

The colours are CSS variables at the top of `style.css`.
