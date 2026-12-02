# Spin the Wheel — Gjimnazi “Xhevdet Doda”

A small spin-the-wheel mini game with a winnings calculator, in the school logo's colours.

- 8 equal slices: 4 × **×2** and 4 × **0**.
- Type any bet. The calculator shows what you get for each result, and the payout after each spin.
- No balance is stored. The page only does the maths.
- Every spin is fair: the browser's crypto random generator picks one of the 8 slices, each with the same chance.

## Run it

Open `index.html` in any browser. No install or server is needed.
The fonts load from Google Fonts. Offline, the page falls back to built-in fonts.

To put it online for free: in the repository on GitHub, go to **Settings → Pages**, set the source to this branch, and save.

## Change things

At the top of `script.js`:

- `CURRENCY`: the symbol shown before amounts (default `€`).
- `TYPES`: slice labels and how much each one pays.
- `SLICES`: the order of the slices on the wheel.

The colours are CSS variables at the top of `style.css`.
