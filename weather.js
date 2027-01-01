// Every visit starts sunny. Short spells of rain come and go. Birds and crickets are made by the browser, the rain is a recording.
(() => {
const scene = document.querySelector('.scene');
const btn = document.getElementById('sound');
const text = btn.querySelector('span');
const win = document.getElementById('window');
const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
const between = (a, b) => a + Math.random() * (b - a);
let sky = 'sunny';
let ctx, shower, master, birds, voices = {}, on = false, timers = [];

// ---------- small building blocks ----------
const filter = (type, freq, q = 0.4) => { const f = ctx.createBiquadFilter(); f.type = type; f.frequency.value = freq; f.Q.value = q; return f; };
const level = v => { const g = ctx.createGain(); g.gain.value = v; return g; };
const chain = (...x) => x.reduce((a, b) => (a.connect(b), b));

function build() {
  ctx = new (window.AudioContext || window.webkitAudioContext)();
  master = level(0); master.connect(ctx.destination);
  const sunny = level(0), rain = level(0);
  sunny.connect(master); rain.connect(master);
  // A real recording of light rain. It is only downloaded once someone turns the sound on.
  shower = new Audio('assets/rain.mp3');
  shower.loop = true; shower.preload = 'auto';
  chain(ctx.createMediaElementSource(shower), level(0.16), rain);
  // Birds are heard clearly, with only a trace of open air around them
  birds = level(1);
  const n = Math.floor(ctx.sampleRate * 0.3), echo = ctx.createBuffer(2, n, ctx.sampleRate);
  for (let ch = 0; ch < 2; ch++) { const d = echo.getChannelData(ch); for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / n, 3.2); }
  const room = ctx.createConvolver(); room.buffer = echo;
  chain(birds, filter('lowpass', 4200), level(0.36), sunny);
  chain(birds, room, filter('lowpass', 3600), level(0.07), sunny);
  voices = { sunny, rain };
}

// A voice somewhere outside, a little to the left or right
function place(from, to) {
  const pan = ctx.createStereoPanner ? ctx.createStereoPanner() : level(1);
  if (pan.pan) pan.pan.value = between(from, to);
  pan.connect(birds);
  return pan;
}
function note(out, t, len, loud, freqs) {
  const o = ctx.createOscillator(), g = level(0);
  o.frequency.setValueAtTime(freqs[0], t);
  freqs.slice(1).forEach((f, i, all) => o.frequency.exponentialRampToValueAtTime(f, t + len * (i + 1) / all.length));
  g.gain.setValueAtTime(0, t);
  g.gain.linearRampToValueAtTime(loud, t + len * 0.3);
  g.gain.linearRampToValueAtTime(0, t + len);
  o.connect(g).connect(out); o.start(t); o.stop(t + len + 0.02);
}
// Songbird: two to five little notes that rise and fall
function songbird() {
  const out = place(-0.7, 0.3), base = between(2100, 3000), loud = between(0.09, 0.15);
  let t = ctx.currentTime + 0.05;
  for (let i = Math.floor(between(2, 6)); i > 0; i--) {
    const len = between(0.07, 0.16), f = base * between(0.92, 1.16);
    note(out, t, len, loud, [f * 0.94, f * between(1.06, 1.2), f * between(0.84, 0.98)]);
    t += len + between(0.05, 0.13);
  }
}
// Dove: low and round, "coo, COO-oo, coo, coo"
function dove() {
  const out = place(-0.2, 0.6), f = between(430, 490), loud = between(0.1, 0.14);
  let t = ctx.currentTime + 0.05;
  for (const [len, pitch, gap, v] of [[0.3, 1, 0.1, 0.6], [0.55, 1.16, 0.16, 1], [0.38, 1, 0.14, 0.7], [0.38, 0.98, 0, 0.6]]) {
    note(out, t, len, loud * v, [f * pitch * 0.95, f * pitch * 1.03, f * pitch * 0.94]);
    t += len + gap;
  }
}
// Cricket: a few soft "chrr" sounds, then quiet
function cricket() {
  const out = place(-0.8, 0.8), f = between(3700, 4200), loud = between(0.035, 0.055);
  let t = ctx.currentTime + 0.05;
  for (let c = Math.floor(between(3, 6)); c > 0; c--) {
    for (let p = 0; p < 3; p++) { note(out, t, 0.03, loud * (0.6 + p * 0.2), [f, f * 1.01]); t += 0.045; }
    t += between(0.32, 0.4);
  }
}
// Each one has its own pace, with silence in between
const outside = [
  { sound: songbird, first: 900, min: 6000, max: 14000 },
  { sound: cricket, first: 5000, min: 11000, max: 22000 },
  { sound: dove, first: 11000, min: 22000, max: 40000 },
];
function summer() {
  timers.forEach(clearTimeout); timers = [];
  if (!on || sky !== 'sunny') return;
  outside.forEach((o, i) => {
    const again = wait => { timers[i] = setTimeout(() => { if (!document.hidden) o.sound(); again(between(o.min, o.max)); }, wait); };
    again(o.first);
  });
}

const glide = (param, v, t) => { param.cancelScheduledValues(ctx.currentTime); param.setTargetAtTime(v, ctx.currentTime, t); };
function mix(slow) {
  if (!ctx) return;
  for (const k in voices) glide(voices[k].gain, k === sky ? 1 : 0, slow ? 2 : 0.5);
  glide(master.gain, on ? 1 : 0, on ? 0.9 : 0.15);
}
// The recording plays only while it rains with the sound on, and rests otherwise
let rest;
function pour() {
  if (!shower) return;
  clearTimeout(rest);
  if (on && sky === 'rain' && !document.hidden) shower.play().catch(() => {});
  else rest = setTimeout(() => shower.pause(), document.hidden ? 0 : 6000);
}
function setSky(s) {
  sky = s; scene.dataset.sky = s;
  win.dataset.label = s === 'rain' ? 'It is raining' : 'A sunny day';
  win.dataset.sub = s === 'rain' ? 'Click to bring the sun back' : 'Click for some rain';
  win.setAttribute('aria-label', win.dataset.label + '. ' + win.dataset.sub);
  if (win.matches(':hover')) win.dispatchEvent(new Event('mouseenter'));
  mix(true); summer(); pour();
}

btn.addEventListener('click', () => {
  on = !on;
  if (on && !ctx) build();
  if (on) { ctx.resume(); shower.play().catch(() => {}); } // phones only allow sound that starts with a tap
  btn.setAttribute('aria-pressed', on);
  text.textContent = on ? 'Sound on' : 'Sound off';
  mix(); summer(); pour();
});
// Quiet when the tab is in the background
document.addEventListener('visibilitychange', () => { if (ctx) document.hidden ? ctx.suspend() : on && ctx.resume(); pour(); });

// Quiet while someone reads a project story
addEventListener('story', e => { if (ctx) e.detail ? ctx.suspend() : on && ctx.resume(); });

// Now and then the weather turns, never while someone is reading a popup
// Without the window on screen (phones, small tablets) it is always a bright day
const roomy = matchMedia('(min-width: 1001px)');
roomy.addEventListener('change', () => { if (!roomy.matches && sky === 'rain') change(true); });
let next;
function turn(wait) {
  clearTimeout(next);
  next = setTimeout(() => {
    if (document.hidden || document.querySelector('.overlay.active, .photo-modal.active')) return turn(8000);
    if (!roomy.matches) return turn(60000);
    change();
    turn(sky === 'rain' ? between(20000, 30000) : between(120000, 180000));
  }, wait);
}
function change(quick) { scene.style.setProperty('--fade', quick ? '1.4s' : '5s'); setSky(sky === 'rain' ? 'sunny' : 'rain'); }
// Clicking the window changes the weather straight away. Rain still clears up on its own.
win.addEventListener('click', () => { change(true); turn(sky === 'rain' ? 40000 : between(120000, 180000)); });
setSky(sky);
if (!still) turn(between(60000, 80000));
})();
