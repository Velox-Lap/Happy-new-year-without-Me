import { SITE_CONFIG } from "./config.js";
import { startCountdown } from "./countdown.js";
import { createStorage } from "./storage.js";
import { createSound } from "./sound.js";

const $ = (selector, root = document) => root.querySelector(selector);
const $$ = (selector, root = document) => [...root.querySelectorAll(selector)];
const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
const storage = createStorage();
const sound = createSound();

function pad(value) {
  return String(value).padStart(2, "0");
}

function setText(selector, value) {
  const element = $(selector);
  if (element) element.textContent = value;
}

function initializeClock() {
  const clock = $("#live-clock");
  if (!clock) return;

  const formatter = new Intl.DateTimeFormat("en-GB", {
    timeZone: SITE_CONFIG.timezone,
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
    hour12: false
  });

  const update = () => {
    clock.textContent = formatter.format(new Date());
  };

  update();
  const intervalId = window.setInterval(update, 1000);
  window.addEventListener("pagehide", () => window.clearInterval(intervalId), { once: true });
}

function initializeCountdown() {
  const target = Date.parse(SITE_CONFIG.targetISO);
  const ids = {
    days: $("#days"),
    hours: $("#hours"),
    minutes: $("#minutes"),
    seconds: $("#seconds")
  };

  if (!Number.isFinite(target)) {
    setText("#countdown-caption", "COUNTDOWN CONFIGURATION UNAVAILABLE");
    setText("#countdown-state", "OFFLINE");
    return;
  }

  const celebrationPanel = $("#celebration-panel");
  const units = $("#countdown-units");
  let celebrated = false;

  const enterCelebration = () => {
    if (celebrated) return;
    celebrated = true;
    if (units) units.hidden = true;
    if (celebrationPanel) celebrationPanel.hidden = false;
    setText("#countdown-state", "NEW YEAR");
    setText("#countdown-caption", "THE NEXT CHAPTER HAS BEGUN");
    triggerCelebration();
  };

  const controller = startCountdown({
    targetMs: target,
    onTick(state) {
      Object.entries(ids).forEach(([key, element]) => {
        if (element) element.textContent = pad(state[key]);
      });
      if (state.completed) enterCelebration();
    },
    onCelebrate: enterCelebration
  });
  window.addEventListener("pagehide", () => controller.stop(), { once: true });
  return controller;
}

const particleCanvas = $("#particle-canvas");
const particleContext = particleCanvas ? particleCanvas.getContext("2d") : null;
let particles = [];
let animationFrame = 0;
let canvasWidth = 0;
let canvasHeight = 0;
let canvasVisible = true;

function createParticle(burst = false) {
  const width = Math.max(1, canvasWidth);
  const height = Math.max(1, canvasHeight);
  if (burst) {
    const angle = Math.random() * Math.PI * 2;
    const speed = 1.2 + Math.random() * 4.2;
    return {
      x: width / 2,
      y: height * 0.43,
      vx: Math.cos(angle) * speed,
      vy: Math.sin(angle) * speed,
      radius: 0.8 + Math.random() * 2.2,
      alpha: 0.95,
      life: 1,
      burst: true,
      hue: Math.random() > 0.65 ? 43 : Math.random() > 0.5 ? 190 : 218
    };
  }

  return {
    x: Math.random() * width,
    y: Math.random() * height,
    vx: (Math.random() - 0.5) * 0.12,
    vy: -0.08 - Math.random() * 0.18,
    radius: 0.35 + Math.random() * 1.25,
    alpha: 0.15 + Math.random() * 0.55,
    life: 1,
    burst: false,
    hue: Math.random() > 0.85 ? 190 : 215
  };
}

