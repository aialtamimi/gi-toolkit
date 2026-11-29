// Brand and header (SPEC.md B1.6 to B1.8): wordmark, menu button, slide-in menu, self-hosted wordmark font,
// violet accent decorative only, focus rings indigo, status bar colours.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync, statSync } from "node:fs";

const ROOT = new URL("..", import.meta.url);
const read = p => readFileSync(new URL(p, ROOT), "utf8");
const css = read("css/app.css");
const html = read("index.html");
const app = read("js/app.js");
const menu = read("js/menu.js");
const block = re => Object.fromEntries([...css.match(re)[1].matchAll(/--([\w-]+):\s*([^;]+);/g)].map(m => [m[1], m[2].trim()]));
const LIGHT = block(/:root \{([^}]*)\}/);
const DARK = block(/:root\[data-theme="dark"\] \{([^}]*)\}/);
const rule = sel => (css.match(new RegExp(`(?:^|\\n)${sel.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")} \\{([^}]*)\\}`)) || [])[1] || "";

test("header: wordmark GI TOOLKIT on the left links home; three-line menu button on the right", () => {
  assert.match(html, /<a class="wordmark" href="#\/" aria-label="GI Toolkit, home"><span class="wm-gi"[^>]*>GI<\/span><span class="wm-toolkit"[^>]*>TOOLKIT<\/span><\/a>/);
  assert.match(html, /<button type="button" id="menu-btn" class="menu-btn" aria-label="Open menu" aria-haspopup="dialog" aria-expanded="false" aria-controls="menu">/);
  assert.match(html, /<path d="M4 7h16M4 12h16M4 17h16"/, "three lines");
  assert.match(rule(".menu-btn"), /width: var\(--tap\); height: var\(--tap\);/);
  assert.equal(css.match(/--tap: (\d+)px/)[1], "44");
  assert.ok(!/class="home-btn"|class="back-btn"/.test(html), "no coloured header bar buttons");
});

test("wordmark: GI deep indigo extra bold, TOOLKIT indigo semibold; about 29 px on home and 20 px inside; dark mode white and light indigo", () => {
  assert.match(rule(".wm-gi"), /color: var\(--wm-gi\); font-weight: 800;/);
  assert.match(rule(".wm-toolkit"), /color: var\(--wm-toolkit\); font-weight: 600;/);
  assert.equal(LIGHT["wm-gi"], "#1e1b4b");
  assert.equal(LIGHT["wm-toolkit"], "#4f46e5");
  assert.equal(DARK["wm-gi"], "#ffffff");
  assert.equal(DARK["wm-toolkit"], "#a5b4fc");
  assert.match(rule(".wordmark"), /font-size: 20px;/);
  assert.match(css, /body\[data-route="home"\] \.wordmark \{ font-size: 29px; \}/);
  assert.match(rule(".wordmark"), /text-decoration: none;/, "no underline under the wordmark");
  assert.match(rule(".app-header"), /background: var\(--header-bg\);/);
});

