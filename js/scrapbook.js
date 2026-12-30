// Playful sticker interactions: drag them around, tap them for a little surprise.
const calm = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
const colors = ["#f4eee1", "#9fc1ff", "#c8412f", "#d8bc82"];

function burst(x, y) {
  if (calm) return;
  for (let i = 0; i < 14; i += 1) {
    const bit = document.createElement("span");
    bit.className = "confetto";
    bit.setAttribute("aria-hidden", "true");
    bit.textContent = ["★", "♥", "✿", "✦"][i % 4];
    bit.style.cssText = `left:${x}px;top:${y}px;color:${colors[i % colors.length]}`;
    document.body.append(bit);
    const angle = (Math.PI * 2 * i) / 14;
    const reach = 60 + Math.random() * 70;
    bit.animate(
      [{ transform: "none", opacity: 1 },
       { transform: `translate(${Math.cos(angle) * reach}px, ${Math.sin(angle) * reach + 50}px) rotate(${i * 40}deg)`, opacity: 0 }],
      { duration: 900, easing: "cubic-bezier(.2,.7,.4,1)" }
    ).onfinish = () => bit.remove();
  }
}

function flash() {
  if (calm) return;
  const light = document.createElement("div");
  light.className = "flash";
  document.body.append(light);
  light.animate([{ opacity: 0.7 }, { opacity: 0 }], { duration: 380 }).onfinish = () => light.remove();
}

document.querySelectorAll(".sticker").forEach((sticker) => {
  let start = null;
  let offset = { x: 0, y: 0 };
  sticker.draggable = false;
  sticker.addEventListener("pointerdown", (event) => {
    start = { x: event.clientX - offset.x, y: event.clientY - offset.y, px: event.clientX, py: event.clientY };
    sticker.setPointerCapture(event.pointerId);
  });
  sticker.addEventListener("pointermove", (event) => {
    if (!start) return;
    offset = { x: event.clientX - start.x, y: event.clientY - start.y };
    sticker.style.transform = `translate(${offset.x}px, ${offset.y}px)`;
  });
  sticker.addEventListener("pointerup", (event) => {
    if (start && Math.hypot(event.clientX - start.px, event.clientY - start.py) < 6) {
      sticker.classList.remove("is-pop");
      void sticker.offsetWidth;
      sticker.classList.add("is-pop");
      if (sticker.classList.contains("sticker--camera")) flash();
      else burst(event.clientX, event.clientY);
    }
    start = null;
  });
  sticker.addEventListener("pointercancel", () => { start = null; });
});

// New Year fortune: new wishes written for this page, safe to edit.
const fortunes = [
  "ปีนี้จะมีของอร่อยที่ถูกใจโผล่มาแบบไม่ทันตั้งตัว",
  "เรื่องที่พยายามอยู่ จะค่อย ๆ เห็นผล อย่าเพิ่งรีบท้อนะ",
  "จะมีวันที่หัวเราะจนปวดแก้มอีกหลายวันเลย",
  "ได้นอนเต็มอิ่มมากขึ้น (ถ้าเลิกไถมือถือก่อนนอน)",
  "มีโอกาสใหม่เข้ามา ลองเปิดประตูดูสักครั้ง",
  "วันไหนเหนื่อย ก็พักได้ ไม่ต้องเก่งทุกวัน"
];
let last = -1;
const drawButton = document.querySelector("#fortune-draw");
drawButton?.addEventListener("click", () => {
  let next = Math.floor(Math.random() * fortunes.length);
  if (next === last) next = (next + 1) % fortunes.length;
  last = next;
  document.querySelector("#fortune-slip").textContent = fortunes[next];
  drawButton.classList.remove("is-shaking");
  void drawButton.offsetWidth;
  drawButton.classList.add("is-shaking");
  const box = drawButton.getBoundingClientRect();
  burst(box.left + box.width / 2, box.top + 30);
});

// SUCCESS stamp appears once every mission is ticked.
const missions = document.querySelector("#mission-grid");
const victory = document.querySelector("#victory");
function checkVictory() {
  const cards = missions.querySelectorAll(".mission-card");
  victory.hidden = !(cards.length && [...cards].every((card) => card.classList.contains("is-complete")));
}
if (missions && victory) {
  new MutationObserver(checkVictory).observe(missions, { subtree: true, childList: true, attributes: true, attributeFilter: ["class"] });
  checkVictory();
}

// A sleepy cat shows up after 25 idle seconds.
const nap = document.querySelector("#nap-cat");
let napTimer = 0;
function restartNapTimer() {
  window.clearTimeout(napTimer);
  napTimer = window.setTimeout(() => {
    if (nap && !document.body.classList.contains("booting")) nap.hidden = false;
  }, 25000);
}
["pointerdown", "keydown", "scroll"].forEach((type) => window.addEventListener(type, restartNapTimer, { passive: true }));
nap?.addEventListener("click", () => {
  const box = nap.getBoundingClientRect();
  burst(box.left + box.width / 2, box.top);
  nap.hidden = true;
});
restartNapTimer();

// Tap an empty spot and a flower pops up.
let flowerCount = 0;
document.querySelector("main")?.addEventListener("click", (event) => {
  if (calm || event.target.closest("a, button, input, summary, iframe, img, article, figure, canvas, p, h1, h2, h3, .calendar, .midnight-note, .countdown-card, .archive-console, .letter-module, .surprise-card, .fun-card")) return;
  const flower = document.createElement("img");
  flowerCount += 1;
  flower.src = `./assets/stickers/${flowerCount % 2 ? "blossom" : "lily-ink"}.webp`;
  flower.alt = "";
  flower.className = "sprout";
  flower.style.left = `${event.pageX}px`;
  flower.style.top = `${event.pageY}px`;
  document.body.append(flower);
  flower.animate(
    [{ scale: 0, rotate: "-90deg" }, { scale: 1.15, rotate: "10deg", offset: 0.25 }, { scale: 1, offset: 0.7 }, { scale: 1, opacity: 0 }],
    { duration: 2600, easing: "ease-out" }
  ).onfinish = () => flower.remove();
});
