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
