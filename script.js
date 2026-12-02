'use strict';

/* ---------- Settings ---------- */
const CURRENCY = '€';

const TYPES = {
  x2: { label: '×2', multiplier: 2 },
  zero: { label: '0', multiplier: 0 },
};

// Slices clockwise, starting just below the pointer. 3 × ×2 and 5 × 0.
const SLICES = ['x2', 'zero', 'zero', 'x2', 'zero', 'x2', 'zero', 'zero'];

const SLICE_DEG = 360 / SLICES.length;
const WHEEL_R = 168;
const PEG_R = 157;
const LABEL_R = 108;
const MAX_HISTORY = 12;

/* ---------- Host modes ----------
   F = fair:    every slice has the same chance.
   R = rigged:  lands on ×2 only with RIG_WIN_CHANCE (0 = never pays out).
   W = win:     always lands on ×2.
   Double-tap the logo in the header to switch F → R → W → F.
   A small letter in the bottom-left corner shows the new mode for a second.
   You can also open the page once with ?mode=f, ?mode=r or ?mode=w.
   The mode is saved on that device. */
const RIG_WIN_CHANCE = 0;
const MODE_ORDER = ['f', 'r', 'w'];
const MODE_STORAGE_KEY = 'wheel-mode';
const REDUCED_MOTION = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

/* ---------- Elements ---------- */
const $ = (id) => document.getElementById(id);
const rotor = $('rotor');
const sun = $('sun');
const sunPulse = $('sunPulse');
const pointer = $('pointer');
const betInput = $('bet');
const spinBtn = $('spin');
const resultBox = $('result');
const historyBox = $('historyBox');
const historyList = $('history');
const soundToggle = $('soundToggle');
const wheelSvg = $('wheel');
const headerLogo = $('headerLogo');

/* ---------- Helpers ---------- */
const SVG_NS = 'http://www.w3.org/2000/svg';
const MINUS = '−';
const numberFormat = new Intl.NumberFormat(undefined, { maximumFractionDigits: 2 });

const mod = (n, m) => ((n % m) + m) % m;
const money = (n) => CURRENCY + numberFormat.format(n);

function polar(r, deg) {
  const a = (deg * Math.PI) / 180;
  return [+(r * Math.cos(a)).toFixed(3), +(r * Math.sin(a)).toFixed(3)];
}

function svg(tag, attrs, parent) {
  const node = document.createElementNS(SVG_NS, tag);
  for (const [k, v] of Object.entries(attrs)) node.setAttribute(k, v);
  if (parent) parent.appendChild(node);
  return node;
}

// Unbiased random integer in [0, n) from the browser's crypto RNG.
function randomInt(n) {
  const buf = new Uint32Array(1);
  const limit = Math.floor(0x100000000 / n) * n;
  do crypto.getRandomValues(buf); while (buf[0] >= limit);
  return buf[0] % n;
}

function randomUnit() {
  const buf = new Uint32Array(1);
  crypto.getRandomValues(buf);
  return buf[0] / 0x100000000;
}

/* ---------- Build the wheel ---------- */
function buildWheel() {
  const star = [];
  for (let i = 0; i < 32; i++) star.push(polar(i % 2 ? 180 : 212, i * 11.25 - 90).join(','));
  $('sunStar').setAttribute('points', star.join(' '));

  SLICES.forEach((type, i) => {
    const start = i * SLICE_DEG;
    const end = start + SLICE_DEG;
    const [x1, y1] = polar(WHEEL_R, start);
    const [x2, y2] = polar(WHEEL_R, end);
    const g = svg('g', { class: `slice slice--${type}` }, rotor);
    svg('path', { class: 'slice__fill', d: `M0 0 L${x1} ${y1} A${WHEEL_R} ${WHEEL_R} 0 0 1 ${x2} ${y2} Z` }, g);
    const label = svg('text', { class: 'slice__label', x: LABEL_R, y: 0, transform: `rotate(${start + SLICE_DEG / 2})` }, g);
    label.textContent = TYPES[type].label;
  });

  for (let i = 0; i < SLICES.length; i++) {
    const [cx, cy] = polar(PEG_R, i * SLICE_DEG);
    svg('circle', { class: 'peg', cx, cy, r: 5 }, rotor);
  }

  const count = (key) => SLICES.filter((k) => k === key).length;
  $('wheelTitle').textContent = `Wheel with ${SLICES.length} equal slices: ${count('x2')} pay ×2 and ${count('zero')} pay 0`;
  $('sliceInfo').textContent = `${SLICES.length} slices: ${count('x2')} × “×2” and ${count('zero')} × “0”.`;

  document.querySelectorAll('[data-currency]').forEach((n) => { n.textContent = CURRENCY; });
}

