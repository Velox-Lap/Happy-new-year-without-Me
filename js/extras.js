import { SITE_CONFIG } from "./config.js";

const $ = (selector) => document.querySelector(selector);
const calm = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

/* 1. Midnight party. Add ?preview=midnight to the address to try it early. */
const target = Date.parse(SITE_CONFIG.targetISO);
const preview = new URLSearchParams(window.location.search).get("preview") === "midnight";
let partying = false;

function fireworks(rounds = 14) {
  if (calm) return;
  const colors = ["#f4eee1", "#9fc1ff", "#e8604c", "#ffd76a"];
  for (let round = 0; round < rounds; round += 1) {
    window.setTimeout(() => {
      const x = window.innerWidth * (0.12 + Math.random() * 0.76);
      const y = window.innerHeight * (0.12 + Math.random() * 0.5);
      for (let i = 0; i < 18; i += 1) {
        const spark = document.createElement("span");
        spark.className = "confetto";
        spark.setAttribute("aria-hidden", "true");
        spark.textContent = i % 2 ? "★" : "●";
        spark.style.cssText = `left:${x}px;top:${y}px;color:${colors[(round + i) % colors.length]}`;
        document.body.append(spark);
        const angle = (Math.PI * 2 * i) / 18;
        spark.animate(
          [{ transform: "scale(.4)", opacity: 1 },
           { transform: `translate(${Math.cos(angle) * 130}px, ${Math.sin(angle) * 130 + 40}px)`, opacity: 0 }],
          { duration: 1200, easing: "cubic-bezier(.1,.8,.3,1)" }
        ).onfinish = () => spark.remove();
      }
    }, round * 450);
  }
}

function startParty() {
  if (partying || document.body.classList.contains("booting")) return;
  partying = true;
  document.body.classList.add("party");
  $("#midnight").hidden = false;
  $("#midnight").scrollIntoView({ behavior: calm ? "auto" : "smooth", block: "center" });
  fireworks();
  window.setTimeout(() => document.body.classList.remove("party"), 20000);
}

window.setInterval(() => {
  if (preview || Date.now() >= target) startParty();
}, 1000);
$("#midnight-again")?.addEventListener("click", () => fireworks(8));

/* 2. Tear-off calendar. */
const page = $("#calendar-tear");
const resetPage = $("#calendar-reset");
let pull = null;
function tear() {
  page.style.transform = "";
  page.classList.add("is-torn");
  resetPage.hidden = false;
}
page.addEventListener("pointerdown", (event) => {
  pull = event.clientY;
  page.setPointerCapture(event.pointerId);
});
page.addEventListener("pointermove", (event) => {
  if (pull === null) return;
  const distance = Math.max(0, event.clientY - pull);
  page.style.transform = `translateY(${distance / 2}px) rotate(${distance / 12}deg)`;
  if (distance > 90) { pull = null; tear(); }
});
page.addEventListener("pointerup", () => { if (pull !== null) { pull = null; tear(); } });
page.addEventListener("pointercancel", () => { pull = null; page.style.transform = ""; });
page.addEventListener("click", (event) => { if (event.detail === 0) tear(); }); // keyboard
resetPage.addEventListener("click", () => {
  page.classList.remove("is-torn");
  resetPage.hidden = true;
});

/* 3. Scratch card. */
const foil = $("#scratch-canvas");
const foilContext = foil.getContext("2d");
let scratching = false;
let scratched = false;

function paintFoil() {
  const width = foil.clientWidth;
  if (scratched || !width || foil.width === width) return;
  foil.width = width;
  foil.height = foil.clientHeight;
  const shine = foilContext.createLinearGradient(0, 0, foil.width, foil.height);
  shine.addColorStop(0, "#8d96a8");
  shine.addColorStop(0.5, "#e3e7ee");
  shine.addColorStop(1, "#8d96a8");
  foilContext.fillStyle = shine;
  foilContext.fillRect(0, 0, foil.width, foil.height);
  foilContext.fillStyle = "#17274a";
  foilContext.font = "20px Mali, sans-serif";
  foilContext.textAlign = "center";
  foilContext.fillText("✦ ขูดตรงนี้ ✦", foil.width / 2, foil.height / 2);
}
new ResizeObserver(paintFoil).observe(foil);
document.fonts?.ready.then(paintFoil);

