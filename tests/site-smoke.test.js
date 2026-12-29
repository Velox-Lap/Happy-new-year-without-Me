import test from "node:test";
import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import { resolve } from "node:path";
import { Script } from "node:vm";
import { SITE_CONFIG } from "../js/config.js";

const html = readFileSync(resolve("index.html"), "utf8");

test("required experience sections and local assets exist", () => {
  const requiredIds = [
    "boot-screen", "home", "countdown", "archive", "wishes",
    "letter", "mission", "surprise", "final", "particle-canvas"
  ];

  requiredIds.forEach((id) => {
    assert.match(html, new RegExp('id="' + id + '"'), "Missing section or element: " + id);
  });

  const localReferences = [...html.matchAll(/(?<!data-)(?:src|href)="([^"]+)"/g)]
    .map((match) => match[1])
    .filter((reference) => reference.startsWith("./"));
  localReferences.forEach((reference) => {
    assert.equal(existsSync(resolve(reference)), true, "Missing local asset: " + reference);
  });
});

test("HTML IDs are unique", () => {
  const ids = [...html.matchAll(/id="([^"]+)"/g)].map((match) => match[1]);
  assert.equal(new Set(ids).size, ids.length, "Duplicate HTML id found");
});

test("New Year target is midnight Bangkok on 1 January 2027", () => {
  assert.equal(Date.parse(SITE_CONFIG.targetISO), Date.UTC(2026, 11, 31, 17, 0, 0));
  assert.equal(SITE_CONFIG.timezone, "Asia/Bangkok");
  assert.equal(SITE_CONFIG.targetYear, 2027);
});

test("personal content has unique IDs and no invented archive entries", () => {
  assert.deepEqual(SITE_CONFIG.memories, []);
  const wishIds = SITE_CONFIG.wishes.map((wish) => wish.id);
  const missionIds = SITE_CONFIG.missions.map((mission) => mission.id);
  assert.equal(new Set(wishIds).size, wishIds.length);
  assert.equal(new Set(missionIds).size, missionIds.length);
  SITE_CONFIG.wishes.forEach((wish) => {
    assert.ok(wish.title && wish.text);
  });
  SITE_CONFIG.missions.forEach((mission) => {
    assert.ok(mission.title && mission.description && mission.action);
  });
});


test("navigation and memory dialog expose their accessible relationships", () => {
  assert.match(html, /id="menu-toggle"[^>]*aria-controls="main-nav"/);
  assert.match(html, /<nav[^>]*id="main-nav"/);
  assert.match(html, /<dialog[^>]*aria-labelledby="dialog-title"/);
  assert.match(html, /<h2[^>]*id="dialog-title"/);
});

test("the primary page title remains unique to the hero experience", () => {
  assert.match(html, /<h1 class="hero-year(?:\s|")/);
  assert.doesNotMatch(html, /<h1 class="boot-title"/);
});


test("the 3D ASCII gift is lazy-loaded in a sandboxed iframe", () => {
  const giftPath = resolve("effects/ascii-gift-box.html");
  const giftSource = readFileSync(giftPath, "utf8");
  const license = readFileSync(resolve("third-party/ASCII-3D-Python-LICENSE.txt"), "utf8");
  const mainSource = readFileSync(resolve("js/main.js"), "utf8");

  assert.match(html, /id="open-ascii-gift"/);
  assert.match(html, /id="ascii-gift-stage"[^>]*hidden/);
  assert.match(html, /id="ascii-gift-iframe"/);
  assert.match(html, /data-src="\.\/effects\/ascii-gift-box\.html"/);
  assert.match(html, /sandbox="allow-scripts allow-downloads"/);
  assert.match(mainSource, /function initializeAsciiGift/);
  assert.match(mainSource, /frame\.setAttribute\("src", source\)/);
  assert.match(mainSource, /frame\.setAttribute\("src", "about:blank"\)/);
  assert.match(giftSource, /const FPS = 24/);
  assert.match(giftSource, /prefers-reduced-motion/);
  assert.match(giftSource, /document\.addEventListener\("visibilitychange"/);
  assert.match(giftSource, /requestAnimationFrame/);
  assert.match(license, /MIT License/);
  assert.match(license, /Copyright \(c\) 2026 Nzsqh/);
});


test("embedded ASCII gift JavaScript parses without executing", () => {
  const giftSource = readFileSync(resolve("effects/ascii-gift-box.html"), "utf8");
  const scriptMatch = giftSource.match(/<script>([\s\S]*?)<\/script>/);
  assert.ok(scriptMatch, "Expected one inline animation script");
  assert.doesNotThrow(() => new Script(scriptMatch[1]));
  assert.doesNotMatch(giftSource, /<script[^>]+src=/i);
  assert.doesNotMatch(giftSource, /\b(fetch|XMLHttpRequest|WebSocket)\s*\(/);
});


test("Python-generated heart artwork is wired to a lazy image stage", () => {
  const mainSource = readFileSync(resolve("js/main.js"), "utf8");
  const pythonSource = readFileSync(resolve("tools/heart_art/render_heart.py"), "utf8");
  const requirements = readFileSync(resolve("tools/heart_art/requirements.txt"), "utf8");
  const workflow = readFileSync(resolve(".github/workflows/render-python-heart.yml"), "utf8");

  assert.match(html, /id="open-python-heart"/);
  assert.match(html, /id="python-heart-stage" hidden/);
  assert.match(html, /data-src="\.\/assets\/heart-3d-languages\.png"/);
  assert.match(mainSource, /function initializePythonHeartArt/);
  assert.match(mainSource, /initializePythonHeartArt\(\);/);
  assert.match(mainSource, /image\.setAttribute\("src", source\)/);
  assert.match(pythonSource, /import numpy as np/);
  assert.match(pythonSource, /import pygame/);
  assert.match(pythonSource, /--render-only/);
  assert.match(requirements, /numpy==2\.2\.6/);
  assert.match(requirements, /pygame==2\.6\.1/);
  assert.match(workflow, /tools\/heart_art\/render_heart\.py/);
  assert.equal(existsSync(resolve("assets/heart-3d-languages.png")), true, "Python workflow must commit the generated PNG");
});
