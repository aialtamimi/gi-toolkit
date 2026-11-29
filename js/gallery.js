// Classification images and diagrams (SPEC.md B11): option thumbnails, the figure for the selected
// grade, a gallery section on each item page and a full-screen viewer with zoom.
import { h } from "./engine.js";
import { GALLERIES } from "../content/images.js";

export const galleryFor = id => GALLERIES[id] || null;

// Image for a radio option of the gallery's input (for example Forrest class "Ia" or Mayo endoscopy 2).
export function optionImage(defId, inputId, value) {
  const g = GALLERIES[defId];
  if (!g || g.input !== inputId) return null;
  return g.items.find(it => it.key === String(value)) || null;
}

// Image for the selected table row of a card (matched on the first cell).
export function rowImage(defId, row) {
  const g = GALLERIES[defId];
  if (!g || g.input || !row) return null;
  return g.items.find(it => it.key === String(row[0])) || null;
}

function img(it, cls, extra = {}) {
  return h("img", { class: cls, src: it.src, alt: it.alt, width: it.w, height: it.h, loading: "lazy", decoding: "async", ...extra });
}

// Large figure for the selected grade; tap to open the viewer at that image.
export function selectedFigure(defId, it) {
  const g = GALLERIES[defId];
  const i = g.items.indexOf(it);
  return h("figure", { class: "result-figure" },
    h("button", { type: "button", class: "fig-btn", "aria-label": `Enlarge: ${it.caption}`, onclick: () => openViewer(g, i) }, img(it, "fig-img")),
    h("figcaption", {}, it.caption));
}

// Collapsible gallery section. opts.open: start expanded (item pages); closed when embedded in an emergency page.
export function renderGallery(defId, opts = {}) {
  const g = GALLERIES[defId];
  if (!g) return null;
  const single = g.items.length === 1;
  const body = single
    ? h("button", { type: "button", class: "gallery-single", "aria-label": `Enlarge: ${g.items[0].caption}`, onclick: () => openViewer(g, 0) },
        img(g.items[0], "gallery-full"), h("span", { class: "gallery-cap" }, g.items[0].caption))
    : h("ul", { class: "gallery-grid" }, g.items.map((it, i) => h("li", {},
        h("button", { type: "button", class: "gallery-tile", "aria-label": `Enlarge: ${it.caption}`, onclick: () => openViewer(g, i) },
          img(it, "gallery-thumb"), h("span", { class: "gallery-cap" }, it.caption)))));
  // One shape for every tile of a set (the average aspect ratio), so captions line up. Set through the
  // CSS object model: the Content Security Policy blocks inline style attributes.
  if (!single) body.style.setProperty("--ar", (g.items.reduce((s, it) => s + it.w / it.h, 0) / g.items.length).toFixed(3));
  return h("details", { class: "gallery", open: opts.open ? true : null },
    h("summary", {}, g.title, single ? null : h("span", { class: "gallery-count" }, ` (${g.items.length})`)),
    body,
    h("p", { class: "gallery-hint muted" }, single ? "Tap to enlarge; tap again to zoom." : "Tap an image to enlarge."));
}

// ---------- full-screen viewer ----------
let viewer = null;

function openViewer(g, start) {
  if (viewer) viewer.remove();
  let i = start;
  const pic = h("img", { class: "viewer-img", alt: "" });
  const cap = h("p", { class: "viewer-cap", "aria-live": "polite" });
  const count = h("span", { class: "viewer-count" });
  const stage = h("div", { class: "viewer-stage" }, pic);
  const many = g.items.length > 1;
  const prev = many ? h("button", { type: "button", class: "viewer-nav prev", "aria-label": "Previous image", onclick: () => show(i - 1) }, "‹") : null;
  const next = many ? h("button", { type: "button", class: "viewer-nav next", "aria-label": "Next image", onclick: () => show(i + 1) }, "›") : null;
  const close = h("button", { type: "button", class: "viewer-close", "aria-label": "Close", onclick: () => dlg.close() }, "×");
  const dlg = h("dialog", { class: "viewer", "aria-label": g.title },
    h("div", { class: "viewer-top" }, count, close), stage, h("div", { class: "viewer-bottom" }, prev, cap, next));
  function show(n) {
    i = (n + g.items.length) % g.items.length;
    const it = g.items[i];
    stage.classList.remove("zoomed");
    pic.src = it.src; pic.alt = it.alt; pic.width = it.w; pic.height = it.h;
    cap.textContent = it.caption;
    count.textContent = many ? `${i + 1} of ${g.items.length}` : "";
  }
  // Tap the image to switch between fit-to-screen and full size (scroll to pan).
  pic.addEventListener("click", () => stage.classList.toggle("zoomed"));
  // Swipe left or right to change image when not zoomed.
  let x0 = null;
  stage.addEventListener("touchstart", e => { x0 = e.touches.length === 1 ? e.touches[0].clientX : null; }, { passive: true });
  stage.addEventListener("touchend", e => {
    if (x0 === null || !many || stage.classList.contains("zoomed")) return;
    const dx = e.changedTouches[0].clientX - x0;
    if (Math.abs(dx) > 50) show(i + (dx < 0 ? 1 : -1));
    x0 = null;
  });
  dlg.addEventListener("keydown", e => {
    if (many && e.key === "ArrowRight") show(i + 1);
    if (many && e.key === "ArrowLeft") show(i - 1);
  });
  dlg.addEventListener("click", e => { if (e.target === dlg) dlg.close(); });
  dlg.addEventListener("close", () => { dlg.remove(); if (viewer === dlg) viewer = null; });
  document.body.append(dlg);
  viewer = dlg;
  show(i);
  dlg.showModal();
  close.focus();
}