function revealPrize() {
  scratched = true;
  foil.classList.add("is-done");
  $("#scratch-yay").hidden = false;
}
function scratchAt(event) {
  const box = foil.getBoundingClientRect();
  foilContext.globalCompositeOperation = "destination-out";
  foilContext.beginPath();
  foilContext.arc((event.clientX - box.left) * (foil.width / box.width), (event.clientY - box.top) * (foil.height / box.height), 24, 0, Math.PI * 2);
  foilContext.fill();
}
foil.addEventListener("pointerdown", (event) => { scratching = true; foil.setPointerCapture(event.pointerId); scratchAt(event); });
foil.addEventListener("pointermove", (event) => { if (scratching) scratchAt(event); });
["pointerup", "pointercancel"].forEach((type) => foil.addEventListener(type, () => {
  scratching = false;
  const pixels = foilContext.getImageData(0, 0, foil.width, foil.height).data;
  let clear = 0;
  for (let i = 3; i < pixels.length; i += 4) if (pixels[i] === 0) clear += 1;
  if (clear / (pixels.length / 4) > 0.4) revealPrize();
}));
$("#scratch-reveal").addEventListener("click", revealPrize);

/* 4. Polaroid booth. Everything stays on this device. */
const booth = $("#booth-canvas");
const ink = booth.getContext("2d");
const placed = [];
let selected = null;
let grab = null;

function draw(showSelection = true) {
  ink.fillStyle = "#fff";
  ink.fillRect(0, 0, 600, 720);
  ink.fillStyle = "#1c3566";
  ink.fillRect(30, 30, 540, 570);
  ink.save();
  ink.beginPath();
  ink.rect(30, 30, 540, 570);
  ink.clip();
  placed.forEach((item) => {
    ink.save();
    ink.translate(item.x, item.y);
    ink.rotate(item.angle);
    ink.drawImage(item.image, -item.w / 2, -item.h / 2, item.w, item.h);
    if (showSelection && item === selected) {
      ink.strokeStyle = "#ffd76a";
      ink.lineWidth = 3;
      ink.setLineDash([10, 8]);
      ink.strokeRect(-item.w / 2, -item.h / 2, item.w, item.h);
    }
    ink.restore();
  });
  ink.restore();
  ink.fillStyle = "#17274a";
  ink.textAlign = "center";
  ink.font = "34px Mali, cursive";
  ink.fillText("Happy New Year 2027 ♡", 300, 672);
}

document.querySelectorAll("[data-sticker]").forEach((button) => {
  button.addEventListener("click", () => {
    const image = new Image();
    image.onload = () => {
      const scale = 230 / Math.max(image.naturalWidth, image.naturalHeight);
      const step = (placed.length % 5) * 28;
      selected = { image, x: 240 + step, y: 260 + step, w: image.naturalWidth * scale, h: image.naturalHeight * scale, angle: 0 };
      placed.push(selected);
      draw();
    };
    image.src = `./assets/stickers/${button.dataset.sticker}.webp`;
  });
});

const point = (event) => {
  const box = booth.getBoundingClientRect();
  return { x: (event.clientX - box.left) * (600 / box.width), y: (event.clientY - box.top) * (720 / box.height) };
};
booth.addEventListener("pointerdown", (event) => {
  const { x, y } = point(event);
  selected = [...placed].reverse().find((item) => Math.abs(x - item.x) < item.w / 2 && Math.abs(y - item.y) < item.h / 2) || null;
  if (selected) {
    grab = { dx: x - selected.x, dy: y - selected.y };
    booth.setPointerCapture(event.pointerId);
  }
  draw();
});
booth.addEventListener("pointermove", (event) => {
  if (!grab) return;
  const { x, y } = point(event);
  selected.x = Math.min(570, Math.max(30, x - grab.dx));
  selected.y = Math.min(600, Math.max(30, y - grab.dy));
  draw();
});
["pointerup", "pointercancel"].forEach((type) => booth.addEventListener(type, () => { grab = null; }));