test("wordmark font: Plus Jakarta Sans, self-hosted, subset, under 40 KB, with its licence; body stays the system font", () => {
  const files = ["fonts/plus-jakarta-sans-800-gitoolkit.woff2", "fonts/plus-jakarta-sans-600-gitoolkit.woff2"];
  const total = files.reduce((s, f) => s + statSync(new URL(f, ROOT)).size, 0);
  assert.ok(total < 40 * 1024, `${total} bytes`);
  for (const f of files) {
    assert.equal(readFileSync(new URL(f, ROOT)).toString("ascii", 0, 4), "wOF2", f);
    assert.ok(css.includes(`url("../${f}")`), `${f} in @font-face`);
    assert.ok(read("sw.js").includes(`"./${f}"`), `${f} precached`);
  }
  assert.match(read("fonts/OFL.txt"), /SIL Open Font License, Version 1\.1/);
  assert.match(read("fonts/OFL.txt"), /Plus Jakarta Sans Project Authors/);
  assert.match(css, /unicode-range: U\+0047, U\+0049, U\+004B, U\+004C, U\+004F, U\+0054;/);
  assert.match(rule("body"), /font-family: -apple-system, BlinkMacSystemFont/);
  assert.ok(!/fonts\.googleapis|fonts\.gstatic|https?:\/\/[^"')\s]*\.woff/.test(css + html), "no external font");
});

test("violet accent is decorative only (never text colour, outline or focus ring); focus rings are indigo", () => {
  const uses = [...css.matchAll(/([\w-]+):\s*[^;{}]*var\(--accent\)/g)].map(m => m[1]);
  assert.ok(uses.length >= 1);
  for (const prop of uses) assert.equal(prop, "background", `--accent used for ${prop}`);
  // Focus rings are the solid 3px outlines (the dashed amber outline marks a suggested answer, not focus).
  for (const m of css.matchAll(/outline: 3px solid var\(--([\w-]+)\)/g)) assert.equal(m[1], "primary", "focus ring colour");
});

test("risk colours and emergency red are unchanged by the rebrand (checked in visual_identity.test.js); emergency titles are red", () => {
  assert.match(css, /\.page-title\.em-title \{ color: var\(--emergency-text\); \}/);
  assert.match(app, /setTitle\(def\.name, true, \{ emergency: isEm \}\)/);
});

test("inner pages: ‹ Back and the page title in large text under the header", () => {
  assert.match(html, /<div class="page-head" id="page-head" hidden>\s*<button type="button" id="back-btn" class="back-link">‹ Back<\/button>\s*<h1 id="page-title" class="page-title"><\/h1>/);
  assert.match(rule(".page-title"), /font-size: 1\.7rem;/);
});

test("menu: every item, closes with X, tap outside or Escape, focus trap, dialog semantics", () => {
  for (const s of ['"Home"', '"Categories"', 'CATEGORIES.filter(c => !c.emergency)', '"Emergencies", "menu-emergency"', '"Favorites"', '"Recent"', '"Share the app"',
    '["light", "Light"], ["dark", "Dark"], ["system", "System"]', '"About"', "APP_VERSION", "DESIGNER"]) assert.ok(menu.includes(s), s);
  assert.match(menu, /role: "dialog", "aria-modal": "true", "aria-labelledby": "menu-title"/);
  assert.match(menu, /"aria-label": "Close menu"/);
  assert.match(menu, /e\.key === "Escape"/);
  assert.match(menu, /e\.key !== "Tab"/);
  assert.match(menu, /class: "menu-backdrop", onclick: \(\) => close\(\)/);
  assert.match(menu, /el\.inert = true/);
  assert.match(menu, /button\.setAttribute\("aria-expanded", "true"\)/);
  assert.match(menu, /navigator\.share\(\{ title: SHARE_TITLE, text: SHARE_TEXT, url \}\)/);
  assert.match(css, /\.menu \{[^}]*transform: translateX\(100%\);/, "slides in from the right");
  assert.match(css, /\.menu-emergency \{ color: var\(--emergency-text\); \}/);
  assert.match(app, /parts\[0\] === "favorites"/);
  assert.match(app, /parts\[0\] === "recent"/);
});

test("share link is the app root", async () => {
  const { appLink } = await import("../js/menu.js").catch(() => ({}));
  // menu.js imports browser-only modules indirectly; test the pure function by evaluating its source.
  const fn = appLink || new Function("return " + menu.match(/export const appLink = (loc => [^;]+);/)[1])();
  assert.equal(fn({ origin: "https://example.github.io", pathname: "/gi-toolkit/index.html" }), "https://example.github.io/gi-toolkit/");
  assert.equal(fn({ origin: "https://example.github.io", pathname: "/gi-toolkit/" }), "https://example.github.io/gi-toolkit/");
});

test("status bar and manifest theme colour: white, deep indigo in dark mode", () => {
  assert.match(html, /<meta name="theme-color" content="#ffffff" media="\(prefers-color-scheme: light\)">/);
  assert.match(html, /<meta name="theme-color" content="#1e1b4b" media="\(prefers-color-scheme: dark\)">/);
  assert.match(app, /export const STATUS_BAR = \{ light: "#ffffff", dark: "#1e1b4b" \};/);
  const m = JSON.parse(read("manifest.webmanifest"));
  assert.equal(m.theme_color, "#ffffff");
  assert.equal(m.background_color, "#f5f4ff");
});

test("home-screen line art is recoloured to indigo at the same faded opacity", () => {
  assert.equal(LIGHT["art-color"], "#4f46e5");
  assert.equal(LIGHT["art-opacity"], "0.07");
  assert.equal(DARK["art-opacity"], "0.09");
  assert.match(read("img/gi-tract.svg"), /stroke="#4f46e5"/);
});
