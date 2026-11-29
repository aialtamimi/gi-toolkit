// Slide-in menu from the right (SPEC.md B1.6): navigation, share, theme and About.
// Accessible: a modal dialog with a focus trap; closes with the X button, a tap outside or Escape.
import { CATEGORIES } from "./registry.js";
import { h } from "./engine.js";
import { store } from "./storage.js";
import { APP_VERSION, DESIGNER } from "./version.js";

export const SHARE_TITLE = "GI Toolkit";
export const SHARE_TEXT = "GI calculators and emergency reference for gastroenterology clinicians.";
export const THEMES = [["light", "Light"], ["dark", "Dark"], ["system", "System"]];

// The app link to share: the app's root, without the current page.
export const appLink = loc => `${loc.origin}${loc.pathname.replace(/index\.html$/, "")}`;

export function initMenu({ button, onTheme, inertTargets }) {
  const status = h("p", { class: "menu-status", role: "status", "aria-live": "polite" });
  const link = (href, text, cls) => h("li", {}, h("a", { class: "menu-link" + (cls ? ` ${cls}` : ""), href, "data-href": href }, text));

  const share = h("button", { type: "button", class: "menu-link menu-button", onclick: async () => {
    const url = appLink(location);
    status.textContent = "";
    try {
      if (navigator.share) { await navigator.share({ title: SHARE_TITLE, text: SHARE_TEXT, url }); return; }
      await navigator.clipboard.writeText(url);
      status.textContent = "Link copied.";
    } catch (e) {
      if (e && e.name === "AbortError") return;   // the user closed the share sheet
      status.textContent = `Share this link: ${url}`;
    }
  } }, "Share the app");

  const themeGroup = h("div", { class: "menu-theme", role: "radiogroup", "aria-labelledby": "menu-theme-h" },
    THEMES.map(([v, text]) => h("label", { class: "theme-option" },
      h("input", { type: "radio", name: "menu-theme", value: v, checked: store.theme() === v,
        onchange: () => { store.setTheme(v); onTheme(); } }),
      h("span", {}, text))));

  const closeBtn = h("button", { type: "button", class: "menu-close", "aria-label": "Close menu", onclick: () => close() },
    h("span", { "aria-hidden": "true" }, "×"));

  const panel = h("div", { id: "menu", class: "menu", role: "dialog", "aria-modal": "true", "aria-labelledby": "menu-title" },
    h("div", { class: "menu-top" }, h("h2", { id: "menu-title", class: "menu-title" }, "Menu"), closeBtn),
    h("nav", { "aria-label": "Main" },
      h("ul", { class: "menu-list" }, link("#/", "Home")),
      h("h3", { class: "menu-heading", id: "menu-cat-h" }, "Categories"),
      h("ul", { class: "menu-list", "aria-labelledby": "menu-cat-h" },
        CATEGORIES.filter(c => !c.emergency).map(c => link(`#/category/${c.id}`, c.name))),
      h("ul", { class: "menu-list menu-list-sep" },
        link("#/category/emergencies", "Emergencies", "menu-emergency"),
        link("#/favorites", "Favorites"),
        link("#/recent", "Recent"),
        h("li", {}, share))),
    status,
    h("h3", { class: "menu-heading", id: "menu-theme-h" }, "Appearance"),
    themeGroup,
    h("a", { class: "menu-about", href: "#/about", "data-href": "#/about" },
      h("span", { class: "menu-about-title" }, "About"),
      h("span", { class: "menu-about-line" }, `GI Toolkit v${APP_VERSION}`),
      h("span", { class: "menu-about-line" }, DESIGNER)));

  const backdrop = h("div", { class: "menu-backdrop", onclick: () => close() });
  const layer = h("div", { class: "menu-layer", hidden: true }, backdrop, panel);
  document.body.append(layer);

  const focusables = () => [...panel.querySelectorAll("a[href], button, input[type=radio]:checked")]
    .filter(el => !el.disabled && el.offsetParent !== null);

  function onKey(e) {
    if (e.key === "Escape") { e.preventDefault(); close(); return; }
    if (e.key !== "Tab") return;
    const f = focusables();
    if (!f.length) return;
    const first = f[0], last = f[f.length - 1];
    if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
    else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
  }

  function markCurrent() {
    const here = location.hash || "#/";
    panel.querySelectorAll("[data-href]").forEach(a => {
      if (a.dataset.href === here || (a.dataset.href === "#/" && here === "#")) a.setAttribute("aria-current", "page");
      else a.removeAttribute("aria-current");
    });
    panel.querySelectorAll("input[name='menu-theme']").forEach(i => { i.checked = i.value === store.theme(); });
  }

  function open() {
    markCurrent();
    status.textContent = "";
    layer.hidden = false;
    for (const el of inertTargets) el.inert = true;
    document.body.classList.add("menu-open");
    button.setAttribute("aria-expanded", "true");
    requestAnimationFrame(() => { layer.classList.add("open"); closeBtn.focus(); });
    document.addEventListener("keydown", onKey);
  }

  function close({ restoreFocus = true } = {}) {
    if (layer.hidden) return;
    layer.classList.remove("open");
    document.removeEventListener("keydown", onKey);
    for (const el of inertTargets) el.inert = false;
    document.body.classList.remove("menu-open");
    button.setAttribute("aria-expanded", "false");
    const done = () => { layer.hidden = true; };
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) done(); else setTimeout(done, 220);
    if (restoreFocus) button.focus();
  }

  // Following a link closes the menu; the page itself changes through the hash router.
  panel.addEventListener("click", e => { if (e.target.closest("a[href]")) close({ restoreFocus: false }); });
  button.addEventListener("click", () => (layer.hidden ? open() : close()));
  return { open, close, isOpen: () => !layer.hidden };
}
