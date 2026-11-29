// SPEC.md B11 classification images and diagrams: list matches SPEC, files exist with the stated size,
// every image has alt text, thumbnails map to real options and rows, offline precache, self-contained SVGs.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync, statSync, existsSync, readdirSync } from "node:fs";
import { GALLERIES } from "../content/images.js";
import { findItem, CARDS } from "../js/registry.js";

const ROOT = new URL("..", import.meta.url);
const read = f => readFileSync(new URL(f, ROOT));
const SPEC = read("SPEC.md").toString("utf8");
const sw = read("sw.js").toString("utf8");
const B11 = SPEC.slice(SPEC.indexOf("## Part B11"));
const specRows = B11.slice(B11.indexOf("### B11.2")).split("\n").filter(l => /^\| [a-z_]+ \|/.test(l) && !l.startsWith("| Item"))
  .map(l => l.trim().replace(/^\||\|$/g, "").split("|").map(c => c.trim()));
const all = Object.entries(GALLERIES).flatMap(([id, g]) => g.items.map(it => ({ id, g, it })));

// Intrinsic size of a WebP (VP8, VP8L or VP8X) or an SVG viewBox.
function size(file) {
  const b = read(file);
  if (file.endsWith(".svg")) {
    const m = b.toString("utf8").match(/viewBox="0 0 (\d+) (\d+)"/);
    return [Number(m[1]), Number(m[2])];
  }
  assert.equal(b.toString("ascii", 0, 4), "RIFF", file);
  assert.equal(b.toString("ascii", 8, 12), "WEBP", file);
  const kind = b.toString("ascii", 12, 16);
  if (kind === "VP8 ") return [b.readUInt16LE(26) & 0x3fff, b.readUInt16LE(28) & 0x3fff];
  if (kind === "VP8L") { const v = b.readUInt32LE(21); return [(v & 0x3fff) + 1, ((v >> 14) & 0x3fff) + 1]; }
  if (kind === "VP8X") return [1 + b.readUIntLE(24, 3), 1 + b.readUIntLE(27, 3)];
  throw new Error(`${file}: unknown WebP chunk ${kind}`);
}

test("the B11.2 table in SPEC.md lists exactly the images in content/images.js, in order", () => {
  assert.equal(specRows.length, all.length);
  all.forEach(({ id, it }, i) => assert.deepEqual(specRows[i], [id, it.key, it.src, it.caption, it.alt], `row ${i + 1}`));
});

test("every set belongs to a calculator or card in the registry", () => {
  for (const id of Object.keys(GALLERIES)) assert.ok(findItem(id), `${id} is not a registered item`);
  for (const [id, g] of Object.entries(GALLERIES)) {
    assert.ok(["Endoscopic images", "Endoscopic image", "Images", "Diagram"].includes(g.title), `${id} title`);
    assert.ok(g.items.length >= 1);
    assert.equal(new Set(g.items.map(i => i.key)).size, g.items.length, `${id} keys are unique`);
  }
});

test("every image exists, has the stated size, is within the size limit and is precached", () => {
  for (const { it } of all) {
    assert.ok(existsSync(new URL(it.src, ROOT)), it.src);
    assert.deepEqual(size(it.src), [it.w, it.h], `${it.src} width and height`);
    const kb = statSync(new URL(it.src, ROOT)).size / 1024;
    if (it.src.endsWith(".webp")) { assert.ok(kb < 60, `${it.src} is ${kb.toFixed(1)} KB`); assert.ok(it.w <= 640, `${it.src} wider than 640 px`); }
    else assert.ok(kb < 80, `${it.src} is ${kb.toFixed(1)} KB`);
    assert.ok(sw.includes(`"./${it.src}"`), `${it.src} not precached`);
  }
  for (const f of ["js/gallery.js", "content/images.js"]) assert.ok(sw.includes(`"./${f}"`), `${f} not precached`);
});

