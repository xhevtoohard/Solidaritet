# Spin the Wheel — Gjimnazi “Xhevdet Doda”

A small spin-the-wheel mini game with a winnings calculator, in the school logo's colours.

- 8 equal slices: 4 × **×2** and 4 × **0**.
- Type any bet. The calculator shows what you get for each result, and the payout after each spin.
- No balance is stored. The page only does the maths.
- Normal mode is fair: the browser's crypto random generator picks one of the 8 slices, each with the same chance.
- Host mode (the rig) makes the wheel stop on 0 every time. See below.

## Run it

Open `index.html` in any browser. No install or server is needed.
The fonts load from Google Fonts. Offline, the page falls back to built-in fonts.

To put it online for free: in the repository on GitHub, go to **Settings → Pages**, set the source to this branch, and save.

## Host mode (rigged wheel)

Made for a psychology class experiment with fake money. When host mode is on, the wheel always lands on a 0 slice.

Turn it on or off:

- Tap the logo in the header 3 times quickly (works on phones).
- Press **Shift + R** on a keyboard.
- Open the page once with `?rig=1` (on) or `?rig=0` (off). The page then removes this part from the address bar.

The setting is saved on that device. A short "Host mode ON / off" message confirms each switch.
When host mode is on, the small dash on the left of the wheel ring turns red.

To let it pay out sometimes instead of never, set `RIG_WIN_CHANCE` at the top of `script.js` (for example `0.2` for 1 win in 5 spins).

## Change things

At the top of `script.js`:

- `CURRENCY`: the symbol shown before amounts (default `€`).
- `TYPES`: slice labels and how much each one pays.
- `SLICES`: the order of the slices on the wheel.

The colours are CSS variables at the top of `style.css`.