/* ---------- Sound (tiny Web Audio blips, no files needed) ---------- */
const sound = (() => {
  let ctx = null;
  let enabled = true;

  function context() {
    if (!ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return null;
      ctx = new AC();
    }
    if (ctx.state === 'suspended') ctx.resume();
    return ctx;
  }

  function blip(freq, dur, type, vol, delay = 0) {
    if (!enabled) return;
    const c = context();
    if (!c) return;
    const t = c.currentTime + delay;
    const osc = c.createOscillator();
    const gain = c.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t);
    gain.gain.setValueAtTime(vol, t);
    gain.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    osc.connect(gain).connect(c.destination);
    osc.start(t);
    osc.stop(t + dur + 0.02);
  }

  return {
    toggle() { enabled = !enabled; return enabled; },
    tick: () => blip(1700, 0.03, 'square', 0.03),
    win() {
      blip(660, 0.2, 'triangle', 0.16);
      blip(880, 0.2, 'triangle', 0.16, 0.12);
      blip(1320, 0.4, 'triangle', 0.16, 0.24);
    },
    lose() {
      blip(240, 0.25, 'sawtooth', 0.06);
      blip(170, 0.45, 'sawtooth', 0.06, 0.2);
    },
  };
})();

/* ---------- Calculator ---------- */
function readBet() {
  const raw = betInput.value.trim().replace(',', '.');
  if (raw === '') return null;
  const n = Number(raw);
  return Number.isFinite(n) && n >= 0 ? n : null;
}

function updateCalculator() {
  const bet = readBet();
  for (const [key, type] of Object.entries(TYPES)) {
    const payout = bet === null ? null : bet * type.multiplier;
    $(`payout-${key}`).textContent = payout === null ? '—' : money(payout);
    $(`diff-${key}`).textContent = payout === null ? 'Type a bet' : signed(payout - bet);
  }
}

function signed(n) {
  if (n > 0) return `+${money(n)} profit`;
  if (n < 0) return `${MINUS}${money(-n)} lost`;
  return 'no change';
}

betInput.addEventListener('input', () => {
  // Keep only digits and one decimal separator.
  const clean = betInput.value.replace(/[^\d.,]/g, '').replace(/([.,].*)[.,]/g, '$1');
  if (clean !== betInput.value) betInput.value = clean;
  updateCalculator();
});

betInput.addEventListener('keydown', (e) => {
  if (e.key === 'Enter') spin();
});

document.querySelectorAll('.presets button').forEach((btn) => {
  btn.addEventListener('click', () => {
    betInput.value = btn.dataset.amount;
    updateCalculator();
    betInput.focus();
  });
});

/* ---------- Host modes ---------- */
let mode = 'f';
let toastTimer = 0;

function loadMode() {
  try {
    const saved = localStorage.getItem(MODE_STORAGE_KEY);
    if (MODE_ORDER.includes(saved)) mode = saved;
  } catch { /* storage blocked: stay on fair */ }

  const params = new URLSearchParams(location.search);
  const fromUrl = (params.get('mode') || '').toLowerCase();
  if (MODE_ORDER.includes(fromUrl)) {
    setMode(fromUrl, false);
    params.delete('mode');
    const query = params.toString();
    history.replaceState(null, '', location.pathname + (query ? `?${query}` : '') + location.hash);
  }
  wheelSvg.dataset.mode = mode;
}

function setMode(next, announce = true) {
  mode = next;
  try { localStorage.setItem(MODE_STORAGE_KEY, mode); } catch { /* keep for this visit only */ }
  wheelSvg.dataset.mode = mode;
  if (announce) showToast(mode.toUpperCase());
}

function showToast(text) {
  let toast = document.querySelector('.host-toast');
  if (!toast) {
    toast = document.createElement('div');
    toast.className = 'host-toast';
    toast.setAttribute('aria-hidden', 'true');
    document.body.appendChild(toast);
  }
  toast.textContent = text;
  toast.classList.add('is-shown');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => toast.classList.remove('is-shown'), 900);
}

// Double-tap (or double-click) the header logo to switch mode.
let lastTap = 0;
headerLogo.addEventListener('click', () => {
  const now = performance.now();
  if (now - lastTap < 400) {
    lastTap = 0;
    setMode(MODE_ORDER[(MODE_ORDER.indexOf(mode) + 1) % MODE_ORDER.length]);
  } else {
    lastTap = now;
  }
});

function pickSlice() {
  if (mode === 'f') return randomInt(SLICES.length);
  const winChance = mode === 'w' ? 1 : RIG_WIN_CHANCE;
  const wantWin = randomUnit() < winChance;
  const pool = [];
  SLICES.forEach((key, i) => {
    if ((TYPES[key].multiplier > 1) === wantWin) pool.push(i);
  });
  return pool[randomInt(pool.length)];
}