test("no image file is left unused", () => {
  const used = new Set(all.map(({ it }) => it.src));
  for (const dir of ["img/diagrams"].concat(readdirSync(new URL("img/photos", ROOT)).map(d => `img/photos/${d}`))) {
    for (const f of readdirSync(new URL(dir, ROOT))) assert.ok(used.has(`${dir}/${f}`), `${dir}/${f} is not in content/images.js`);
  }
});

test("every image has a caption and descriptive alt text", () => {
  for (const { it } of all) {
    assert.ok(it.caption && it.caption.length >= 6, `${it.src} caption`);
    assert.ok(it.alt && it.alt.length >= 30 && it.alt.endsWith("."), `${it.src} alt text`);
    assert.notEqual(it.alt, it.caption);
  }
});

test("input sets cover every option: Forrest class, Mayo endoscopic subscore and Rutgeerts score", () => {
  const expect = { forrest: "cls", mayo_uc: "endo", rutgeerts: "score" };
  for (const [id, g] of Object.entries(GALLERIES)) if (g.input) assert.equal(expect[id], g.input, `${id} input`);
  for (const [id, inputId] of Object.entries(expect)) {
    const inp = findItem(id).inputs.find(i => i.id === inputId);
    assert.deepEqual(GALLERIES[id].items.map(it => it.key), inp.options.map(o => String(o.value)), `${id} options`);
  }
});

test("table-card images match a row of the card table (first cell)", () => {
  const extras = { paris: ["0-IIa+Is"] };            // gallery-only: second mixed example
  for (const [id, g] of Object.entries(GALLERIES)) {
    const card = CARDS.find(c => c.id === id);
    if (g.input || !card || card.inputs || g.items.length === 1) continue;
    const firsts = card.table.rows.map(r => String(r[0]));
    for (const it of g.items) if (!(extras[id] || []).includes(it.key)) assert.ok(firsts.includes(it.key), `${id}: no table row "${it.key}"`);
  }
  // Every row of these cards has its image (Zargar 4, perforation, has none).
  for (const id of ["la_grade", "hill", "jnet", "nice"]) {
    const keys = GALLERIES[id].items.map(it => it.key);
    for (const r of CARDS.find(c => c.id === id).table.rows) assert.ok(keys.includes(String(r[0])), `${id} row ${r[0]}`);
  }
});

test("diagrams are self-contained SVGs with a title, description and the schematic note", () => {
  for (const { it } of all.filter(x => x.it.src.endsWith(".svg"))) {
    const svg = read(it.src).toString("utf8");
    assert.match(svg, /^<svg xmlns="http:\/\/www\.w3\.org\/2000\/svg" viewBox="0 0 640 \d+" role="img"/, it.src);
    assert.match(svg, /<title id="t">[^<]+<\/title><desc id="d">[^<]+<\/desc>/, `${it.src} title and desc`);
    assert.ok(svg.includes("Schematic, not to scale."), `${it.src} schematic note`);
    assert.ok(!/<image|href=|<script|@import|url\(http|on[a-z]+=/i.test(svg), `${it.src} must not load or run anything`);
    assert.ok(!/\b(oesophag|tumour|haemorrh|coeliac|colour|centre)/i.test(svg), `${it.src} uses US spelling like the rest of the app`);
  }
});

test("the engine and card renderer use the gallery: thumbnails, selected figure and section above the references", () => {
  const engine = read("js/engine.js").toString("utf8");
  const pages = read("js/pages.js").toString("utf8");
  assert.match(engine, /optionImage\(def\.id, inp\.id, o\.value\)/);
  assert.match(engine, /renderGallery\(def\.id, \{ open: !opts\.embedded \}\)/);
  assert.match(engine, /if \(opts\.figure\) card\.append\(opts\.figure\);/);
  assert.match(pages, /rowImage\(card\.id, card\.table\.rows\[i\]\)/);
  assert.match(pages, /renderGallery\(card\.id, \{ open: !opts\.embedded \}\),\s*h\("h3", \{\}, "Source"\)/);
  const gallery = read("js/gallery.js").toString("utf8");
  assert.match(gallery, /showModal\(\)/);
  assert.match(gallery, /"aria-label": "Close"/);
  assert.match(gallery, /alt: it\.alt/);
});
