const $ = (s) => document.querySelector(s);
const calm = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

/* Voice tape: the record turns only while the clip is playing. */
const voice = new Audio();
voice.preload = "none";
voice.src = "./assets/audio/voice.m4a";
const disc = $("#voice-disc");
const showVoice = (on) => {
  disc.setAttribute("aria-pressed", String(on));
  $("#voice-label").textContent = on ? "กำลังเล่น… แตะแผ่นเพื่อหยุด" : "แตะแผ่นเสียงเพื่อฟัง";
};
disc.addEventListener("click", () => {
  if (!voice.paused) return voice.pause();
  document.dispatchEvent(new Event("voice-play"));
  voice.play().catch(() => showVoice(false));
});
voice.addEventListener("play", () => showVoice(true));
voice.addEventListener("pause", () => showVoice(false));
document.addEventListener("song-play", () => voice.pause());
document.addEventListener("visibilitychange", () => { if (document.hidden) voice.pause(); });

/* Jigsaw: tap two pieces to swap them. */
const board = $("#jigsaw");
let order = [];
let first = null;
function paintBoard() {
  const solved = order.every((piece, i) => piece === i);
  board.classList.toggle("is-solved", solved);
  [...board.children].forEach((tile, i) => {
    const piece = order[i];
    tile.style.backgroundPosition = `${(piece % 3) * 50}% ${Math.floor(piece / 3) * 50}%`;
    tile.setAttribute("aria-label", `ช่องที่ ${i + 1} มีชิ้นที่ ${piece + 1}`);
    tile.classList.toggle("is-picked", i === first);
    tile.disabled = solved;
  });
  $("#jigsaw-message").hidden = !solved;
}
function shuffle() {
  order = [...Array(9).keys()];
  do {
    for (let i = 8; i > 0; i -= 1) {
      const j = Math.floor(Math.random() * (i + 1));
      [order[i], order[j]] = [order[j], order[i]];
    }
  } while (order.filter((piece, i) => piece === i).length > 2);
  first = null;
  paintBoard();
}
for (let i = 0; i < 9; i += 1) {
  const tile = document.createElement("button");
  tile.type = "button";
  tile.addEventListener("click", () => {
    if (first === null) first = i;
    else {
      [order[first], order[i]] = [order[i], order[first]];
      first = null;
    }
    paintBoard();
  });
  board.append(tile);
}
$("#jigsaw-shuffle").addEventListener("click", shuffle);
shuffle();

/* Lantern: the wish stays on this device and is not saved. */
$("#lantern-form").addEventListener("submit", (event) => {
  event.preventDefault();
  const input = $("#lantern-wish");
  const wish = input.value.trim();
  if (!wish) return input.focus();
  const lantern = document.createElement("span");
  lantern.className = "lantern";
  lantern.textContent = wish;
  lantern.style.left = `${15 + Math.random() * 55}%`;
  $("#lantern-sky").append(lantern);
  input.value = "";
  $("#lantern-status").textContent = "โคมลอยขึ้นไปแล้ว ✨";
  if (calm) lantern.style.bottom = "55%";
  else lantern.addEventListener("animationend", () => lantern.remove());
});

/* Paint: draw over a photo, then save. */
const canvas = $("#paint-canvas");
const ink = canvas.getContext("2d");
const layer = document.createElement("canvas");
layer.width = canvas.width;
layer.height = canvas.height;
const pen = layer.getContext("2d");
const photos = ["./assets/us/selfie.webp", "./assets/us/cover.webp"];
let photoIndex = 0;
let photo = null;
let color = "#e8604c";
let last = null;
function render() {
  ink.fillStyle = "#fff";
  ink.fillRect(0, 0, canvas.width, canvas.height);
  if (photo) {
    const scale = Math.min(canvas.width / photo.naturalWidth, canvas.height / photo.naturalHeight);
    const w = photo.naturalWidth * scale;
    const h = photo.naturalHeight * scale;
    ink.drawImage(photo, (canvas.width - w) / 2, (canvas.height - h) / 2, w, h);
  }
  ink.drawImage(layer, 0, 0);
}
function loadPhoto() {
  const image = new Image();
  image.onload = () => { photo = image; render(); };
  image.src = photos[photoIndex];
}
const at = (event) => {
  const box = canvas.getBoundingClientRect();
  return [(event.clientX - box.left) * (canvas.width / box.width), (event.clientY - box.top) * (canvas.height / box.height)];
};
function stroke(to) {
  pen.strokeStyle = color;
  pen.lineWidth = 9;
  pen.lineCap = "round";
  pen.beginPath();
  pen.moveTo(...last);
  pen.lineTo(to[0] + 0.1, to[1]);
  pen.stroke();
  last = to;
  render();
}
canvas.addEventListener("pointerdown", (event) => { canvas.setPointerCapture(event.pointerId); last = at(event); stroke(last); });
canvas.addEventListener("pointermove", (event) => { if (last) stroke(at(event)); });
["pointerup", "pointercancel"].forEach((type) => canvas.addEventListener(type, () => { last = null; }));
document.querySelectorAll("[data-ink]").forEach((button) => button.addEventListener("click", () => {
  color = button.dataset.ink;
  document.querySelectorAll("[data-ink]").forEach((other) => other.setAttribute("aria-pressed", String(other === button)));
}));
const wipe = () => { pen.clearRect(0, 0, layer.width, layer.height); render(); };
$("#paint-clear").addEventListener("click", wipe);
$("#paint-switch").addEventListener("click", () => { photoIndex = (photoIndex + 1) % photos.length; wipe(); loadPhoto(); });
$("#paint-save").addEventListener("click", () => canvas.toBlob((blob) => {
  if (!blob) return;
  const link = document.createElement("a");
  link.href = URL.createObjectURL(blob);
  link.download = "our-drawing.png";
  link.click();
  window.setTimeout(() => URL.revokeObjectURL(link.href), 1000);
}, "image/png"));
loadPhoto();

