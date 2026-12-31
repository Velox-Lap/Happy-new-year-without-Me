// Small visual extras: a ring where you tap, a sparkle trail, and a burst for big moments.
const calm = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
const lite = () => document.documentElement.classList.contains("lite");
let live = 0;

function dot(text, x, y, size, color, frames, duration) {
  if (calm || lite() || live > 70) return;
  live += 1;
  const node = document.createElement("span");
  node.className = "trick";
  node.setAttribute("aria-hidden", "true");
  node.textContent = text;
  node.style.cssText = `left:${x}px;top:${y}px;font-size:${size}px;color:${color}`;
  document.body.append(node);
  node.animate(frames, { duration, easing: "ease-out", fill: "both" }).onfinish = () => { node.remove(); live -= 1; };
}
const at = (x, y, scale = 1) => `translate(calc(-50% + ${x}px), calc(-50% + ${y}px)) scale(${scale})`;
const colors = ["#ffd76a", "#9fc1ff", "#f4eee1", "#ff8a70"];
const pick = () => colors[Math.floor(Math.random() * colors.length)];

document.addEventListener("pointerdown", (event) => {
  dot("◯", event.clientX, event.clientY, 26, "#ffd76a", [{ transform: at(0, 0, 0.3), opacity: 0.9 }, { transform: at(0, 0, 2), opacity: 0 }], 450);
}, { passive: true });

let last = 0;
document.addEventListener("pointermove", (event) => {
  if (Date.now() - last < 70 || (event.pointerType === "mouse" ? false : !event.pressure)) return;
  if (event.target.closest?.("canvas")) return;
  last = Date.now();
  dot("✦", event.clientX, event.clientY, 10 + Math.random() * 10, pick(), [{ transform: at(0, 0), opacity: 0.9 }, { transform: at((Math.random() - 0.5) * 30, 34, 0.2), opacity: 0 }], 700);
}, { passive: true });

function celebrate(x, y) {
  for (let i = 0; i < 36; i += 1) {
    const angle = Math.random() * Math.PI * 2;
    const reach = 60 + Math.random() * 180;
    dot(["★", "✦", "♥", "✿"][i % 4], x, y, 14 + Math.random() * 18, pick(), [
      { transform: at(0, 0, 0.2), opacity: 1 },
      { transform: at(Math.cos(angle) * reach, Math.sin(angle) * reach, 1), opacity: 1, offset: 0.6 },
      { transform: at(Math.cos(angle) * reach, Math.sin(angle) * reach + 90, 0.6), opacity: 0 }
    ], 1300);
  }
}
const middle = () => celebrate(window.innerWidth / 2, window.innerHeight / 2);
document.addEventListener("celebrate", (event) => {
  const box = event.detail.getBoundingClientRect();
  celebrate(box.left + box.width / 2, box.top + box.height / 2);
});
document.querySelector("#enter-experience")?.addEventListener("click", () => window.setTimeout(middle, 500));
document.addEventListener("after-midnight", () => [0, 700, 1500].forEach((wait) => window.setTimeout(middle, wait)));
