// Sound effects made in the browser with Web Audio, so there are no files to load.
let context = null;
let out = null;
let enabled = true;
try { enabled = localStorage.getItem("sfx") !== "0"; } catch { /* storage blocked */ }

function audio() {
  const Context = window.AudioContext || window.webkitAudioContext;
  if (!Context) return null;
  if (!context) {
    context = new Context();
    out = context.createGain();
    out.gain.value = 0.35;
    out.connect(context.destination);
  }
  if (context.state === "suspended") context.resume().catch(() => {});
  return context;
}
// Phones only allow sound after a touch.
window.addEventListener("pointerdown", () => { if (enabled) audio(); }, { capture: true, passive: true });

function envelope(at, length, peak) {
  const gain = context.createGain();
  gain.gain.setValueAtTime(0.0001, at);
  gain.gain.exponentialRampToValueAtTime(peak, at + 0.01);
  gain.gain.exponentialRampToValueAtTime(0.0001, at + length);
  gain.connect(out);
  return gain;
}
function tone(from, to = from, length = 0.15, delay = 0, type = "sine", peak = 0.6) {
  const at = context.currentTime + delay;
  const osc = context.createOscillator();
  osc.type = type;
  osc.frequency.setValueAtTime(from, at);
  osc.frequency.exponentialRampToValueAtTime(to, at + length);
  osc.connect(envelope(at, length, peak));
  osc.start(at);
  osc.stop(at + length + 0.05);
}
function noise(length = 0.1, delay = 0, frequency = 2000, to = frequency, peak = 0.7, type = "bandpass") {
  const at = context.currentTime + delay;
  const buffer = context.createBuffer(1, Math.ceil(context.sampleRate * length), context.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < data.length; i += 1) data[i] = Math.random() * 2 - 1;
  const source = context.createBufferSource();
  source.buffer = buffer;
  const filter = context.createBiquadFilter();
  filter.type = type;
  filter.frequency.setValueAtTime(frequency, at);
  filter.frequency.exponentialRampToValueAtTime(to, at + length);
  source.connect(filter).connect(envelope(at, length, peak));
  source.start(at);
}
const notes = (list, step = 0.09, length = 0.22, type = "triangle") => list.forEach((f, i) => tone(f, f, length, i * step, type, 0.45));
const meow = (pitch = 1) => { tone(520 * pitch, 900 * pitch, 0.14, 0, "triangle"); tone(900 * pitch, 420 * pitch, 0.28, 0.13, "triangle"); };
const shutter = () => { noise(0.04, 0, 3500); noise(0.07, 0.09, 1800); };
const boom = (delay = 0) => { noise(0.5, delay, 700, 80, 1, "lowpass"); tone(110, 40, 0.45, delay, "sine", 0.8); noise(0.35, delay + 0.18, 6000, 2500, 0.3, "highpass"); };
const paper = () => { noise(0.12, 0, 4000, 1500, 0.5); noise(0.16, 0.1, 2500, 5000, 0.35); };

