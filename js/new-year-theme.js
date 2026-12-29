/* ==========================================================================
   NEW YEAR 2027 — FESTIVAL THEME MODULE
   Standalone, dependency-light enhancement. Remove this file and the two
   HTML hooks to uninstall it without changing the core site application.
   ========================================================================== */

import { SITE_CONFIG } from "./config.js";

const STORAGE_KEYS = {
  theme: "ny27-theme-enabled",
  bannerDismissed: "ny27-banner-dismissed",
  introPlayed: "ny27-intro-played"
};

const root = document.documentElement;
const banner = document.getElementById("ny27-banner");
const bannerMessage = document.getElementById("ny27-banner-message");
const bannerCountdown = document.getElementById("ny27-banner-countdown");
const bannerCountdownLabel = document.getElementById("ny27-banner-countdown-label");
const closeBannerButton = document.getElementById("ny27-banner-close");
const themeToggle = document.getElementById("ny27-theme-toggle");
const themeStateLabel = document.getElementById("ny27-theme-state");
const effectsCanvas = document.getElementById("ny27-effects");

const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
const targetTimestamp = Date.parse(SITE_CONFIG.targetISO);
const numberFormatter = new Intl.NumberFormat("en-US", { maximumFractionDigits: 0 });

function readSetting(key) {
  try {
    return window.localStorage.getItem(key);
  } catch {
    return null;
  }
}

function writeSetting(key, value) {
  try {
    window.localStorage.setItem(key, value);
    return true;
  } catch {
    return false;
  }
}

function removeSetting(key) {
  try {
    window.localStorage.removeItem(key);
  } catch {
    // Storage may be blocked. The current page can still operate normally.
  }
}

let themeEnabled = readSetting(STORAGE_KEYS.theme) !== "off";
let bannerDismissed = readSetting(STORAGE_KEYS.bannerDismissed) === "yes";
let introPlayed = readSetting(STORAGE_KEYS.introPlayed) === "yes";
let countdownInterval = 0;
let animationFrame = 0;
let introTimeouts = [];
let particles = [];
let canvasWidth = 0;
let canvasHeight = 0;
let canvasContext = null;
let animationStartedAt = 0;
let introRunning = false;

function pad(value) {
  return String(value).padStart(2, "0");
}

function updateBannerCountdown() {
  if (!bannerCountdown || !Number.isFinite(targetTimestamp)) return;

  const remaining = targetTimestamp - Date.now();

  if (remaining <= 0) {
    bannerCountdown.textContent = "2027 · WELCOME";
    if (bannerCountdownLabel) bannerCountdownLabel.textContent = "NOW CELEBRATING";
    if (bannerMessage) {
      bannerMessage.textContent = "HAPPY NEW YEAR 2027";
    }
    return;
  }

  const totalSeconds = Math.floor(remaining / 1000);
  const days = Math.floor(totalSeconds / 86400);
  const hours = Math.floor((totalSeconds % 86400) / 3600);
  const minutes = Math.floor((totalSeconds % 3600) / 60);
  const seconds = totalSeconds % 60;

  bannerCountdown.textContent =
    numberFormatter.format(days) + "D " +
    pad(hours) + "H " +
    pad(minutes) + "M " +
    pad(seconds) + "S";

  if (bannerCountdownLabel) bannerCountdownLabel.textContent = "UNTIL 2027";
}

function setThemeEnabled(enabled, persist = true) {
  themeEnabled = Boolean(enabled);
  root.classList.toggle("ny27-off", !themeEnabled);

  if (themeToggle) {
    themeToggle.setAttribute("aria-pressed", String(themeEnabled));
    themeToggle.setAttribute(
      "aria-label",
      themeEnabled ? "ปิดธีมปีใหม่ 2027" : "เปิดธีมปีใหม่ 2027"
    );
    if (themeStateLabel) themeStateLabel.textContent = themeEnabled ? "ON" : "OFF";
  }

  if (persist) writeSetting(STORAGE_KEYS.theme, themeEnabled ? "on" : "off");

  if (!themeEnabled) {
    stopIntroAnimation();
  } else if (!introPlayed) {
    playFirstVisitIntro();
  }
}

function initializeBanner() {
  if (!banner) return;

  if (bannerDismissed) {
    banner.hidden = true;
  }

  closeBannerButton?.addEventListener("click", () => {
    bannerDismissed = true;
    banner.hidden = true;
    writeSetting(STORAGE_KEYS.bannerDismissed, "yes");
  });

  updateBannerCountdown();
  countdownInterval = window.setInterval(updateBannerCountdown, 1000);
}

function resizeEffectsCanvas() {
  if (!effectsCanvas || !canvasContext) return;

  const ratio = Math.min(window.devicePixelRatio || 1, 1.5);
  canvasWidth = window.innerWidth;
  canvasHeight = window.innerHeight;

  effectsCanvas.width = Math.round(canvasWidth * ratio);
  effectsCanvas.height = Math.round(canvasHeight * ratio);
  effectsCanvas.style.width = canvasWidth + "px";
  effectsCanvas.style.height = canvasHeight + "px";
  effectsCanvas.style.pointerEvents = "none";
  canvasContext.setTransform(ratio, 0, 0, ratio, 0, 0);
}