/* Snake. */
const field = $("#snake-canvas");
const g = field.getContext("2d");
const CELLS = 16;
const SIZE = field.width / CELLS;
let snake = [];
let heading = [1, 0];
let queued = heading;
let food = [11, 8];
let timer = 0;
let score = 0;
let best = 0;
try { best = Number(localStorage.getItem("snake-best")) || 0; } catch { /* storage blocked */ }
function showScore() { $("#snake-score").textContent = `คะแนน ${score} · สูงสุด ${best}`; }
function drawSnake() {
  g.fillStyle = "#10213f";
  g.fillRect(0, 0, field.width, field.height);
  snake.forEach(([x, y], i) => {
    g.fillStyle = i ? "#9fc1ff" : "#f4eee1";
    g.fillRect(x * SIZE + 1, y * SIZE + 1, SIZE - 2, SIZE - 2);
  });
  g.fillStyle = "#e8604c";
  g.font = `${SIZE}px serif`;
  g.textAlign = "center";
  g.textBaseline = "middle";
  g.fillText("♥", food[0] * SIZE + SIZE / 2, food[1] * SIZE + SIZE / 2 + 1);
}
function resetSnake() {
  snake = [[5, 8], [4, 8], [3, 8]];
  heading = queued = [1, 0];
  food = [11, 8];
  score = 0;
  showScore();
  drawSnake();
}
function stopSnake(label = "เล่นอีกรอบ") {
  window.clearInterval(timer);
  timer = 0;
  $("#snake-start").textContent = label;
}
function step() {
  heading = queued;
  const head = [snake[0][0] + heading[0], snake[0][1] + heading[1]];
  const eating = head[0] === food[0] && head[1] === food[1];
  const body = eating ? snake : snake.slice(0, -1);
  const crashed = head.some((v) => v < 0 || v >= CELLS) || body.some(([x, y]) => x === head[0] && y === head[1]);
  if (crashed) return stopSnake(`ชนแล้ว! ได้ ${score} · เล่นอีก`);
  snake = [head, ...body];
  if (eating) {
    score += 1;
    if (score > best) {
      best = score;
      try { localStorage.setItem("snake-best", String(best)); } catch { /* storage blocked */ }
    }
    const free = [];
    for (let x = 0; x < CELLS; x += 1) for (let y = 0; y < CELLS; y += 1) if (!snake.some(([sx, sy]) => sx === x && sy === y)) free.push([x, y]);
    food = free[Math.floor(Math.random() * free.length)];
    showScore();
    if (!food) return stopSnake("ชนะแล้ว! เล่นอีก");
  }
  drawSnake();
}
function startSnake() {
  if (timer) return;
  resetSnake();
  timer = window.setInterval(step, 160);
  $("#snake-start").textContent = "กำลังเล่น…";
}
function turn([x, y]) {
  if (x === -heading[0] && y === -heading[1]) return;
  queued = [x, y];
}
const ways = { up: [0, -1], down: [0, 1], left: [-1, 0], right: [1, 0] };
$("#snake-start").addEventListener("click", startSnake);
document.querySelectorAll("[data-way]").forEach((button) => button.addEventListener("click", () => turn(ways[button.dataset.way])));
document.addEventListener("keydown", (event) => {
  const way = ways[event.key.replace("Arrow", "").toLowerCase()];
  if (!timer || !event.key.startsWith("Arrow") || !way) return;
  event.preventDefault();
  turn(way);
});
let touch = null;
field.addEventListener("pointerdown", (event) => { touch = [event.clientX, event.clientY]; });
field.addEventListener("pointerup", (event) => {
  if (!touch) return;
  const dx = event.clientX - touch[0];
  const dy = event.clientY - touch[1];
  if (Math.max(Math.abs(dx), Math.abs(dy)) > 20) turn(Math.abs(dx) > Math.abs(dy) ? [Math.sign(dx), 0] : [0, Math.sign(dy)]);
  touch = null;
});
new IntersectionObserver(([entry]) => { if (!entry.isIntersecting && timer) stopSnake("เล่นใหม่"); }).observe(field);
document.addEventListener("visibilitychange", () => { if (document.hidden && timer) stopSnake("เล่นใหม่"); });
resetSnake();

/* Shake the phone for a fortune. iPhone asks for permission first. */
const shake = $("#shake-enable");
let shakenAt = 0;
function onMotion(event) {
  const a = event.accelerationIncludingGravity;
  if (!a || Math.hypot(a.x || 0, a.y || 0, a.z || 0) < 22 || Date.now() - shakenAt < 1500) return;
  const box = $("#fortune-draw").getBoundingClientRect();
  if (box.bottom < 0 || box.top > window.innerHeight) return;
  shakenAt = Date.now();
  $("#fortune-draw").click();
}
shake.addEventListener("click", async () => {
  const Motion = window.DeviceMotionEvent;
  try {
    if (!Motion || (Motion.requestPermission && (await Motion.requestPermission()) !== "granted")) throw new Error("denied");
  } catch {
    shake.textContent = "เครื่องนี้เขย่าไม่ได้ แตะแมวแทนนะ";
    return;
  }
  window.addEventListener("devicemotion", onMotion);
  shake.textContent = "เปิดแล้ว เขย่ามือถือได้เลย";
  shake.disabled = true;
});

/* Two pixel hands. */
$("#hands").addEventListener("click", (event) => event.currentTarget.classList.toggle("is-touching"));
