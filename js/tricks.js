// Every tappable sticker has its own trick. Keyed by picture file name.
const calm = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
const ART = "./assets/stickers/";
let live = 0;

function put(content, x, y, size) {
  const node = document.createElement(content.endsWith(".webp") ? "img" : "span");
  if (node.tagName === "IMG") {
    node.src = content.includes("/") ? content : ART + content;
    node.alt = "";
    node.style.width = `${size}px`;
  } else {
    node.textContent = content;
    node.style.fontSize = `${size}px`;
  }
  node.className = "trick";
  node.setAttribute("aria-hidden", "true");
  node.style.left = `${x}px`;
  node.style.top = `${y}px`;
  document.body.append(node);
  return node;
}

/* One particle: starts at x,y and follows the keyframes. translate is relative to that point. */
function fly(content, x, y, size, frames, duration = 1100, delay = 0) {
  if (live > 90) return;
  live += 1;
  const node = put(content, x, y, size);
  node.animate(frames, { duration, delay, easing: "ease-out", fill: "both" }).onfinish = () => { node.remove(); live -= 1; };
}
const move = (x, y, turn = 0, scale = 1) => `translate(calc(-50% + ${x}px), calc(-50% + ${y}px)) rotate(${turn}deg) scale(${scale})`;
const rnd = (spread) => (Math.random() - 0.5) * spread;
const many = (n, make) => { for (let i = 0; i < n; i += 1) make(i); };

const ring = (x, y, items, reach, size) => items.forEach((item, i) => {
  const a = (Math.PI * 2 * i) / items.length;
  fly(item, x, y, size, [
    { transform: move(0, 0, 0, 0.3), opacity: 1 },
    { transform: move(Math.cos(a) * reach, Math.sin(a) * reach, 200), opacity: 0 }
  ]);
});
const fall = (item, n, size) => many(n, (i) => {
  const x = Math.random() * window.innerWidth;
  fly(item, x, -40, size, [
    { transform: move(0, 0), opacity: 1 },
    { transform: move(rnd(160), window.innerHeight + 80, rnd(720)), opacity: 1 }
  ], 1800 + Math.random() * 1400, i * 70);
});
const rise = (item, x, y, n, size) => many(n, (i) => fly(item, x + rnd(70), y, size, [
  { transform: move(0, 0, 0, 0.5), opacity: 0 },
  { transform: move(rnd(30), -50), opacity: 1, offset: 0.3 },
  { transform: move(rnd(80), -170, rnd(60), 1.3), opacity: 0 }
], 1500, i * 130));
const across = (item, y, size, delay = 0, spin = 0) => fly(item, -size, y, size, [
  { transform: move(0, 0) },
  { transform: move(window.innerWidth * 0.3, -50, spin), offset: 0.3 },
  { transform: move(window.innerWidth * 0.65, 40, spin * 2), offset: 0.65 },
  { transform: move(window.innerWidth + size * 2, -20, spin * 3) }
], 3200, delay);
const say = (text, x, y) => fly(text, x, y, 30, [
  { transform: move(0, 0, -6, 0.4), opacity: 0 },
  { transform: move(0, -50, 6, 1.2), opacity: 1, offset: 0.25 },
  { transform: move(0, -70, -3, 1), opacity: 1, offset: 0.8 },
  { transform: move(0, -90), opacity: 0 }
], 1500);

export function flash() {
  if (calm) return;
  const light = document.createElement("div");
  light.className = "flash";
  document.body.append(light);
  light.animate([{ opacity: 0.85 }, { opacity: 0 }], { duration: 420 }).onfinish = () => light.remove();
}