/* ---------- Spin ---------- */
let rotation = 0;
let spinning = false;

function setRotation(deg) {
  rotation = deg;
  rotor.setAttribute('transform', `rotate(${deg})`);
  sun.setAttribute('transform', `rotate(${(-deg * 0.08).toFixed(2)})`);

  // A peg pushes the pointer down just before it passes, then lets it snap back.
  const zone = 8;
  const phase = mod(deg, SLICE_DEG);
  const push = phase > SLICE_DEG - zone ? -((phase - (SLICE_DEG - zone)) / zone) * 24 : 0;
  pointer.setAttribute('transform', `rotate(${push.toFixed(2)} 240 0)`);
}

function spin() {
  if (spinning) return;
  spinning = true;

  const bet = readBet();
  spinBtn.disabled = true;
  spinBtn.textContent = 'Spinning…';
  rotor.classList.remove('has-winner');
  rotor.querySelectorAll('.is-winner').forEach((n) => n.classList.remove('is-winner'));
  resultBox.className = 'result';
  resultBox.innerHTML = '<p class="result__hint">Spinning…</p>';

  // The slice follows the host mode. The stop point inside the slice is always random.
  const index = pickSlice();
  const offset = (randomUnit() - 0.5) * SLICE_DEG * 0.7;
  const target = -(index * SLICE_DEG + SLICE_DEG / 2 + offset);
  const turns = REDUCED_MOTION ? 1 : 5 + randomInt(3);
  const from = rotation;
  const to = from + turns * 360 + mod(target - from, 360);
  const duration = REDUCED_MOTION ? 1200 : 5200 + randomInt(1200);

  const t0 = performance.now();
  let lastPeg = Math.floor(from / SLICE_DEG);

  function frame(now) {
    const t = Math.min(1, (now - t0) / duration);
    const eased = 1 - Math.pow(1 - t, 4);
    const deg = from + (to - from) * eased;
    setRotation(deg);

    const peg = Math.floor(deg / SLICE_DEG);
    if (peg !== lastPeg) {
      lastPeg = peg;
      sound.tick();
    }

    if (t < 1) requestAnimationFrame(frame);
    else finish(bet);
  }

  requestAnimationFrame(frame);
}

function finish(bet) {
  // Read the result from where the wheel actually stopped.
  const index = Math.floor(mod(-rotation, 360) / SLICE_DEG);
  const key = SLICES[index];
  const type = TYPES[key];

  rotor.classList.add('has-winner');
  rotor.children[index].classList.add('is-winner');

  if (key === 'x2') {
    sunPulse.classList.remove('is-pulsing');
    void sunPulse.getBoundingClientRect(); // restart the animation
    sunPulse.classList.add('is-pulsing');
    sound.win();
  } else {
    sound.lose();
  }

  showResult(key, type, bet);
  addHistory(key, type, bet);

  spinning = false;
  spinBtn.disabled = false;
  spinBtn.textContent = 'Spin again';
}

function showResult(key, type, bet) {
  resultBox.className = `result result--${key}`;
  const label = `<p class="result__label">${type.label}</p>`;

  if (bet === null) {
    resultBox.innerHTML = `${label}<p class="result__main">Landed on ${type.label}</p>
      <p class="result__sub">Type a bet to see the winnings.</p>`;
    return;
  }

  const payout = bet * type.multiplier;
  const main = payout > 0 ? `You win ${money(payout)}` : `You get ${money(0)}`;
  const sub = payout > 0
    ? `Your ${money(bet)} bet doubled (+${money(payout - bet)})`
    : `The ${money(bet)} bet is lost (${MINUS}${money(bet)})`;
  resultBox.innerHTML = `${label}<p class="result__main">${main}</p><p class="result__sub">${sub}</p>`;
}

function addHistory(key, type, bet) {
  const li = document.createElement('li');
  li.className = `is-${key}`;
  li.textContent = bet === null ? type.label : `${type.label} → ${money(bet * type.multiplier)}`;
  historyList.prepend(li);
  while (historyList.children.length > MAX_HISTORY) historyList.lastElementChild.remove();
  historyBox.hidden = false;
}

spinBtn.addEventListener('click', spin);
$('hub').addEventListener('click', spin);

soundToggle.addEventListener('click', () => {
  const on = sound.toggle();
  soundToggle.setAttribute('aria-pressed', String(on));
  soundToggle.textContent = on ? 'Sound on' : 'Sound off';
});

/* ---------- Start ---------- */
buildWheel();
loadMode();
setRotation(-SLICE_DEG / 2); // start with a slice centered on the pointer
updateCalculator();