function change(edit) {
  if (!selected) return;
  edit(selected);
  draw();
}
const resize = (factor) => change((item) => {
  if (item.w * factor > 620 || item.w * factor < 50) return;
  item.w *= factor;
  item.h *= factor;
});
$("#booth-bigger").addEventListener("click", () => resize(1.15));
$("#booth-smaller").addEventListener("click", () => resize(0.87));
$("#booth-turn").addEventListener("click", () => change((item) => { item.angle += Math.PI / 12; }));
$("#booth-undo").addEventListener("click", () => {
  if (!selected) return;
  placed.splice(placed.indexOf(selected), 1);
  selected = placed.at(-1) || null;
  draw();
});

$("#booth-save").addEventListener("click", () => {
  draw(false);
  booth.toBlob(async (blob) => {
    draw();
    if (!blob) return;
    const file = new File([blob], "new-year-2027.png", { type: "image/png" });
    if (window.matchMedia("(pointer: coarse)").matches && navigator.canShare?.({ files: [file] })) {
      try {
        await navigator.share({ files: [file] });
        return;
      } catch (error) {
        if (error.name === "AbortError") return;
      }
    }
    const link = document.createElement("a");
    link.href = URL.createObjectURL(blob);
    link.download = file.name;
    link.click();
    window.setTimeout(() => URL.revokeObjectURL(link.href), 1000);
  }, "image/png");
});
draw();
document.fonts?.ready.then(() => draw());

/* Mixtape: "The Language of Love" by Elen Lackner, loaded only after a tap. */
const tape = $("#mixtape");
const player = $("#us-player");
const song = new Audio();
song.preload = "none";
song.src = "./assets/audio/language-of-love.mp3";
song.volume = 0.6;
function showPlaying(playing) {
  tape.setAttribute("aria-pressed", String(playing));
  player.setAttribute("aria-pressed", String(playing));
  tape.querySelector("span").textContent = playing ? "กำลังเล่น… กดเพื่อหยุด" : "กดฟังเทปปีใหม่";
}
function toggleSong() {
  if (!song.paused) return song.pause();
  song.play().catch(() => showPlaying(false));
}
song.addEventListener("play", () => { showPlaying(true); document.dispatchEvent(new Event("song-play")); });
document.addEventListener("voice-play", () => song.pause());
song.addEventListener("pause", () => showPlaying(false));
tape.addEventListener("click", toggleSong);
player.addEventListener("click", toggleSong);
document.addEventListener("visibilitychange", () => { if (document.hidden) song.pause(); });

/* Fan cat: petals blow across the screen. */
$("#fan").addEventListener("click", () => {
  if (calm) return;
  for (let i = 0; i < 26; i += 1) {
    const petal = document.createElement("span");
    petal.className = "confetto";
    petal.setAttribute("aria-hidden", "true");
    petal.textContent = i % 3 ? "✿" : "❀";
    petal.style.cssText = `left:-30px;top:${Math.random() * window.innerHeight}px;color:${i % 2 ? "#f4eee1" : "#9fc1ff"}`;
    document.body.append(petal);
    petal.animate(
      [{ transform: "none" }, { transform: `translate(${window.innerWidth + 60}px, ${Math.random() * 160 - 80}px) rotate(540deg)` }],
      { duration: 1400 + Math.random() * 1400, delay: Math.random() * 500, fill: "both" }
    ).onfinish = () => petal.remove();
  }
});

/* Noodle cat: tap to slurp, a heart floats up. */
const slurp = $("#us-slurp");
slurp.addEventListener("click", () => {
  slurp.classList.remove("is-slurping");
  void slurp.offsetWidth;
  slurp.classList.add("is-slurping");
  if (calm) return;
  const box = slurp.getBoundingClientRect();
  const heart = document.createElement("span");
  heart.className = "confetto";
  heart.setAttribute("aria-hidden", "true");
  heart.textContent = "♥";
  heart.style.cssText = `left:${box.left + box.width * (0.3 + Math.random() * 0.4)}px;top:${box.top}px;color:#e8604c;font-size:26px`;
  document.body.append(heart);
  heart.animate([{ opacity: 1 }, { transform: "translateY(-90px)", opacity: 0 }], { duration: 1100 }).onfinish = () => heart.remove();
});
