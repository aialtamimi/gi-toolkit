// Router, home, search, favorites, settings (SPEC.md B1.3, B1.6).
import { CATEGORIES, CALCULATORS, CARDS, EMERGENCIES, EMERGENCY_INDEX, REDIRECTS, findItem, hrefFor, itemsInCategory, search, searchHref } from "./registry.js";
import { renderCard, renderEmergency } from "./pages.js";
import { renderCalculator, h } from "./engine.js";
import { store } from "./storage.js";
import { APP_VERSION, DESIGNER } from "./version.js";
import { initMenu } from "./menu.js";

export const REFERENCE_LINE = "All formulas, cutoffs and recommendations are based on published guidelines and original papers. Each calculator lists its sources.";

const main = document.getElementById("main");
const titleEl = document.getElementById("page-title");
const backBtn = document.getElementById("back-btn");
const pageHead = document.getElementById("page-head");
const header = document.getElementById("app-header");

// ---------- theme ----------

// Status bar colour follows the header: white in light mode, deep indigo in dark mode.
export const STATUS_BAR = { light: "#ffffff", dark: "#1e1b4b" };
const darkQuery = window.matchMedia ? window.matchMedia("(prefers-color-scheme: dark)") : null;

function applyTheme() {
  const theme = store.theme();
  document.documentElement.dataset.theme = theme;
  const dark = theme === "dark" || (theme === "system" && darkQuery && darkQuery.matches);
  document.querySelectorAll('meta[name="theme-color"]').forEach(m => m.setAttribute("content", STATUS_BAR[dark ? "dark" : "light"]));
}
if (darkQuery && darkQuery.addEventListener) darkQuery.addEventListener("change", applyTheme);

// Home shows the large wordmark and no page title; inner pages show "‹ Back" and the page title in large text
// under the header (emergency titles in red).
function setTitle(t, inner, { emergency = false } = {}) {
  document.body.dataset.route = inner ? "inner" : "home";
  pageHead.hidden = !inner;
  titleEl.textContent = inner ? t : "";
  titleEl.classList.toggle("em-title", emergency);
  document.title = inner ? `${t} · GI Toolkit` : "GI Toolkit";
}

function appFooter() {
  return h("footer", { class: "app-footer" },
    h("p", {}, `GI Toolkit v${APP_VERSION}`),
    h("p", { class: "designer" }, DESIGNER),
    h("p", {}, h("a", { href: "#/about" }, "About"), " · ", h("a", { href: "#/settings" }, "Settings")));
}

function itemLink(item, href) {
  const isEm = item.id.startsWith("em_");
  const fav = store.isFavorite(item.id);
  return h("li", {}, h("a", { class: "item-link", href: href || hrefFor(item.id) },
    isEm ? h("span", { class: "em-label" }, "Emergency") : null,
    h("span", { class: "item-name" }, item.name),
    item.short && item.short !== item.name ? h("span", { class: "item-short" }, item.short) : null,
    fav ? h("span", { class: "star", role: "img", "aria-label": "Favorite" }, "★") : null));
}

function itemList(items, hrefOf) {
  return h("ul", { class: "item-list" }, items.map(item => itemLink(item, hrefOf && hrefOf(item))));
}

// ---------- screens ----------

function home() {
  setTitle("GI Toolkit", false);
  const results = h("div", { class: "search-results", "aria-live": "polite" });
  const input = h("input", { type: "search", id: "search", class: "search", placeholder: "Search calculators, aliases…",
    "aria-label": "Search", autocomplete: "off", autocapitalize: "off", spellcheck: "false",
    oninput: () => showResults() });
  function showResults() {
    const q = input.value.trim();
    results.replaceChildren();
    sections.hidden = !!q;
    if (!q) return;
    const found = search(q);
    results.append(found.length ? itemList(found, item => searchHref(item, q)) : h("p", { class: "muted" }, "No match."));
  }

  const favs = store.favorites().map(findItem).filter(Boolean);
  const recent = store.recent().map(findItem).filter(Boolean);
  const tiles = h("div", { class: "tiles" }, CATEGORIES.map(c => {
    const n = c.id === "emergencies" ? EMERGENCY_INDEX.filter(e => findItem(e.id)).length : itemsInCategory(c.id).length;
    return h("a", { class: "tile" + (c.emergency ? " tile-emergency" : ""), href: `#/category/${c.id}` },
      h("span", { class: "tile-name" }, c.name),
      h("span", { class: "tile-count" }, n ? `${n} item${n === 1 ? "" : "s"}` : "Coming in a later update"));
  }));
  const sections = h("div", {},
    h("h2", {}, "Categories"), tiles,
    favs.length ? [h("h2", {}, "Favorites"), itemList(favs)] : null,
    recent.length ? [h("h2", {}, "Recent"), itemList(recent)] : null);
  main.replaceChildren(h("div", { class: "home-art", "aria-hidden": "true" }),
    h("div", { class: "home" }, h("h1", { class: "sr-only" }, "GI Toolkit"), h("div", { class: "search-wrap" }, input), results, sections), appFooter());
}