function resizeCanvas() {
  if (!particleCanvas || !particleContext) return;
  const ratio = Math.min(window.devicePixelRatio || 1, 1.7);
  canvasWidth = window.innerWidth;
  canvasHeight = window.innerHeight;
  particleCanvas.width = Math.floor(canvasWidth * ratio);
  particleCanvas.height = Math.floor(canvasHeight * ratio);
  particleCanvas.style.width = canvasWidth + "px";
  particleCanvas.style.height = canvasHeight + "px";
  particleContext.setTransform(ratio, 0, 0, ratio, 0, 0);

  const mobile = canvasWidth < 700;
  const count = reducedMotion ? 0 : mobile ? 18 : 42;
  particles = Array.from({ length: count }, () => createParticle());
}

function drawParticles() {
  if (!particleContext || !canvasVisible || reducedMotion) return;
  particleContext.clearRect(0, 0, canvasWidth, canvasHeight);

  particles = particles.filter((particle) => {
    particle.x += particle.vx;
    particle.y += particle.vy;
    if (particle.burst) {
      particle.vy += 0.018;
      particle.vx *= 0.994;
      particle.life -= 0.009;
      particle.alpha = Math.max(0, particle.life);
    } else {
      if (particle.y < -5) particle.y = canvasHeight + 5;
      if (particle.x < -5) particle.x = canvasWidth + 5;
      if (particle.x > canvasWidth + 5) particle.x = -5;
    }

    particleContext.beginPath();
    particleContext.fillStyle = "hsla(" + particle.hue + ", 90%, 78%, " + particle.alpha + ")";
    particleContext.shadowBlur = particle.burst ? 9 : 5;
    particleContext.shadowColor = "hsla(" + particle.hue + ", 90%, 70%, .8)";
    particleContext.arc(particle.x, particle.y, particle.radius, 0, Math.PI * 2);
    particleContext.fill();
    return !particle.burst || particle.life > 0;
  });

  particleContext.shadowBlur = 0;
  animationFrame = window.requestAnimationFrame(drawParticles);
}

function startParticles() {
  if (reducedMotion || animationFrame || !canvasVisible) return;
  animationFrame = window.requestAnimationFrame(drawParticles);
}

function stopParticles() {
  if (animationFrame) window.cancelAnimationFrame(animationFrame);
  animationFrame = 0;
}

function triggerCelebration() {
  if (!reducedMotion && particleContext) {
    for (let index = 0; index < 90; index += 1) particles.push(createParticle(true));
  }
  sound.celebrate();
}

function initializeParticles() {
  if (!particleCanvas || !particleContext) return;
  resizeCanvas();
  startParticles();

  window.addEventListener("resize", resizeCanvas, { passive: true });
  document.addEventListener("visibilitychange", () => {
    canvasVisible = !document.hidden;
    if (canvasVisible) startParticles();
    else stopParticles();
  });
  window.addEventListener("pagehide", stopParticles);
  window.addEventListener("pageshow", () => {
    canvasVisible = !document.hidden;
    if (canvasVisible) startParticles();
  });
}

function initializeRevealAnimations() {
  const elements = $$(".reveal");
  if (reducedMotion || !("IntersectionObserver" in window)) {
    elements.forEach((element) => element.classList.add("is-visible"));
    return;
  }

  const observer = new IntersectionObserver((entries, currentObserver) => {
    entries.forEach((entry) => {
      if (!entry.isIntersecting) return;
      entry.target.classList.add("is-visible");
      currentObserver.unobserve(entry.target);
    });
  }, { threshold: 0.12, rootMargin: "0px 0px -35px 0px" });

  document.documentElement.classList.add("has-reveal-motion");
  elements.forEach((element) => observer.observe(element));
}

const bootMessages = [
  "[BOOT] Initializing personal experience...",
  "[CORE] Loading memory archive...",
  "[CORE] Preparing a new chapter...",
  "[VISUAL] Establishing cinematic interface...",
  "[DATE] Target year: 2027",
  "[STATUS] All systems ready."
];
let bootTimer = 0;
let bootIndex = 0;

