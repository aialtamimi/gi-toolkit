// Visual identity (SPEC.md B1.6, B1.7, B1.8): home-screen GI tract line art, "white with colour" pages,
// unchanged risk colours, WCAG AA contrast including text over the faint art, and the app icons.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync, statSync } from "node:fs";

const ROOT = new URL("..", import.meta.url);
const read = p => readFileSync(new URL(p, ROOT), "utf8");
const css = read("css/app.css");
const block = re => Object.fromEntries([...css.match(re)[1].matchAll(/--([\w-]+):\s*([^;]+);/g)].map(m => [m[1], m[2].trim()]));
const LIGHT = block(/:root \{([^}]*)\}/);
const DARK = block(/:root\[data-theme="dark"\] \{([^}]*)\}/);

function lum(hex) {
  const c = [1, 3, 5].map(i => parseInt(hex.slice(i, i + 2), 16) / 255).map(v => (v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4));
  return 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2];
}
const ratio = (a, b) => { const [x, y] = [lum(a), lum(b)].sort((p, q) => q - p); return (x + 0.05) / (y + 0.05); };
// Colour of the page where the art is drawn: art colour at the art opacity over the page background.
const blend = (fg, bg, a) => "#" + [1, 3, 5].map(i => Math.round(parseInt(fg.slice(i, i + 2), 16) * a + parseInt(bg.slice(i, i + 2), 16) * (1 - a)).toString(16).padStart(2, "0")).join("");

test("home screen line art: one original SVG, stroke-only line art, under 30 KB, cached for offline use", () => {
  const url = new URL("img/gi-tract.svg", ROOT);
  const svg = readFileSync(url, "utf8");
  assert.ok(statSync(url).size < 30 * 1024, `${statSync(url).size} bytes`);
  assert.match(svg, /^<svg xmlns="http:\/\/www\.w3\.org\/2000\/svg" viewBox="0 0 400 600"/);
  // What is drawn (everything outside the knockout masks and clip path) is strokes only: no fill, round caps.
  const drawn = svg.replace(/<defs>[\s\S]*<\/defs>/, "");
  for (const m of drawn.matchAll(/fill="([^"]+)"/g)) assert.equal(m[1], "none", "drawn elements must not be filled");
  assert.match(drawn, /stroke-linecap="round"/);
  assert.equal(new Set([...drawn.matchAll(/stroke="(#[0-9a-f]{6})"/gi)].map(m => m[1])).size, 1, "one colour");
  assert.ok(!/<image|<script|href="http|@import/i.test(svg), "self-contained");
  assert.ok(read("sw.js").includes('"./img/gi-tract.svg"'), "precached");
});

test("the line art is on the home screen only, behind the content, at 7% (light) and 9% (dark)", () => {
  const app = read("js/app.js");
  const home = app.slice(app.indexOf("function home()"), app.indexOf("function category("));
  assert.ok(home.includes('class: "home-art", "aria-hidden": "true"'));
  assert.equal(app.split("home-art").length - 1, 1, "only the home screen adds the art");
  const rule = css.match(/\.home-art \{([^}]*)\}/)[1];
  assert.match(rule, /position: fixed;/);
  assert.match(rule, /z-index: -1;/);
  assert.match(rule, /pointer-events: none;/);
  assert.match(rule, /mask: url\("\.\.\/img\/gi-tract\.svg"\) center \/ contain no-repeat;/);
  assert.match(rule, /-webkit-mask: url\("\.\.\/img\/gi-tract\.svg"\)/);
  const lo = Number(LIGHT["art-opacity"]), dk = Number(DARK["art-opacity"]);
  assert.ok(lo >= 0.06 && lo <= 0.08, `light ${lo}`);
  assert.ok(dk >= 0.08 && dk <= 0.10, `dark ${dk}`);
  assert.equal(LIGHT["art-color"], "#4f46e5", "indigo in light mode");
  assert.ok(lum(DARK["art-color"]) > 0.5, "light strokes in dark mode");
});

test("tiles, search box and lists stay solid on top of the art", () => {
  for (const sel of [".tile", ".search", ".item-list"]) {
    const rule = css.match(new RegExp(`\\${sel} \\{([^}]*)\\}`))[1];
    assert.match(rule, /background: var\(--(surface|bg)\);/, sel);
  }
  assert.equal(LIGHT.surface, "#ffffff");
  assert.equal(LIGHT.bg, "#ffffff");
});

