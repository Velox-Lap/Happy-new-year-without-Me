/* ==========================================================================
   NEW YEAR.EXE — small editorial interactions
   No dependencies. Optional enhancements only; content works without them.
   ========================================================================== */

const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
const progressFill = document.querySelector("#reading-progress span");

function updateReadingProgress() {
  if (!progressFill) return;
  const scrollable = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
  const progress = Math.min(1, Math.max(0, window.scrollY / scrollable));
  progressFill.style.transform = "scaleX(" + progress.toFixed(4) + ")";
}

let progressFrame = 0;
function scheduleProgressUpdate() {
  if (progressFrame) return;
  progressFrame = window.requestAnimationFrame(() => {
    updateReadingProgress();
    progressFrame = 0;
  });
}

updateReadingProgress();
window.addEventListener("scroll", scheduleProgressUpdate, { passive: true });
window.addEventListener("resize", scheduleProgressUpdate, { passive: true });
window.addEventListener("pageshow", updateReadingProgress);

/* A restrained pointer highlight makes the greeting artwork feel tangible. */
const greetingFrame = document.querySelector(".hero-visual__frame");
const finePointer = window.matchMedia("(hover: hover) and (pointer: fine)");

if (greetingFrame && !reduceMotion.matches && finePointer.matches) {
  let pointerFrame = 0;
  let nextX = 50;
  let nextY = 50;

  greetingFrame.addEventListener("pointermove", (event) => {
    const bounds = greetingFrame.getBoundingClientRect();
    if (!bounds.width || !bounds.height) return;
    nextX = ((event.clientX - bounds.left) / bounds.width) * 100;
    nextY = ((event.clientY - bounds.top) / bounds.height) * 100;

    if (pointerFrame) return;
    pointerFrame = window.requestAnimationFrame(() => {
      greetingFrame.style.setProperty("--spot-x", nextX.toFixed(1) + "%");
      greetingFrame.style.setProperty("--spot-y", nextY.toFixed(1) + "%");
      greetingFrame.classList.add("has-pointer-light");
      pointerFrame = 0;
    });
  }, { passive: true });

  greetingFrame.addEventListener("pointerleave", () => {
    if (pointerFrame) window.cancelAnimationFrame(pointerFrame);
    pointerFrame = 0;
    greetingFrame.style.setProperty("--spot-x", "50%");
    greetingFrame.style.setProperty("--spot-y", "50%");
    greetingFrame.classList.remove("has-pointer-light");
  });
}

window.addEventListener("pagehide", () => {
  if (progressFrame) window.cancelAnimationFrame(progressFrame);
}, { once: true });