function setBootReady() {
  const button = $("#enter-experience");
  const status = $("#boot-status");
  const progress = $("#boot-progress");
  if (button) button.disabled = false;
  if (status) status.textContent = "READY / YOUR EXPERIENCE IS WAITING";
  if (progress) progress.style.width = "100%";
}

function printBootLine() {
  const output = $("#boot-lines");
  const progress = $("#boot-progress");
  if (!output || bootIndex >= bootMessages.length) {
    setBootReady();
    return;
  }

  const line = document.createElement("p");
  line.textContent = bootMessages[bootIndex];
  output.append(line);
  bootIndex += 1;
  if (progress) progress.style.width = Math.round((bootIndex / bootMessages.length) * 100) + "%";

  if (bootIndex >= bootMessages.length) setBootReady();
  else bootTimer = window.setTimeout(printBootLine, 210);
}

function startBootSequence() {
  window.clearTimeout(bootTimer);
  bootIndex = 0;
  const output = $("#boot-lines");
  const button = $("#enter-experience");
  const status = $("#boot-status");
  const progress = $("#boot-progress");
  if (output) output.replaceChildren();
  if (button) button.disabled = true;
  if (status) status.textContent = "PREPARING YOUR EXPERIENCE";
  if (progress) progress.style.width = "0%";

  if (reducedMotion) {
    bootMessages.forEach((message) => {
      const line = document.createElement("p");
      line.textContent = message;
      if (output) output.append(line);
    });
    setBootReady();
    return;
  }
  printBootLine();
}

function enterExperience() {
  window.clearTimeout(bootTimer);
  $("#boot-screen")?.classList.add("is-hidden");
  document.body.classList.remove("booting");
  sound.open();
}

function initializeBoot() {
  document.body.classList.add("booting");
  startBootSequence();

  $("#skip-boot")?.addEventListener("click", () => {
    window.clearTimeout(bootTimer);
    const output = $("#boot-lines");
    if (output) {
      output.replaceChildren();
      bootMessages.forEach((message) => {
        const line = document.createElement("p");
        line.textContent = message;
        output.append(line);
      });
    }
    setBootReady();
  });

  $("#enter-experience")?.addEventListener("click", enterExperience);
}

function initializeNavigation() {
  const nav = $("#main-nav");
  const toggle = $("#menu-toggle");

  if (!nav || !toggle) return;

  toggle.addEventListener("click", () => {
    const open = nav.classList.toggle("is-open");
    toggle.setAttribute("aria-expanded", String(open));
    toggle.setAttribute("aria-label", open ? "Close navigation" : "Open navigation");
  });

  $$("a[href^='#']").forEach((anchor) => {
    anchor.addEventListener("click", () => {
      if (!nav || !toggle) return;
      nav.classList.remove("is-open");
      toggle.setAttribute("aria-expanded", "false");
      toggle.setAttribute("aria-label", "Open navigation");
    });
  });

  if (!("IntersectionObserver" in window)) return;
  const sections = ["countdown", "archive", "wishes", "letter", "mission"]
    .map((id) => document.getElementById(id))
    .filter(Boolean);
  const observer = new IntersectionObserver((entries) => {
    entries.forEach((entry) => {
      if (!entry.isIntersecting) return;
      $$(".main-nav a").forEach((link) => {
        const active = link.getAttribute("href") === "#" + entry.target.id;
        if (active) link.classList.add("active");
        else link.classList.remove("active");
      });
    });
  }, { rootMargin: "-35% 0px -55% 0px" });
  sections.forEach((section) => observer.observe(section));
}