test("text over the faint line art still meets WCAG AA 4.5:1 in both themes", () => {
  for (const [name, t] of [["light", LIGHT], ["dark", DARK]]) {
    for (const page of ["page-top", "page-bottom"]) {
      const under = blend(t["art-color"], t[page], Number(t["art-opacity"]));
      for (const fg of ["text", "muted", "primary", "emergency-text"]) {
        const r = ratio(t[fg], under);
        assert.ok(r >= 4.5, `${name}: --${fg} over the art on --${page} is ${r.toFixed(2)}:1`);
      }
    }
  }
});

test("brand colours: light indigo tint fading to white, white cards with a light indigo border, deep indigo-black dark mode", () => {
  assert.equal(LIGHT["page-top"], "#f5f4ff");
  assert.equal(LIGHT["page-bottom"], "#ffffff");
  assert.equal(LIGHT["card-border"], "#e0e7ff");
  assert.equal(LIGHT.brand, "#1e1b4b");
  assert.equal(LIGHT.primary, "#4f46e5");
  assert.equal(LIGHT.accent, "#a78bfa");
  assert.equal(DARK["page-bottom"], "#0e0c1f");
  assert.ok(lum(DARK.bg) > lum(DARK["page-bottom"]) && lum(DARK.surface) > lum(DARK["page-bottom"]), "dark cards are slightly lighter than the page");
  assert.equal(LIGHT["header-bg"], "#ffffff");
  assert.equal(DARK["header-bg"], "#1e1b4b");
  assert.match(css, /body::before \{[^}]*position: fixed;[^}]*background: linear-gradient\(180deg, var\(--page-top\) 0%, var\(--page-bottom\) 100%\);/);
});

test("risk colours (green, amber, red, neutral) and the emergency red are unchanged", () => {
  const RISK = {
    light: { "low-bg": "#e3f4e8", "low-fg": "#0c5a26", "low-bd": "#1e8a45", "int-bg": "#fff3d6", "int-fg": "#6b4300", "int-bd": "#c98a00",
      "high-bg": "#fde7e7", "high-fg": "#8a1111", "high-bd": "#c62828", "neu-bg": "#e8eef5", "neu-fg": "#1d3550", "neu-bd": "#5b7593",
      emergency: "#b71c1c", "emergency-text": "#b71c1c", "on-emergency": "#ffffff" },
    dark: { "low-bg": "#12301d", "low-fg": "#93e3ab", "low-bd": "#43b56c", "int-bg": "#362a09", "int-fg": "#ffd685", "int-bd": "#d9a21b",
      "high-bg": "#3b1515", "high-fg": "#ffb3b3", "high-bd": "#e35d5d", "neu-bg": "#1b2a3a", "neu-fg": "#c2d5ea", "neu-bd": "#7393b8",
      emergency: "#c62828", "emergency-text": "#ff9a94", "on-emergency": "#ffffff" }
  };
  for (const [k, v] of Object.entries(RISK.light)) assert.equal(LIGHT[k], v, `light --${k}`);
  for (const [k, v] of Object.entries(RISK.dark)) assert.equal(DARK[k], v, `dark --${k}`);
});

// PNG header: width, height and colour type (2 = RGB, 6 = RGBA).
function png(path) {
  const b = readFileSync(new URL(path, ROOT));
  assert.equal(b.toString("ascii", 1, 4), "PNG", path);
  return { w: b.readUInt32BE(16), h: b.readUInt32BE(20), type: b[25] };
}

test("app icons: 192, 512, maskable 512 (full bleed) and apple-touch 180 (no transparency); manifest colours", () => {
  assert.deepEqual(png("icons/icon-192.png"), { w: 192, h: 192, type: 6 });
  assert.deepEqual(png("icons/icon-512.png"), { w: 512, h: 512, type: 6 });
  assert.deepEqual(png("icons/icon-maskable-512.png"), { w: 512, h: 512, type: 2 });
  assert.deepEqual(png("icons/apple-touch-icon.png"), { w: 180, h: 180, type: 2 });
  const m = JSON.parse(read("manifest.webmanifest"));
  assert.equal(m.background_color, LIGHT["page-top"]);
  assert.equal(m.theme_color, "#ffffff");
});

