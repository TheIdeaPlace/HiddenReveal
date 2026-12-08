// RevealHidden content script.
// Defines window.ahx with toggleMarkers() and togglePanel(). Safe to inject more than once.

(() => {
  // Reuse an existing copy unless the extension was reloaded (its old context is then invalid).
  if (window.ahx && window.ahx.alive()) return;
  if (window.ahx) {
    try { window.ahx.cleanup(); } catch (e) {}
  }

  const MARK = "ahx-marker";
  const HOST_ID = "ahx-panel-host";

  const DEFAULTS = {
    ariaHidden: true,
    inert: false,
    srOnly: false,
    ariaLabel: false,
    ariaLabelledby: false,
    ariaDescribedby: false,
    ariaDescription: false,
    alt: false,
    title: false,
    other: false,
    otherAttrs: "",
    visibleOnly: true,
    skipMatching: true
  };

  // Options shown in the settings pane, in order.
  const SOURCES = [
    { key: "ariaHidden", label: "Text hidden with aria-hidden" },
    { key: "inert", label: "Text inside inert elements (visible but not reachable)" },
    { key: "srOnly", label: "Screen reader only text (clipped or moved off screen)" },
    { key: "ariaLabel", label: "aria-label", attr: "aria-label" },
    { key: "ariaLabelledby", label: "aria-labelledby (shows the text it points to)", attr: "aria-labelledby" },
    { key: "ariaDescribedby", label: "aria-describedby (shows the text it points to)", attr: "aria-describedby" },
    { key: "ariaDescription", label: "aria-description", attr: "aria-description" },
    { key: "alt", label: "alt", attr: "alt" },
    { key: "title", label: "title", attr: "title" }
  ];

  // Attributes whose value is a list of ids; their referenced text is shown instead of the ids.
  const IDREF = new Set([
    "aria-labelledby", "aria-describedby", "aria-details", "aria-controls",
    "aria-owns", "aria-errormessage", "aria-flowto", "aria-activedescendant"
  ]);

  // ---------- settings ----------

  function getSettings() {
    return new Promise((resolve) => {
      try {
        chrome.storage.sync.get(DEFAULTS, (s) => {
          resolve(chrome.runtime.lastError ? { ...DEFAULTS } : { ...DEFAULTS, ...s });
        });
      } catch (e) {
        resolve({ ...DEFAULTS });
      }
    });
  }

  function saveSettings(s) {
    try { chrome.storage.sync.set(s); } catch (e) {}
  }

  // ---------- helpers ----------

  function announce(msg) {
    let r = document.getElementById("ahx-status");
    if (!r) {
      r = document.createElement("div");
      r.id = "ahx-status";
      r.setAttribute("role", "alert");
      r.style.cssText =
        "position:fixed;bottom:0;left:0;z-index:2147483647;background:#000;color:#fff;" +
        "font:16px sans-serif;padding:.5em 1em;";
      document.body.append(r);
    }
    r.textContent = "";
    setTimeout(() => { r.textContent = msg; }, 50);
    clearTimeout(window.ahxStatusTimer);
    window.ahxStatusTimer = setTimeout(() => r.remove(), 7000);
  }

  const norm = (t) => (t || "").replace(/\s+/g, " ").trim();

  function textOf(el) {
    return norm(el.innerText || el.textContent);
  }

  function isOurs(el) {
    return !!(el.closest && (el.closest("." + MARK) || el.closest("#" + HOST_ID) || el.closest("#ahx-status")));
  }

  // Rendered at all (not display:none or visibility:hidden)?
  function rendered(el) {
    if (el.checkVisibility) return el.checkVisibility({ checkVisibilityCSS: true });
    return !!el.getClientRects().length;
  }

  // Clipped, shrunk to a pixel or moved off screen, the usual ways of hiding text visually
  // while keeping it available to screen readers.
  function visuallyHidden(el) {
    const cs = getComputedStyle(el);
    if (cs.clip === "rect(0px, 0px, 0px, 0px)" || cs.clip === "rect(1px, 1px, 1px, 1px)") return true;
    if (/inset\((50|100)%\)/.test(cs.clipPath)) return true;
    const r = el.getBoundingClientRect();
    if (r.width <= 1 && r.height <= 1 && cs.overflow !== "visible") return true;
    if (cs.position === "absolute" || cs.position === "fixed") {
      const docRight = r.right + window.scrollX;
      const docBottom = r.bottom + window.scrollY;
      const docLeft = r.left + window.scrollX;
      if (docRight < -100 || docBottom < -100 || docLeft > document.documentElement.scrollWidth + 100) return true;
    }
    if (parseFloat(cs.textIndent) < -999 && cs.overflow === "hidden") return true;
    return false;
  }

  // Actually visible on screen to a sighted user?
  function isShown(el) {
    if (el.checkVisibility) {
      if (!el.checkVisibility({ checkOpacity: true, checkVisibilityCSS: true })) return false;
    } else if (!el.getClientRects().length) {
      return false;
    }
    const r = el.getBoundingClientRect();
    if (r.width < 2 || r.height < 2) return false;
    return !visuallyHidden(el);
  }

  const VOID = new Set(["IMG", "INPUT", "BR", "HR", "AREA", "IFRAME", "VIDEO", "AUDIO", "CANVAS",
    "EMBED", "OBJECT", "TEXTAREA", "SELECT", "METER", "PROGRESS", "WBR", "SOURCE", "TRACK"]);
  const LIST_PARENT = new Set(["UL", "OL", "MENU", "DL", "TABLE", "TBODY", "THEAD", "TFOOT", "TR", "SELECT", "DATALIST"]);
  const APPEND_INSIDE = new Set(["LI", "TD", "TH", "DT", "DD", "CAPTION", "SUMMARY", "LEGEND"]);

  // Where a marker for this element can go so it renders and keeps the page structure valid.
  function anchorFor(el) {
    let a = el;
    while (a.ownerSVGElement) a = a.ownerSVGElement;
    while (a.parentElement && a.parentElement !== document.body && !rendered(a.parentElement)) a = a.parentElement;
    const tag = a.tagName;
    if (tag === "HTML" || tag === "BODY" || tag === "HEAD") return { node: document.body, how: "prepend" };
    if (tag === "OPTION" || tag === "OPTGROUP") {
      const sel = a.closest("select, datalist");
      if (sel && sel !== a) return anchorFor(sel);
    }
    if (tag === "TR") {
      const cell = a.lastElementChild;
      if (cell) return { node: cell, how: "append" };
    }
    if (["THEAD", "TBODY", "TFOOT", "COLGROUP", "COL"].includes(tag)) {
      return { node: a.closest("table") || a, how: "after" };
    }
    if (APPEND_INSIDE.has(tag)) return { node: a, how: "append" };
    if (a.parentElement && LIST_PARENT.has(a.parentElement.tagName) && !VOID.has(tag)) {
      return { node: a, how: "append" };
    }
    return { node: a, how: "after" };
  }

  function idrefText(el, attr) {
    const ids = norm(el.getAttribute(attr)).split(" ").filter(Boolean);
    const parts = ids.map((id) => {
      const n = document.getElementById(id);
      if (!n) return "";
      return textOf(n) || norm(n.getAttribute("aria-label")) || norm(n.getAttribute("alt"));
    }).filter(Boolean);
    if (parts.length) return parts.join(" ");
    return ids.length ? "points to " + ids.join(", ") + ", no text found" : "";
  }

  // ---------- markers ----------

  let lastMarkerCount = 0;

  function removeMarkers() {
    const old = document.querySelectorAll("." + MARK);
    old.forEach((n) => n.remove());
    return old.length;
  }

  // Message for removing markers, noting any the page already removed while re-rendering.
  function removedMessage(n) {
    let msg = "Removed " + n + " markers.";
    if (lastMarkerCount > n) {
      msg += " " + (lastMarkerCount - n) + " of the " + lastMarkerCount +
        " markers added had already been removed by the page updating itself.";
    }
    lastMarkerCount = 0;
    return msg;
  }

  function outermost(selector, test) {
    return [...document.body.querySelectorAll(selector)].filter((e) => {
      if (isOurs(e) || e.ownerSVGElement) return false;
      const p = e.parentElement && e.parentElement.closest(selector);
      return !p && (!test || test(e));
    });
  }

  // Outermost rendered elements whose text is visually hidden but still read by screen readers.
  function findScreenReaderOnly() {
    const found = [];
    const SKIP = new Set(["SCRIPT", "STYLE", "NOSCRIPT", "TEMPLATE"]);
    (function visit(el) {
      for (const c of el.children) {
        if (SKIP.has(c.tagName) || c.ownerSVGElement || isOurs(c)) continue;
        if (c.getAttribute("aria-hidden") === "true" || c.hasAttribute("inert")) continue;
        if (!rendered(c)) continue;
        if (visuallyHidden(c)) {
          if (textOf(c)) found.push(c);
          continue;
        }
        visit(c);
      }
    })(document.body);
    return found;
  }

  async function showMarkers(s) {
    s = s || (await getSettings());
    removeMarkers();

    const groups = new Map(); // anchor node -> { how, parts[], allShown }
    const counts = {};

    function add(el, kind, label, text, shown) {
      const { node, how } = anchorFor(el);
      let g = groups.get(node);
      if (!g) {
        g = { how, parts: [], allShown: true };
        groups.set(node, g);
      }
      g.parts.push("[" + label + "] " + text + " [/" + kind + "]");
      if (!shown) g.allShown = false;
      counts[kind] = (counts[kind] || 0) + 1;
    }

    // aria-hidden text
    if (s.ariaHidden) {
      outermost('[aria-hidden="true"]').forEach((e) => {
        let t = textOf(e);
        if (!t) t = norm(e.getAttribute("aria-label") || e.getAttribute("alt") ||
          (e.querySelector("img[alt]") && e.querySelector("img[alt]").alt));
        if (!t) return;
        const shown = isShown(e);
        if (s.visibleOnly && !shown) return;
        add(e, "hidden", shown ? "hidden" : "hidden, not displayed", t, shown);
      });
    }

    // inert content: visible but removed from the accessibility tree
    if (s.inert) {
      outermost("[inert]", (e) => !e.closest('[aria-hidden="true"]')).forEach((e) => {
        const t = textOf(e);
        if (!t) return;
        const shown = isShown(e);
        if (s.visibleOnly && !shown) return;
        add(e, "inert", shown ? "inert" : "inert, not displayed", t, shown);
      });
    }

    // Screen reader only text
    if (s.srOnly) {
      findScreenReaderOnly().forEach((e) => add(e, "screen reader only", "screen reader only", textOf(e), false));
    }

    // Attributes
    const attrs = SOURCES.filter((o) => o.attr && s[o.key]).map((o) => o.attr);
    if (s.other) {
      norm(s.otherAttrs).toLowerCase().split(/[\s,]+/).forEach((a) => {
        if (a && /^[a-z_:][-a-z0-9_:.]*$/.test(a) && !attrs.includes(a)) attrs.push(a);
      });
    }

    attrs.forEach((attr) => {
      let els;
      try {
        els = document.body.querySelectorAll("[" + CSS.escape(attr) + "]");
      } catch (e) {
        return;
      }
      els.forEach((el) => {
        if (isOurs(el)) return;
        if (el.closest('[aria-hidden="true"]') || el.closest("[inert]")) return; // not exposed anyway
        const value = IDREF.has(attr) ? idrefText(el, attr) : norm(el.getAttribute(attr));
        if (!value) return;
        const shown = isShown(el);
        if (s.visibleOnly && !shown && !visuallyHiddenButRendered(el)) return;
        if (s.skipMatching && value.toLowerCase() === textOf(el).toLowerCase()) return;
        add(el, attr, shown ? attr : attr + ", not displayed", value, shown);
      });
    });

    // Insert one marker per anchor, combining everything found for it.
    groups.forEach((g, node) => {
      const span = document.createElement("span");
      span.className = MARK;
      span.textContent = " " + g.parts.join(" ") + " ";
      span.style.cssText =
        "all:revert;display:inline;position:static;visibility:visible;opacity:1;float:none;" +
        "font:inherit;font-size:.85em;line-height:normal;text-indent:0;color:#000;" +
        "background:" + (g.allShown ? "#ff0" : "#cdf") + ";" +
        "outline:1px solid #000;white-space:normal;clip:auto;clip-path:none;width:auto;height:auto;";
      if (g.how === "append") node.append(span);
      else if (g.how === "prepend") node.prepend(span);
      else node.after(span);
    });

    const total = Object.values(counts).reduce((a, b) => a + b, 0);
    if (!total) {
      announce(s.visibleOnly
        ? "Nothing found on screen for the selected options. Turn off the visible on screen option to include content that is not displayed."
        : "Nothing found for the selected options.");
      return 0;
    }
    const detail = Object.entries(counts).map(([k, v]) => v + " " + k).join(", ");
    lastMarkerCount = groups.size;
    const where = groups.size === total
      ? total + " markers"
      : total + " items, shown in " + groups.size + " markers because some elements have more than one";
    announce("Added " + where + ": " + detail + ". Press the shortcut again to remove them.");
    return total;
  }

  // Elements that are rendered but visually hidden still matter for attributes such as aria-label
  // on a screen-reader-only link, so the visible-only option does not drop them.
  function visuallyHiddenButRendered(el) {
    return rendered(el) && visuallyHidden(el);
  }

  async function toggleMarkers() {
    const removed = removeMarkers();
    if (removed) {
      announce(removedMessage(removed));
      return;
    }
    await showMarkers();
  }

  // ---------- settings pane ----------

  let host = null;
  let returnFocus = null;

  function closePanel() {
    if (!host) return;
    host.remove();
    host = null;
    if (returnFocus && document.contains(returnFocus)) {
      try { returnFocus.focus(); } catch (e) {}
    }
    returnFocus = null;
  }

  async function openPanel() {
    const s = await getSettings();
    returnFocus = document.activeElement && document.activeElement !== document.body ? document.activeElement : null;

    host = document.createElement("div");
    host.id = HOST_ID;
    host.style.cssText = "all:initial;position:fixed;top:12px;right:12px;z-index:2147483647;";
    const root = host.attachShadow({ mode: "open" });

    const style = document.createElement("style");
    style.textContent = `
      .pane { font: 15px/1.4 system-ui, sans-serif; color: #000; background: #fff; border: 2px solid #000;
              border-radius: 6px; padding: 12px 16px; width: 360px; max-height: 85vh; overflow: auto;
              box-shadow: 0 4px 16px rgba(0,0,0,.35); }
      h2 { font-size: 18px; margin: 0 0 8px; }
      fieldset { border: 1px solid #666; margin: 0 0 10px; padding: 6px 10px; }
      legend { font-weight: 600; padding: 0 4px; }
      label { display: block; margin: 4px 0; }
      .other { margin-left: 24px; }
      .other input[type=text] { width: 95%; font: inherit; padding: 3px; margin-top: 2px; }
      .buttons { display: flex; gap: 8px; flex-wrap: wrap; margin-top: 4px; }
      button { font: inherit; padding: 4px 10px; }
      :focus-visible { outline: 3px solid #0050c8; outline-offset: 2px; }
      p.keys { font-size: 13px; margin: 10px 0 0; }
    `;
    root.append(style);

    const pane = document.createElement("div");
    pane.className = "pane";
    pane.setAttribute("role", "dialog");
    pane.setAttribute("aria-labelledby", "ahx-title");

    const h = document.createElement("h2");
    h.id = "ahx-title";
    h.tabIndex = -1;
    h.textContent = "RevealHidden settings";
    pane.append(h);

    // What to show
    const fs1 = document.createElement("fieldset");
    const lg1 = document.createElement("legend");
    lg1.textContent = "Show these";
    fs1.append(lg1);

    const boxes = {};
    function checkbox(parent, key, text) {
      const label = document.createElement("label");
      const cb = document.createElement("input");
      cb.type = "checkbox";
      cb.checked = !!s[key];
      cb.addEventListener("change", () => { s[key] = cb.checked; saveSettings(s); });
      label.append(cb, " " + text);
      parent.append(label);
      boxes[key] = cb;
      return cb;
    }
    SOURCES.forEach((o) => checkbox(fs1, o.key, o.label));
    const otherBox = checkbox(fs1, "other", "Other attributes");

    const otherWrap = document.createElement("div");
    otherWrap.className = "other";
    const otherLabel = document.createElement("label");
    otherLabel.textContent = "Other attribute names, separated by commas";
    const otherInput = document.createElement("input");
    otherInput.type = "text";
    otherInput.value = s.otherAttrs || "";
    otherInput.placeholder = "for example aria-placeholder, data-tooltip";
    otherInput.addEventListener("input", () => {
      s.otherAttrs = otherInput.value;
      if (otherInput.value.trim() && !otherBox.checked) {
        otherBox.checked = true;
        s.other = true;
      }
      saveSettings(s);
    });
    otherLabel.append(otherInput);
    otherWrap.append(otherLabel);
    fs1.append(otherWrap);
    pane.append(fs1);

    // Options
    const fs2 = document.createElement("fieldset");
    const lg2 = document.createElement("legend");
    lg2.textContent = "Options";
    fs2.append(lg2);
    checkbox(fs2, "visibleOnly", "Only content visible on screen (skips closed menus and other content not displayed)");
    checkbox(fs2, "skipMatching", "Skip attribute values that match the element's own text");
    pane.append(fs2);

    // Buttons
    const btns = document.createElement("div");
    btns.className = "buttons";
    const show = document.createElement("button");
    show.type = "button";
    show.textContent = "Show markers";
    show.addEventListener("click", () => showMarkers(s));
    const remove = document.createElement("button");
    remove.type = "button";
    remove.textContent = "Remove markers";
    remove.addEventListener("click", () => {
      const n = removeMarkers();
      announce(n ? removedMessage(n) : "No markers to remove.");
    });
    const close = document.createElement("button");
    close.type = "button";
    close.textContent = "Close";
    close.addEventListener("click", closePanel);
    btns.append(show, remove);
    // Sample page button, except on the sample page itself.
    let onSample = false;
    try { onSample = location.href.startsWith(chrome.runtime.getURL("")); } catch (e) {}
    if (!onSample) {
      const sample = document.createElement("button");
      sample.type = "button";
      sample.textContent = "Open sample page";
      sample.addEventListener("click", () => {
        try {
          chrome.runtime.sendMessage({ ahxOpenSample: true });
          announce("Opening the sample page in a new tab.");
        } catch (e) {
          announce("Could not open the sample page. Try reloading this page.");
        }
      });
      btns.append(sample);
    }
    btns.append(close);
    pane.append(btns);

    const keys = document.createElement("p");
    keys.className = "keys";
    keys.textContent =
      "Settings are saved as you change them. Alt+Shift+H shows or removes markers. " +
      "Alt+Shift+S opens or closes this pane. Escape also closes it.";
    pane.append(keys);

    pane.addEventListener("keydown", (e) => {
      if (e.key === "Escape") {
        e.preventDefault();
        e.stopPropagation();
        closePanel();
      }
    });

    root.append(pane);
    document.documentElement.append(host);
    h.focus();
  }

  async function togglePanel() {
    if (host && document.contains(host)) closePanel();
    else await openPanel();
  }

  window.ahx = {
    toggleMarkers,
    togglePanel,
    showMarkers,
    removeMarkers,
    alive() {
      try { return !!(chrome.runtime && chrome.runtime.id); } catch (e) { return false; }
    },
    cleanup() {
      removeMarkers();
      const h = document.getElementById(HOST_ID);
      if (h) h.remove();
    }
  };
})();
