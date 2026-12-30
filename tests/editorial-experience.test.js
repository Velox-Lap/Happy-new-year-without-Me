import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";

const html = readFileSync(resolve("index.html"), "utf8");
const css = readFileSync(resolve("css/editorial-experience.css"), "utf8");
const js = readFileSync(resolve("js/editorial-experience.js"), "utf8");

test("the human editorial layer is loaded after the existing visual system", () => {
  const existing = html.indexOf('href="./css/greeting-visual.css"');
  const editorial = html.indexOf('href="./css/editorial-experience.css"');
  assert.ok(existing >= 0, "existing greeting stylesheet remains linked");
  assert.ok(editorial > existing, "editorial stylesheet is an additive override");
  assert.match(html, /src="\.\/js\/editorial-experience\.js"/);
});

test("reading progress is decorative and the main landmark has a skip target", () => {
  assert.match(html, /class="reading-progress"[^>]*aria-hidden="true"/);
  assert.match(html, /class="skip-link" href="#main-content"/);
  assert.match(html, /<main id="main-content">/);
  assert.match(css, /\.reading-progress span/);
  assert.match(css, /\.skip-link:focus/);
});

test("enhancements respect reduced motion and avoid a pointer dependency", () => {
  assert.match(css, /@media \(prefers-reduced-motion: reduce\)/);
  assert.match(js, /prefers-reduced-motion/);
  assert.match(js, /pointer: fine/);
  assert.match(js, /requestAnimationFrame/);
});