function initializeSound() {
  const toggle = $("#sound-toggle");
  const volume = $("#sound-volume");

  toggle?.addEventListener("click", () => {
    const enabled = sound.setEnabled(!sound.isEnabled());
    toggle.setAttribute("aria-pressed", String(enabled));
    toggle.setAttribute("aria-label", enabled ? "Turn sound off" : "Turn sound on");
    toggle.title = enabled ? "Sound on" : "Sound off";
    toggle.classList.toggle("is-active", enabled);
  });

  volume?.addEventListener("input", (event) => {
    sound.setVolume(Number(event.currentTarget.value) / 100);
  });

  document.addEventListener("click", (event) => {
    const button = event.target.closest("button");
    if (!button || button === toggle || button.id === "skip-boot") return;
    sound.click();
  });
}

function initializeMemories() {
  const grid = $("#memory-grid");
  const empty = $("#archive-empty");
  const dialog = $("#memory-dialog");
  const memories = Array.isArray(SITE_CONFIG.memories) ? SITE_CONFIG.memories : [];

  setText("#memory-count", memories.length + (memories.length === 1 ? " ENTRY" : " ENTRIES"));
  if (!grid || !empty || memories.length === 0) return;
  empty.hidden = true;

  memories.forEach((memory, index) => {
    const button = document.createElement("button");
    button.type = "button";
    button.className = "memory-card";
    button.setAttribute("aria-label", "Open memory: " + (memory.title || "Memory " + (index + 1)));

    const date = document.createElement("span");
    date.className = "memory-date";
    date.textContent = memory.date || "DATE NOT SET";

    const title = document.createElement("h3");
    title.textContent = memory.title || "Untitled memory";

    const description = document.createElement("p");
    description.textContent = memory.description || "";

    let image = null;
    if (typeof memory.image === "string" && memory.image.trim()) {
      image = document.createElement("img");
      image.src = memory.image;
      image.alt = memory.imageAlt || memory.title || "Memory photograph";
      image.loading = "lazy";
      image.decoding = "async";
    }

    const category = document.createElement("small");
    category.textContent = String(memory.category || "PERSONAL MOMENT").toUpperCase();

    if (image) button.append(date, image, title, description, category);
    else button.append(date, title, description, category);
    button.addEventListener("click", () => {
      setText("#dialog-category", String(memory.category || "MEMORY ENTRY").toUpperCase());
      setText("#dialog-date", memory.date || "");
      setText("#dialog-title", memory.title || "Untitled memory");
      setText("#dialog-description", memory.description || "");
      const dialogImage = $("#dialog-image");
      if (dialogImage) {
        dialogImage.hidden = !(typeof memory.image === "string" && memory.image.trim());
        if (!dialogImage.hidden) {
          dialogImage.src = memory.image;
          dialogImage.alt = memory.imageAlt || memory.title || "Memory photograph";
        } else {
          dialogImage.removeAttribute("src");
          dialogImage.alt = "";
        }
      }
      const note = $("#dialog-note");
      note.textContent = memory.note || "";
      note.hidden = !memory.note;

      if (typeof dialog.showModal === "function") dialog.showModal();
      else dialog.setAttribute("open", "");
    });
    grid.append(button);
  });
}

function initializeWishes() {
  const grid = $("#wish-grid");
  if (!grid) return;

  SITE_CONFIG.wishes.forEach((wish) => {
    const button = document.createElement("button");
    button.type = "button";
    button.className = "wish-card";
    button.setAttribute("aria-expanded", "false");

    const number = document.createElement("span");
    number.className = "wish-number";
    number.textContent = wish.number;

    const symbol = document.createElement("span");
    symbol.className = "wish-icon";
    symbol.setAttribute("aria-hidden", "true");
    symbol.textContent = wish.symbol || "＋";

    const title = document.createElement("h3");
    title.textContent = wish.title;

    const text = document.createElement("p");
    text.textContent = wish.text;

    button.append(number, symbol, title, text);
    button.addEventListener("click", () => {
      const isExpanded = button.getAttribute("aria-expanded") === "true";
      button.setAttribute("aria-expanded", String(!isExpanded));
      const wishesSection = $("#wishes");
      if (wishesSection) {
        if (!isExpanded) wishesSection.dataset.activeWish = wish.id;
        else wishesSection.removeAttribute("data-active-wish");
      }
    });
    grid.append(button);
  });
}

