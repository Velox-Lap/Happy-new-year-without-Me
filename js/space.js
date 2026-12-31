const calm = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
const NS = "http://www.w3.org/2000/svg";
const visible = new Set();
const watch = new IntersectionObserver((entries) => entries.forEach((entry) => {
  entry.target.classList.toggle("rest", !entry.isIntersecting);
  if (entry.isIntersecting) visible.add(entry.target.id);
  else visible.delete(entry.target.id);
}));
["clock", "rose", "mum", "hole"].forEach((id) => watch.observe(document.getElementById(id)));

/* Roman-numeral rings, drawn here, plus hands that show Bangkok time. */
const clock = document.getElementById("clock");
const make = (name, attributes, parent) => {
  const node = document.createElementNS(NS, name);
  Object.entries(attributes).forEach(([key, value]) => node.setAttribute(key, value));
  parent.append(node);
  return node;
};
const numerals = ["XII", "I", "II", "III", "IV", "V", "VI", "VII", "VIII", "IX", "X", "XI"];
[[176, 26, "70s", "normal"], [118, 19, "45s", "reverse"], [76, 13, "28s", "normal"], [46, 8, "16s", "reverse"]].forEach(([radius, size, time, direction]) => {
  const ring = make("g", { "data-ring": "", style: `--t:${time};--d:${direction}` }, clock);
  make("circle", { cx: 200, cy: 200, r: radius + size * 0.8, fill: "none", stroke: "#222", "stroke-width": 1 }, ring);
  numerals.forEach((numeral, i) => {
    const text = make("text", { x: 200, y: 200 - radius, "font-size": size, "font-family": "serif", "text-anchor": "middle", "dominant-baseline": "middle", fill: "#111", transform: `rotate(${i * 30} 200 200)` }, ring);
    text.textContent = numeral;
  });
});
const hands = [[120, 6], [165, 3], [172, 1]].map(([length, width], i) =>
  make("line", { x1: 200, y1: 215, x2: 200, y2: 200 - length, stroke: i === 2 ? "#c23b2e" : "#111", "stroke-width": width, "stroke-linecap": "round" }, clock));
function tick() {
  const [h, m, s] = new Date().toLocaleTimeString("en-GB", { timeZone: "Asia/Bangkok" }).split(":").map(Number);
  [(h % 12) * 30 + m / 2, m * 6 + s / 10, s * 6].forEach((angle, i) => hands[i].setAttribute("transform", `rotate(${angle} 200 200)`));
}
tick();

/* Flowers on canvas, cut into tiles that can slide. */
function flower(id, tiles, push) {
  const button = document.getElementById(id);
  const canvas = button.querySelector("canvas");
  const g = canvas.getContext("2d");
  const image = new Image();
  const size = canvas.width / tiles;
  const draw = () => {
    if (!image.naturalWidth) return;
    g.fillStyle = "#000";
    g.fillRect(0, 0, canvas.width, canvas.height);
    const part = image.naturalWidth / tiles;
    for (let x = 0; x < tiles; x += 1) {
      for (let y = 0; y < tiles; y += 1) {
        const [dx, dy] = push((x + 0.5) * size, (y + 0.5) * size);
        g.drawImage(image, x * part, y * part, part, part, x * size + dx, y * size + dy, size + 0.5, size + 0.5);
      }
    }
  };
  image.onload = draw;
  image.src = `./assets/stickers/${id}.webp`;
  return { button, canvas, draw };
}

let finger = null;
const rose = flower("rose", 20, (x, y) => {
  if (!finger) return [0, 0];
  const dx = x - finger[0];
  const dy = y - finger[1];
  const force = Math.max(0, 1 - Math.hypot(dx, dy) / 130);
  return [dx * force * 0.55, dy * force * 0.55];
});
const scatterRose = (event) => {
  if (calm) return;
  const box = rose.canvas.getBoundingClientRect();
  finger = [(event.clientX - box.left) * (rose.canvas.width / box.width), (event.clientY - box.top) * (rose.canvas.height / box.height)];
  rose.draw();
};
rose.button.addEventListener("pointerdown", scatterRose);
rose.button.addEventListener("pointermove", scatterRose);
["pointerleave", "pointerup", "pointercancel"].forEach((type) => rose.button.addEventListener(type, () => { finger = null; rose.draw(); }));

let burst = 0;
const mum = flower("mum", 14, () => (burst && Math.random() < 0.35 ? [Math.round(Math.random() * 4 - 2) * 14, 0] : [0, 0]));
function glitch(frames) {
  if (calm) return;
  burst = frames;
  mum.button.classList.add("is-split");
}
mum.button.addEventListener("click", () => glitch(9));
mum.button.addEventListener("pointerenter", () => glitch(5));

let beat = 0;
window.setInterval(() => {
  if (document.hidden) return;
  if (visible.has("clock")) tick();
  if (document.documentElement.classList.contains("lite")) return;
  beat += 1;
  if (!calm && visible.has("mum") && beat % 30 === 0) glitch(4);
  if (burst) {
    burst -= 1;
    if (!burst) mum.button.classList.remove("is-split");
    mum.draw();
  }
}, 100);

/* Sunset: rows below the waterline sway, the sun stays still. */
const sea = document.getElementById("sunset");
const water = sea.getContext("2d");
const sun = new Image();
const HORIZON = 238;
function drawSea(time) {
  water.drawImage(sun, 0, 0);
  water.fillStyle = "#000";
  water.fillRect(0, HORIZON, 480, 372 - HORIZON);
  for (let y = HORIZON; y < 372; y += 2) {
    const sway = calm ? 0 : Math.sin(y / 7 + time / 380) * (1 + (y - HORIZON) / 22);
    water.drawImage(sun, 0, y, 480, 2, sway, y, 480, 2);
  }
}
sun.onload = () => drawSea(0);
sun.src = "./assets/stickers/sunset.webp";
watch.observe(sea);
if (!calm) window.setInterval(() => {
  if (!document.hidden && !document.documentElement.classList.contains("lite") && visible.has("sunset") && sun.naturalWidth) drawSea(Date.now());
}, 80);