function category(id) {
  const cat = CATEGORIES.find(c => c.id === id);
  if (!cat) return notFound();
  setTitle(cat.name, true);
  let body;
  if (id === "emergencies") {
    body = h("ol", { class: "item-list emergency-index" }, EMERGENCY_INDEX.map(e => {
      const page = findItem(e.id);
      return h("li", {}, page
        ? h("a", { class: "item-link", href: hrefFor(e.id) }, h("span", { class: "em-label" }, "Emergency"), h("span", { class: "item-name" }, e.name))
        : h("span", { class: "item-link disabled" }, h("span", { class: "em-label" }, "Emergency"), h("span", { class: "item-name" }, e.name), h("span", { class: "item-short" }, "Coming in a later update")));
    }));
  } else {
    const items = itemsInCategory(id);
    body = items.length ? itemList(items) : h("p", { class: "muted" }, "Coming in a later update");
  }
  main.replaceChildren(h("div", { class: "page" }, body), appFooter());
}

// Page header with title, one-line use and favorite toggle, shared by calculators, cards and emergencies.
function itemPage(def, render) {
  const id = def.id;
  const isEm = id.startsWith("em_");
  setTitle(def.name, true, { emergency: isEm });
  store.addRecent(id);
  // The visible text is the accessible name; aria-pressed carries the on/off state.
  const favBtn = h("button", { type: "button", class: "fav-btn", "aria-pressed": String(store.isFavorite(id)), onclick: () => {
      const on = store.toggleFavorite(id);
      favBtn.setAttribute("aria-pressed", String(on));
      favBtn.replaceChildren((on ? "★ Favorite" : "☆ Favorite"));
    } }, store.isFavorite(id) ? "★ Favorite" : "☆ Favorite");
  const root = h("div", { class: isEm ? "emergency" : "calc" });
  // The name is the large page title under the header; here: emergency label, one-line use and the favorite toggle.
  const top = h("div", { class: "calc-header" },
    h("div", {}, isEm ? h("span", { class: "em-label" }, "Emergency") : null,
      def.use && !(def.kind === "card" && !def.inputs) ? h("p", { class: "use" }, def.use) : null), favBtn);  // table cards show their clinical use below the table
  main.replaceChildren(h("div", { class: "page item-page" }, top, root), appFooter());
  render(root);
}

function calc(id) {
  // Old calculator ids (for example baveno7) open their replacement.
  if (REDIRECTS.some(r => r.id === id && r.redirect.calc)) { location.replace(hrefFor(id)); return; }
  const def = CALCULATORS.find(c => c.id === id);
  if (!def) return notFound();
  itemPage(def, root => renderCalculator(root, def, { onReset: () => calc(id) }));
}

function card(id) {
  const def = CARDS.find(c => c.id === id);
  if (!def) return notFound();
  itemPage(def, root => renderCard(root, def, { onReset: () => card(id) }));
}

// `entry` opens an algorithm page with answers already chosen (for example em_ugib/variceal).
function emergency(id, entry) {
  const redirect = REDIRECTS.find(r => r.id === id);
  if (redirect) { location.replace(hrefFor(id)); return; }
  const page = EMERGENCIES.find(c => c.id === id);
  if (!page) return notFound();
  if (entry && !(page.entries && page.entries[entry])) return notFound();
  itemPage(page, root => renderEmergency(root, page, { entry }));
}

function about() {
  setTitle("About", true);
  main.replaceChildren(h("div", { class: "page prose" },
    h("h2", {}, "Version"),
    h("p", {}, `GI Toolkit v${APP_VERSION}`),
    h("p", { class: "designer" }, DESIGNER),
    h("p", {}, REFERENCE_LINE),
    h("h2", {}, "Privacy"),
    h("p", {}, "No patient data is stored or sent anywhere. The app makes no network calls while you use it and has no analytics or trackers. Only favorites, recent items, unit choices and theme are kept on this device.")
  ), appFooter());
}