function initializeLetter() {
  const locked = $("#letter-locked");
  const paper = $("#letter-paper");
  const copy = $("#letter-copy");
  const progress = $("#letter-progress");
  let letterTimer = 0;
  let isComplete = false;

  const text = [
    SITE_CONFIG.letter.greeting,
    "",
    ...SITE_CONFIG.letter.paragraphs,
    "",
    SITE_CONFIG.letter.signature
  ].join("\n\n");

  const characters = typeof Intl.Segmenter === "function"
    ? [...new Intl.Segmenter("th", { granularity: "grapheme" }).segment(text)].map((part) => part.segment)
    : Array.from(text);

  function showAll() {
    window.clearInterval(letterTimer);
    isComplete = true;
    if (copy) {
      copy.textContent = text;
      copy.classList.add("is-complete");
    }
    if (progress) progress.textContent = "MESSAGE DELIVERED";
  }

  function startTyping() {
    if (!copy || isComplete) return;
    window.clearInterval(letterTimer);
    copy.textContent = "";
    copy.classList.remove("is-complete");
    let index = 0;

    if (reducedMotion) {
      showAll();
      return;
    }

    letterTimer = window.setInterval(() => {
      copy.textContent += characters[index] || "";
      index += 1;
      if (index >= characters.length) showAll();
    }, 23);
  }

  $("#open-letter")?.addEventListener("click", () => {
    if (locked) locked.hidden = true;
    if (paper) paper.hidden = false;
    startTyping();
    sound.open();
  });

  $("#skip-letter")?.addEventListener("click", showAll);
}

function renderMissions() {
  const grid = $("#mission-grid");
  if (!grid) return;
  const completed = new Set(storage.getCompletedMissions());

  SITE_CONFIG.missions.forEach((mission) => {
    const isComplete = completed.has(mission.id);
    const card = document.createElement("article");
    card.className = "mission-card" + (isComplete ? " is-complete" : "");

    const number = document.createElement("small");
    number.textContent = "MISSION / " + mission.number;

    const title = document.createElement("h3");
    title.textContent = mission.title;

    const description = document.createElement("p");
    description.textContent = mission.description;

    const button = document.createElement("button");
    button.type = "button";
    button.textContent = isComplete ? "MARKED COMPLETE" : mission.action;
    button.setAttribute("aria-pressed", String(isComplete));

    button.addEventListener("click", () => {
      const next = button.getAttribute("aria-pressed") !== "true";
      const saved = storage.setMissionComplete(mission.id, next);
      button.setAttribute("aria-pressed", String(next));
      button.textContent = next ? "MARKED COMPLETE" : mission.action;
      card.classList.toggle("is-complete", next);
      button.setAttribute("aria-label", (next ? "Mark incomplete: " : "Mark complete: ") + mission.title);
      if (!saved) setText("#mission-storage-note", "Progress may not persist in this browser.");
    });

    button.setAttribute("aria-label", (isComplete ? "Mark incomplete: " : "Mark complete: ") + mission.title);
    card.append(number, title, description, button);
    grid.append(card);
  });
}

function initializeMissions() {
  renderMissions();
  $("#reset-missions")?.addEventListener("click", () => {
    const confirmed = window.confirm("Reset all mission checkmarks on this device?");
    if (!confirmed) return;
    storage.resetMissions();
    $("#mission-grid")?.replaceChildren();
    renderMissions();
  });
}