const sounds = {
  "year-2027": () => notes([523, 659, 784, 1047, 1319]),
  burst: () => boom(),
  "cat-cap": () => { tone(300, 1200, 0.45, 0, "triangle"); meow(1.2); },
  "cat-coffee": () => { noise(0.7, 0, 5000, 2500, 0.25, "highpass"); meow(0.9); },
  "cat-melon": () => [0, 1, 2, 3, 4, 5].forEach((i) => tone(700 - i * 60, 300, 0.09, i * 0.11)),
  fish: () => [0, 1, 2, 3, 4].forEach((i) => tone(300 + i * 90, 900 + i * 90, 0.08, i * 0.12)),
  "star-collage": () => notes([1568, 1760, 2093, 2349, 2637], 0.07, 0.3, "sine"),
  "cat-cry": () => { tone(700, 500, 0.35, 0, "triangle"); tone(650, 350, 0.6, 0.35, "triangle"); },
  "cat-camera": () => { shutter(); meow(1.1); },
  camera: shutter,
  "camera-blue": () => { shutter(); window.setTimeout(shutter, 500); },
  "lily-ink": () => { noise(0.25, 0, 900, 150, 0.9, "lowpass"); tone(240, 70, 0.2); },
  lotus: () => notes([392, 494, 587], 0.22, 0.9, "sine"),
  clover: () => { tone(988, 988, 0.08, 0, "square", 0.25); tone(1319, 1319, 0.35, 0.08, "square", 0.25); },
  "lily-panel": () => notes([880, 784, 659, 587, 523, 440], 0.12, 0.4, "sine"),
  "cat-grad": () => notes([523, 523, 523, 784], 0.13, 0.3, "square"),
  bang: () => { tone(150, 45, 0.3, 0, "square", 0.7); noise(0.15, 0, 500, 100, 1, "lowpass"); },
  "cat-bleh": () => { tone(220, 120, 0.12, 0, "sawtooth"); tone(130, 330, 0.3, 0.12, "sawtooth"); },
  blossom: () => notes([659, 831, 988, 1319], 0.08, 0.35, "sine"),
  "cat-fan": () => { noise(2.2, 0, 300, 1400, 0.8); meow(1.4); },
  cat: () => meow(1 + Math.random() * 0.3),
  pop: () => tone(420, 880, 0.09),
  click: () => tone(1200, 800, 0.04, 0, "square", 0.15),
  paper,
  rattle: () => [0, 1, 2, 3, 4, 5].forEach((i) => noise(0.03, i * 0.06, 2200 + (i % 2) * 900)),
  eat: () => tone(600, 1200, 0.08, 0, "square", 0.25),
  crash: () => tone(300, 60, 0.5, 0, "sawtooth", 0.4),
  win: () => notes([523, 659, 784, 1047, 784, 1047], 0.11, 0.3),
  lantern: () => notes([523, 784, 1047], 0.3, 1.2, "sine"),
  scratch: () => noise(0.06, 0, 3000, 2000, 0.25),
  fireworks: () => { [0, 0.55, 1.2, 1.7, 2.5].forEach(boom); notes([523, 659, 784, 1047, 1319, 1568], 0.14, 0.5); }
};

export function play(name) {
  // Stay quiet while her voice clip is playing.
  if (!enabled || document.hidden || document.querySelector("#voice-disc")?.getAttribute("aria-pressed") === "true") return false;
  if (!sounds[name] || !audio()) return false;
  sounds[name]();
  return true;
}

const $ = (s) => document.querySelector(s);
const on = (selector, name, type = "click") => document.addEventListener(type, (event) => { if (event.target.closest?.(selector)) play(name); }, true);
document.addEventListener("sticker-trick", (event) => { if (!play(event.detail)) return; });
on("#enter-experience", "win");
on("#fan", "cat-fan");
on("#us-slurp, #nap-cat", "cat");
on("#fortune-draw", "rattle");
on("#calendar-tear", "paper");
on("#months button, #open-letter", "paper");
on("#jigsaw button, [data-way], [data-ink], [data-sticker], .booth button, #quick-open, .quick__sheet a", "click");
on("#snake-start, #hands, #jigsaw-shuffle, .wish-card, .mission-card button", "pop");
on("#paint-save, #booth-save, #goals-form button", "camera");
on("#midnight-again", "fireworks");
document.addEventListener("submit", (event) => { if (event.target.id === "lantern-form" && $("#lantern-wish").value.trim()) play("lantern"); }, true);
document.addEventListener("after-midnight", () => play("fireworks"));

let lastScratch = 0;
$("#scratch-canvas")?.addEventListener("pointermove", (event) => {
  if (!event.buttons || Date.now() - lastScratch < 70) return;
  lastScratch = Date.now();
  play("scratch");
});

const watch = (selector, options, run) => { const node = $(selector); if (node) new MutationObserver(() => run(node)).observe(node, options); };
let solved = false;
watch("#jigsaw", { attributes: true, attributeFilter: ["class"] }, (node) => {
  const now = node.classList.contains("is-solved");
  if (now && !solved) { play("win"); document.dispatchEvent(new CustomEvent("celebrate", { detail: node })); }
  solved = now;
});
watch("#snake-score", { childList: true }, (node) => { if (!node.textContent.includes("คะแนน 0 ")) play("eat"); });
watch("#snake-start", { childList: true }, (node) => { if (node.textContent.startsWith("ชนแล้ว")) play("crash"); });

/* Effects switch, kept in the shortcut menu. */
const toggle = $("#sfx-toggle");
const label = () => {
  toggle.textContent = `เสียงเอฟเฟกต์: ${enabled ? "เปิด" : "ปิด"}`;
  toggle.setAttribute("aria-pressed", String(enabled));
};
label();
toggle.addEventListener("click", () => {
  enabled = !enabled;
  try { localStorage.setItem("sfx", enabled ? "1" : "0"); } catch { /* storage blocked */ }
  label();
  play("pop");
});