function radioGroup(name, options, current, onchange) {
  return h("div", { class: "radio-group", role: "radiogroup", "aria-labelledby": `${name}-h` },
    options.map(([v, text, attrs]) => h("label", { class: "radio-label" },
      h("input", { type: "radio", name, value: v, checked: current === v, onchange: () => onchange(v) }),
      h("span", { class: "radio-text", ...(attrs || {}) }, text))));
}

function settings() {
  setTitle("Settings", true);
  const msg = h("p", { class: "muted", "aria-live": "polite" });
  const unitGroup = radioGroup("units",
    [["si", "SI (µmol/L, g/L, mmol/L)"], ["conv", "Conventional (mg/dL, g/dL)"]], store.defaultUnits(),
    v => { store.setDefaultUnits(v); store.clearFieldUnits(); msg.textContent = "Saved. Per-field unit choices were reset to this default."; });
  const themeGroup = radioGroup("theme",
    [["light", "Light"], ["dark", "Dark"], ["system", "Same as device"]], store.theme(),
    v => { store.setTheme(v); applyTheme(); });
  main.replaceChildren(h("div", { class: "page prose" },
    h("h2", { id: "theme-h" }, "Theme"),
    themeGroup,
    h("h2", { id: "units-h" }, "Default units"),
    h("p", {}, "Saudi laboratories report SI units, so SI is the default. Each lab field also has its own toggle, which is remembered."),
    unitGroup, msg
  ), appFooter());
}

// Favorites and Recent pages (opened from the menu); the home screen lists them too.
function savedList(title, ids, empty) {
  setTitle(title, true);
  const items = ids.map(findItem).filter(Boolean);
  main.replaceChildren(h("div", { class: "page" }, items.length ? itemList(items) : h("p", { class: "muted" }, empty)), appFooter());
}
const favorites = () => savedList("Favorites", store.favorites(), "No favorites yet. Tap ☆ Favorite on any calculator, card or emergency page.");
const recent = () => savedList("Recent", store.recent(), "Nothing opened yet.");

function notFound() {
  setTitle("Not found", true);
  main.replaceChildren(h("div", { class: "page" }, h("p", {}, "This page does not exist."), h("a", { href: "#/" }, "Go home")), appFooter());
}

// ---------- router ----------

function route() {
  const parts = (location.hash.replace(/^#\/?/, "") || "").split("/").filter(Boolean);
  window.scrollTo(0, 0);
  if (parts.length === 0) return home();
  if (parts[0] === "calc" && parts[1]) return calc(parts[1]);
  if (parts[0] === "category" && parts[1]) return category(parts[1]);
  if (parts[0] === "about") return about();
  if (parts[0] === "settings") return settings();
  if (parts[0] === "favorites") return favorites();
  if (parts[0] === "recent") return recent();
  if (parts[0] === "card" && parts[1]) return card(parts[1]);
  if (parts[0] === "emergency" && parts[1]) return emergency(parts[1], parts[2]);
  return notFound();
}

backBtn.addEventListener("click", () => {
  if (history.length > 1) history.back(); else location.hash = "#/";
});
const menu = initMenu({ button: document.getElementById("menu-btn"), onTheme: applyTheme, inertTargets: [header, pageHead, main] });
window.addEventListener("hashchange", () => { if (menu.isOpen()) menu.close({ restoreFocus: false }); route(); });

// ---------- service worker and update prompt ----------

let updateRequested = false;

function showUpdate(reg) {
  if (document.getElementById("update-banner")) return;
  const b = h("button", { type: "button", id: "update-banner", class: "update-banner", onclick: () => {
    updateRequested = true;
    if (reg.waiting) reg.waiting.postMessage({ type: "SKIP_WAITING" });
    else location.reload();
  } }, "Update available, tap to refresh");
  document.body.append(b);
}

if ("serviceWorker" in navigator && location.protocol !== "file:") {
  let refreshing = false;
  navigator.serviceWorker.addEventListener("controllerchange", () => {
    // Reload only when the user tapped "Update available"; the first install also fires this event.
    if (refreshing || !updateRequested) return;
    refreshing = true;
    location.reload();
  });
  navigator.serviceWorker.register("./sw.js").then(reg => {
    if (reg.waiting && navigator.serviceWorker.controller) showUpdate(reg);
    reg.addEventListener("updatefound", () => {
      const nw = reg.installing;
      if (!nw) return;
      nw.addEventListener("statechange", () => {
        if (nw.state === "installed" && navigator.serviceWorker.controller) showUpdate(reg);
      });
    });
  }).catch(() => {});
}

applyTheme();
route();
