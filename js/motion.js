const $ = (s) => document.querySelector(s);
const calm = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
const visible = new Set();

/* Reveal once, and remember what is on screen so hidden effects can rest. */
const watch = new IntersectionObserver((entries) => entries.forEach((entry) => {
  if (entry.isIntersecting) {
    entry.target.classList.add("is-seen");
    visible.add(entry.target.id);
  } else visible.delete(entry.target.id);
}), { threshold: 0.15 });
["clouds", "geo", "dove", "crowd"].forEach((id) => watch.observe($(`#${id}`)));

/* Mouse parallax. Touch screens keep the pictures still. */
window.addEventListener("pointermove", (event) => {
  if (calm || event.pointerType !== "mouse") return;
  document.documentElement.style.setProperty("--mx", ((event.clientX / window.innerWidth) * 2 - 1).toFixed(2));
}, { passive: true });

/* Ink boil: change the noise seed a few times a second. */
const noise = $("#ink-noise");
let seed = 0;

/* Live ASCII dove: brightness of the picture chooses the character. */
const canvas = $("#dove-canvas");
const g = canvas.getContext("2d");
const COLS = 60;
const RAMP = ".:=+*%#@";
let cells = [];
const picture = new Image();
picture.onload = () => {
  const probe = document.createElement("canvas");
  probe.width = probe.height = COLS;
  const p = probe.getContext("2d");
  p.drawImage(picture, 0, 0, COLS, COLS);
  const data = p.getImageData(0, 0, COLS, COLS).data;
  cells = [];
  for (let i = 0; i < COLS * COLS; i += 1) {
    const light = data[i * 4] / 255;
    if (light > 0.14) cells.push([i % COLS, Math.floor(i / COLS), light]);
  }
  drawDove();
};
picture.src = "./assets/stickers/dove.webp";
function drawDove() {
  const size = canvas.width / COLS;
  g.fillStyle = "#000";
  g.fillRect(0, 0, canvas.width, canvas.height);
  g.font = `bold ${Math.round(size * 1.2)}px monospace`;
  g.textBaseline = "top";
  cells.forEach(([x, y, light]) => {
    const flicker = !calm && Math.random() < 0.08;
    const step = Math.min(RAMP.length - 1, Math.floor(light * RAMP.length));
    g.fillStyle = `rgba(230,238,255,${flicker ? light * 0.4 : Math.min(1, light + 0.15)})`;
    g.fillText(flicker ? RAMP[Math.floor(Math.random() * RAMP.length)] : RAMP[step], x * size, y * size);
  });
}

if (!calm) window.setInterval(() => {
  if (document.hidden || document.documentElement.classList.contains("lite")) return;
  if (visible.has("dove") && cells.length) drawDove();
  if (visible.has("clouds")) noise.setAttribute("seed", String((seed = (seed + 1) % 6)));
}, 160);

/* Characters drift off the wings where you point or tap. */
const dove = $("#dove");
let lastGlyph = 0;
function glyph(event) {
  if (calm || Date.now() - lastGlyph < 60) return;
  lastGlyph = Date.now();
  const box = dove.getBoundingClientRect();
  const span = document.createElement("span");
  span.className = "glyph";
  span.setAttribute("aria-hidden", "true");
  span.textContent = RAMP[Math.floor(Math.random() * RAMP.length)];
  span.style.cssText = `left:${event.clientX - box.left}px;top:${event.clientY - box.top}px`;
  dove.append(span);
  span.animate([{ opacity: 1 }, { opacity: 0, transform: `translate(${Math.random() * 80 - 40}px, -70px)` }], { duration: 900 }).onfinish = () => span.remove();
}
dove.addEventListener("pointermove", glyph);
dove.addEventListener("pointerdown", glyph);