let luck = 0;
const tricks = {
  "year-2027": (s, x, y) => { ring(x, y, ["2", "0", "2", "7", "✦", "2", "0", "2", "7", "✦"], 150, 38); say("ใกล้แล้ว!", x, y); },
  burst: (s, x, y) => many(3, (i) => fly("◯", x, y, 60, [{ transform: move(0, 0, 0, 0.2), opacity: 1 }, { transform: move(0, 0, 0, 5), opacity: 0 }], 900, i * 180)),
  "cat-cap": (s, x, y) => { s.animate([{ rotate: "0deg" }, { rotate: "360deg" }], { duration: 700 }); ring(x, y, ["★", "★", "★", "★", "★", "★"], 90, 28); },
  "cat-coffee": (s, x, y) => { rise("♨", x, y - 30, 5, 34); say("อุ่น ๆ", x, y); },
  "cat-melon": () => fall("🍉", 14, 34),
  fish: (s, x, y) => { across("fish.webp", y, 110); rise("○", x, y, 6, 20); },
  "star-collage": () => many(6, (i) => fly("★", Math.random() * window.innerWidth, -20, 30, [
    { transform: move(0, 0), opacity: 1 }, { transform: move(-240, 420, -200), opacity: 0 }
  ], 1100, i * 160)),
  "cat-cry": (s, x, y) => { many(10, (i) => fly("💧", x + rnd(70), y, 22, [{ transform: move(0, 0), opacity: 1 }, { transform: move(rnd(40), 180), opacity: 0 }], 900, i * 80)); say("ฮือ คิดถึง", x, y); },
  "cat-camera": (s, x, y) => {
    flash();
    fly("./assets/us/cover.webp", x, y, 170, [
      { transform: move(0, 0, 0, 0.1), opacity: 0 },
      { transform: move(0, -130, -7), opacity: 1, offset: 0.2 },
      { transform: move(0, -140, 5), opacity: 1, offset: 0.85 },
      { transform: move(0, 40, 14), opacity: 0 }
    ], 2600);
  },
  camera: (s, x, y) => { flash(); say("แชะ!", x, y); },
  "camera-blue": (s, x, y) => { flash(); window.setTimeout(flash, 500); say("แชะ แชะ!", x, y); },
  "lily-ink": (s, x, y) => many(16, () => fly("●", x, y, 8 + Math.random() * 30, [
    { transform: move(0, 0, 0, 0.2), opacity: 0.9 }, { transform: move(rnd(260), rnd(220)), opacity: 0.8, offset: 0.4 }, { transform: move(rnd(280), rnd(240) + 40), opacity: 0 }
  ], 1400)),
  lotus: (s, x, y) => { rise("🪷", x, y, 6, 30); say("ใจเย็น ๆ นะ", x, y); },
  clover: (s, x, y) => { luck += 1; say(`โชคดี +${luck}`, x, y); ring(x, y, ["🍀", "🍀", "🍀", "🍀"], 80, 24); },
  "lily-panel": () => fall("❀", 26, 24),
  "cat-grad": (s, x, y) => { many(8, (i) => fly("🎓", x, y, 34, [
    { transform: move(0, 0), opacity: 1 }, { transform: move(rnd(220), -200 - Math.random() * 90, rnd(400)), opacity: 1, offset: 0.55 }, { transform: move(rnd(300), 60, rnd(700)), opacity: 0 }
  ], 1600, i * 50)); say("เก่งมาก!", x, y); },
  bang: (s, x, y) => { document.querySelector("main").animate([{ translate: "0" }, { translate: "-10px 3px" }, { translate: "9px -3px" }, { translate: "-6px" }, { translate: "0" }], { duration: 420 }); say("!!!", x, y); },
  "cat-bleh": (s, x, y) => { s.animate([{ scale: "1" }, { scale: "1.35 .7" }, { scale: ".85 1.2" }, { scale: "1" }], { duration: 600 }); say("แบร่~ 😜", x, y); },
  blossom: (s, x, y) => ring(x, y, ["🌸", "✿", "🌸", "✿", "🌸", "✿", "🌸", "✿"], 110, 30),
  /* Fan: the toys get blown across the screen. */
  "cat-fan": () => ["cat-cry.webp", "cat-pixel.webp", "cat-yay.webp", "fish.webp", "cat-bleh.webp", "cat-coffee.webp", "clover.webp"].forEach((toy, i) =>
    across(toy, window.innerHeight * (0.12 + Math.random() * 0.7), 70 + Math.random() * 40, i * 260, rnd(200)))
};

export function trick(sticker, x, y) {
  const name = (sticker.getAttribute("src") || "").split("/").pop().replace(".webp", "");
  // The fan button has its own sound, so only stickers announce themselves here.
  if (name !== "cat-fan") document.dispatchEvent(new CustomEvent("sticker-trick", { detail: name }));
  if (calm) return true;
  if (!tricks[name]) return false;
  tricks[name](sticker, x, y);
  return true;
}

document.querySelector("#fan")?.addEventListener("click", () => trick(document.querySelector("#fan img"), 0, 0));