function initializeSurprise() {
  const intro = $("#surprise-intro");
  const constellation = $("#constellation");
  const reveal = $("#surprise-reveal");
  const selected = new Set();

  $("#investigate")?.addEventListener("click", () => {
    if (intro) intro.hidden = true;
    if (constellation) constellation.hidden = false;
  });

  $$(".star-point").forEach((button) => {
    button.addEventListener("click", () => {
      const id = button.dataset.star;
      if (selected.has(id)) return;
      selected.add(id);
      button.classList.add("is-selected");
      button.setAttribute("aria-pressed", "true");
      setText("#signal-status", selected.size + " / 3 SIGNALS ALIGNED");

      if (selected.size === 3) {
        window.setTimeout(() => {
          if (constellation) constellation.hidden = true;
          if (reveal) reveal.hidden = false;
          setText(".surprise-reveal h3", SITE_CONFIG.surprise.finalMessage);
          const message = $(".surprise-reveal > p:not(.eyebrow)");
          if (message) message.textContent = SITE_CONFIG.surprise.thaiMessage;
          sound.open();
        }, reducedMotion ? 0 : 450);
      }
    });
  });
}

function initializeAsciiGift() {
  const openButton = $("#open-ascii-gift");
  const closeButton = $("#close-ascii-gift");
  const stage = $("#ascii-gift-stage");
  const frame = $("#ascii-gift-iframe");
  const source = frame?.dataset.src;

  if (!openButton || !closeButton || !stage || !frame || !source) return;

  openButton.addEventListener("click", () => {
    stage.hidden = false;
    openButton.hidden = true;

    if (frame.getAttribute("src") !== source) {
      frame.setAttribute("src", source);
    }

    window.requestAnimationFrame(() => {
      stage.scrollIntoView({
        behavior: reducedMotion ? "auto" : "smooth",
        block: "nearest"
      });
    });
  });

  closeButton.addEventListener("click", () => {
    frame.setAttribute("src", "about:blank");
    stage.hidden = true;
    openButton.hidden = false;
    openButton.focus();
  });
}

function initializePythonHeartArt() {
  const openButton = $("#open-python-heart");
  const closeButton = $("#close-python-heart");
  const stage = $("#python-heart-stage");
  const image = $("#python-heart-image");
  const source = image?.dataset.src;

  if (!openButton || !closeButton || !stage || !image || !source) return;

  openButton.addEventListener("click", () => {
    stage.hidden = false;
    openButton.hidden = true;

    if (!image.getAttribute("src")) {
      image.setAttribute("src", source);
    }

    window.requestAnimationFrame(() => {
      stage.scrollIntoView({
        behavior: reducedMotion ? "auto" : "smooth",
        block: "nearest"
      });
    });
  });

  closeButton.addEventListener("click", () => {
    stage.hidden = true;
    openButton.hidden = false;
    openButton.focus();
  });

  image.addEventListener("error", () => {
    image.hidden = true;
    const figure = image.closest(".python-heart-stage__figure");
    if (figure && !figure.querySelector(".python-heart-stage__error")) {
      const message = document.createElement("p");
      message.className = "python-heart-stage__error";
      message.textContent = "The generated artwork is not available yet. Please try again later.";
      figure.append(message);
    }
  }, { once: true });
}

function replayBoot() {
  window.scrollTo({ top: 0, behavior: reducedMotion ? "auto" : "smooth" });
  document.body.classList.add("booting");
  $("#boot-screen")?.classList.remove("is-hidden");
  startBootSequence();
}

function initializeReplay() {
  $("#replay-celebration")?.addEventListener("click", () => {
    triggerCelebration();
  });
  $("#replay-experience")?.addEventListener("click", replayBoot);
}

function initialize() {
  setText("#recipient-name", SITE_CONFIG.recipient);
  initializeClock();
  initializeCountdown();
  initializeParticles();
  initializeRevealAnimations();
  initializeBoot();
  initializeNavigation();
  initializeSound();
  initializeMemories();
  initializeWishes();
  initializeLetter();
  initializeMissions();
  initializeSurprise();
  initializeAsciiGift();
  initializePythonHeartArt();
  initializeReplay();
}

initialize();
