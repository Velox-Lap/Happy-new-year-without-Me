import test from "node:test";
import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import { resolve } from "node:path";

const html = readFileSync(resolve("index.html"), "utf8");
const css = readFileSync(resolve("css/greeting-visual.css"), "utf8");
const imagePath = resolve("assets/new-year-2027-greeting.svg");

test("the editorial hero uses the dedicated greeting visual asset", () => {
  assert.match(html, /href="\.\/css\/greeting-visual\.css"/);
  assert.match(html, /class="hero-composition"/);
  assert.match(html, /<figure class="hero-visual reveal"/);
  assert.match(html, /src="\.\/assets\/new-year-2027-greeting\.svg"/);
  assert.match(html, /fetchpriority="high"/);
  assert.match(html, /width="1200"[\s\S]*height="675"/);
  assert.equal(existsSync(imagePath), true, "Greeting poster asset must exist");
});

test("the surprise sequence can unseal the same greeting without extra JavaScript", () => {
  assert.match(html, /<details class="greeting-reveal">/);
  assert.match(html, /GREETING_2027\.SVG/);
  assert.match(html, /UNSEAL THE PERSONAL GREETING/);
  assert.match(html, /loading="lazy"/);
  assert.match(css, /\.greeting-reveal\[open\]/);
});

test("the visual layer is responsive and respects reduced motion", () => {
  assert.match(css, /@media \(max-width: 900px\)/);
  assert.match(css, /@media \(max-width: 540px\)/);
  assert.match(css, /@media \(prefers-reduced-motion: reduce\)/);
  assert.match(css, /greeting-sweep/);
});
