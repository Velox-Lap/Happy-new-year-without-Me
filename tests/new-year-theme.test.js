import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";

const html = readFileSync(resolve("index.html"), "utf8");
const css = readFileSync(resolve("css/new-year-2027.css"), "utf8");
const mainCss = readFileSync(resolve("css/main.css"), "utf8");
const moduleSource = readFileSync(resolve("js/new-year-theme.js"), "utf8");

test("festival enhancement is wired as a detachable module", () => {
  assert.match(html, /css\/new-year-2027\.css/);
  assert.match(html, /js\/new-year-theme\.js/);
  assert.match(html, /id="ny27-banner"/);
  assert.match(html, /id="ny27-effects"/);
  assert.match(html, /id="ny27-theme-toggle"/);
});

test("festival banner is inserted before the existing site header", () => {
  assert.ok(html.indexOf('id="ny27-banner"') < html.indexOf('class="site-header"'));
});

test("the visual effects layer cannot intercept pointer input", () => {
  assert.match(css, /#ny27-effects\s*\{[^}]*pointer-events:\s*none\s*!important/s);
  assert.match(moduleSource, /effectsCanvas\.style\.pointerEvents\s*=\s*"none"/);
  assert.match(css, /#ny27-effects\s*\{[^}]*z-index:\s*30/s);
});

test("theme preference and banner dismissal use separate local storage keys", () => {
  assert.match(moduleSource, /ny27-theme-enabled/);
  assert.match(moduleSource, /ny27-banner-dismissed/);
  assert.match(moduleSource, /localStorage\.setItem/);
  assert.match(moduleSource, /aria-pressed/);
});

test("first-visit effects are limited to three seconds and respect reduced motion", () => {
  assert.match(moduleSource, /elapsed\s*>=\s*3000/);
  assert.match(moduleSource, /prefers-reduced-motion/);
  assert.match(moduleSource, /ny27-intro-played/);
});

test("theme countdown reads the site's configured Bangkok New Year target", () => {
  assert.match(moduleSource, /SITE_CONFIG\.targetISO/);
  assert.match(moduleSource, /Date\.now\(\)/);
  assert.match(moduleSource, /remaining\s*<=\s*0/);
});


test("core reveal content has a visible no-script fallback", () => {
  assert.match(mainCss, /Motion is opt-in:[\s\S]*?\.reveal\s*\{\s*opacity:\s*1/s);
  assert.match(mainCss, /\.has-reveal-motion \.reveal:not\(\.is-visible\)/);
  const main = readFileSync(resolve("js/main.js"), "utf8");
  assert.match(main, /classList\.add\("has-reveal-motion"\)/);
});

test("theme controls retain touch-friendly minimum dimensions", () => {
  assert.match(css, /\.ny27-theme-toggle\s*\{[^}]*min-height:\s*44px/s);
  assert.match(css, /\.ny27-banner__close\s*\{[^}]*width:\s*32px/s);
});