function createFallingParticle() {
  return {
    kind: "fall",
    x: Math.random() * Math.max(canvasWidth, 1),
    y: -Math.random() * Math.max(canvasHeight, 1),
    vx: (Math.random() - 0.5) * 0.28,
    vy: 0.35 + Math.random() * 0.65,
    radius: 0.6 + Math.random() * 1.4,
    alpha: 0.18 + Math.random() * 0.35,
    life: 1,
    hue: 38 + Math.random() * 8
  };
}

function createFirework(x, y) {
  const count = 16 + Math.floor(Math.random() * 9);

  for (let index = 0; index < count; index += 1) {
    const angle = (Math.PI * 2 * index) / count + Math.random() * 0.18;
    const speed = 0.65 + Math.random() * 1.5;

    particles.push({
      kind: "spark",
      x,
      y,
      vx: Math.cos(angle) * speed,
      vy: Math.sin(angle) * speed,
      radius: 0.7 + Math.random() * 1.1,
      alpha: 0.85,
      life: 0.8 + Math.random() * 0.2,
      hue: 38 + Math.random() * 10
    });
  }
}

function scheduleFireworks() {
  const bursts = [
    { delay: 350, x: 0.22, y: 0.34 },
    { delay: 1250, x: 0.76, y: 0.28 },
    { delay: 2150, x: 0.53, y: 0.2 }
  ];

  bursts.forEach((burst) => {
    const timeoutId = window.setTimeout(() => {
      if (!introRunning || !themeEnabled) return;
      createFirework(canvasWidth * burst.x, canvasHeight * burst.y);
    }, burst.delay);
    introTimeouts.push(timeoutId);
  });
}

function drawEffectsFrame(now) {
  if (!canvasContext || !introRunning || !themeEnabled) {
    stopIntroAnimation();
    return;
  }

  const elapsed = now - animationStartedAt;
  if (elapsed >= 3000) {
    stopIntroAnimation();
    return;
  }

  canvasContext.clearRect(0, 0, canvasWidth, canvasHeight);

  particles = particles.filter((particle) => {
    if (particle.kind === "fall") {
      particle.x += particle.vx;
      particle.y += particle.vy;
      particle.alpha *= 0.999;
      if (particle.y > canvasHeight + 8) {
        particle.y = -8;
        particle.x = Math.random() * canvasWidth;
      }
    } else {
      particle.x += particle.vx;
      particle.y += particle.vy;
      particle.vy += 0.012;
      particle.vx *= 0.986;
      particle.life -= 0.018;
      particle.alpha = Math.max(0, particle.life);
    }

    canvasContext.beginPath();
    canvasContext.fillStyle =
      "hsla(" + particle.hue + ", 52%, 76%, " + particle.alpha + ")";
    canvasContext.shadowBlur = particle.kind === "spark" ? 8 : 5;
    canvasContext.shadowColor = "rgba(216, 188, 130, .45)";
    canvasContext.arc(
      particle.x,
      particle.y,
      particle.radius,
      0,
      Math.PI * 2
    );
    canvasContext.fill();

    return particle.kind === "fall" || particle.life > 0;
  });

  canvasContext.shadowBlur = 0;
  animationFrame = window.requestAnimationFrame(drawEffectsFrame);
}

function stopIntroAnimation() {
  introRunning = false;

  if (animationFrame) {
    window.cancelAnimationFrame(animationFrame);
    animationFrame = 0;
  }

  introTimeouts.forEach((timeoutId) => window.clearTimeout(timeoutId));
  introTimeouts = [];
  particles = [];

  if (canvasContext && effectsCanvas) {
    canvasContext.clearRect(0, 0, canvasWidth, canvasHeight);
  }

  if (effectsCanvas) effectsCanvas.hidden = true;

  window.removeEventListener("resize", resizeEffectsCanvas);
}

function playFirstVisitIntro() {
  if (introPlayed || !themeEnabled || reducedMotion || !effectsCanvas) return;

  introPlayed = true;
  writeSetting(STORAGE_KEYS.introPlayed, "yes");

  canvasContext = effectsCanvas.getContext("2d", { alpha: true });
  if (!canvasContext) return;

  effectsCanvas.hidden = false;
  effectsCanvas.style.pointerEvents = "none";
  resizeEffectsCanvas();

  particles = Array.from({ length: canvasWidth < 600 ? 24 : 42 }, createFallingParticle);
  animationStartedAt = performance.now();
  introRunning = true;

  window.addEventListener("resize", resizeEffectsCanvas, { passive: true });
  scheduleFireworks();
  animationFrame = window.requestAnimationFrame(drawEffectsFrame);
}

function initializeThemeToggle() {
  if (!themeToggle) return;

  themeToggle.addEventListener("click", () => {
    setThemeEnabled(!themeEnabled);
  });

  setThemeEnabled(themeEnabled, false);
}

function initializeLifecycle() {
  window.addEventListener("pagehide", () => {
    stopIntroAnimation();
    if (countdownInterval) window.clearInterval(countdownInterval);
  }, { once: true });
}

initializeBanner();
initializeThemeToggle();
initializeLifecycle();

if (themeEnabled && !introPlayed) {
  playFirstVisitIntro();
}
