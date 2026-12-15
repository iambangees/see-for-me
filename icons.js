/* SeeForMe icon registry — custom SVG icons, zero emoji UI (UMD).
   Bangees icon system (24px grid, rounded caps/joins, currentColor),
   drawn bold and rendered large for low-vision clarity. */
(function (root, factory) {
  if (typeof module !== "undefined" && module.exports) module.exports = factory();
  else root.SeeIcons = factory();
})(typeof self !== "undefined" ? self : this, function () {
  "use strict";
  var F = ' fill="currentColor" stroke="none"';
  var ICONS = {
    eye: '<path d="M2.5 12S6 5.2 12 5.2 21.5 12 21.5 12 18 18.8 12 18.8 2.5 12 2.5 12Z"/><circle cx="12" cy="12" r="3.2"/><circle cx="12" cy="12" r="1.1"' + F + '/>',
    torch: '<path d="M9 3.2h6l1 4.3H8Z"/><path d="M9.4 7.5v11.8a2.2 2.2 0 0 0 2.2 2.2h.8a2.2 2.2 0 0 0 2.2-2.2V7.5"/><path d="M12 11.4v3.2"/><path d="M4.6 2.8 6 4.6M19.4 2.8 18 4.6M12 1.4v1.2"/>',
    settings: '<circle cx="12" cy="12" r="3.2"/><circle cx="12" cy="12" r="6.4"/><path d="M12 2.6v3M12 18.4v3M2.6 12h3M18.4 12h3M5.4 5.4l2.1 2.1M16.5 16.5l2.1 2.1M18.6 5.4l-2.1 2.1M7.5 16.5l-2.1 2.1"/>',
    compass: '<circle cx="12" cy="12" r="9"/><path d="m15.8 8.2-2 5.6-5.6 2 2-5.6Z"/><circle cx="12" cy="12" r="1"' + F + '/>',
    scene: '<path d="M3.5 8.2V5.4A1.9 1.9 0 0 1 5.4 3.5h2.8M15.8 3.5h2.8a1.9 1.9 0 0 1 1.9 1.9v2.8M20.5 15.8v2.8a1.9 1.9 0 0 1-1.9 1.9h-2.8M8.2 20.5H5.4a1.9 1.9 0 0 1-1.9-1.9v-2.8"/><path d="M7.5 12S9.2 8.7 12 8.7 16.5 12 16.5 12 14.8 15.3 12 15.3 7.5 12 7.5 12Z"/><circle cx="12" cy="12" r="1.5"/>',
    book: '<path d="M12 6.2C10.2 4.6 7.6 4 4.5 4.3v14.2c3.1-.3 5.7.3 7.5 1.9 1.8-1.6 4.4-2.2 7.5-1.9V4.3c-3.1-.3-5.7.3-7.5 1.9Z"/><path d="M12 6.2v14.2"/><path d="M7 8.2c1.2 0 2.2.2 3 .7M14 8.9c.8-.5 1.8-.7 3-.7"/>',
    palette: '<path d="M12 3.2a8.8 8.8 0 1 0 0 17.6c1.5 0 2.2-1 2.2-2.1 0-.8-.6-1.3-.6-2.1 0-1 .8-1.7 1.9-1.7H17a4.8 4.8 0 0 0 4.8-4.8C21.8 6 17.4 3.2 12 3.2Z"/><circle cx="7.4" cy="10.2" r="1.25"' + F + '/><circle cx="11" cy="6.8" r="1.25"' + F + '/><circle cx="15.8" cy="8.4" r="1.25"' + F + '/><circle cx="7.8" cy="14.8" r="1.25"' + F + '/>',
    droplet: '<path d="M12 3.2s6.2 6.7 6.2 11a6.2 6.2 0 0 1-12.4 0c0-4.3 6.2-11 6.2-11Z"/><path d="M9.2 14.4a2.9 2.9 0 0 0 2.2 3.2"/>',
    repeat: '<path d="M20 12a8 8 0 1 1-2.3-5.7"/><path d="M20.4 2.9v4.4H16"/>',
    warning: '<path d="M12 3.6 21.4 20H2.6Z"/><path d="M12 9.4v5"/><path d="M12 17.4h.01" stroke-width="2.8"/>',
    image: '<rect x="3.2" y="4.5" width="17.6" height="15" rx="2.4"/><circle cx="8.6" cy="9.6" r="1.7"/><path d="m4.8 18 4.7-4.7 3.4 3.4 3-3 3.3 3.3"/>',
    help: '<circle cx="12" cy="12" r="9"/><path d="M9.6 9.2A2.6 2.6 0 1 1 12 12.6v1.2"/><path d="M12 17.2h.01" stroke-width="2.8"/>',
    volume: '<path d="M4 9.5v5h3.6L13 19V5L7.6 9.5Z"/><path d="M16 9.2a4.2 4.2 0 0 1 0 5.6M18.6 6.8a7.6 7.6 0 0 1 0 10.4"/>',
    voice: '<path d="M5 10v4M9 7v10M13 4.5v15M17 7.5v9M20.5 10v4"/>',
    gauge: '<path d="M4 19a9 9 0 1 1 16 0"/><path d="m12 14.5 4.2-5"/><circle cx="12" cy="14.8" r="1.3"/><path d="M5.8 15.6h.01M18.2 15.6h.01M12 6.4h.01" stroke-width="2.6"/>',
    layers: '<path d="m12 3 9 4.8-9 4.8-9-4.8Z"/><path d="m3.8 12.6 8.2 4.4 8.2-4.4M3.8 16.8l8.2 4.4 8.2-4.4"/>',
    camera: '<path d="M4 7.5h3l1.7-2.7h6.6L17 7.5h3a1.8 1.8 0 0 1 1.8 1.8v9A1.8 1.8 0 0 1 20 20H4a1.8 1.8 0 0 1-1.8-1.7v-9A1.8 1.8 0 0 1 4 7.5Z"/><circle cx="12" cy="13.2" r="3.6"/>',
    tap: '<circle cx="12" cy="9" r="3.2"/><path d="M12 2.8v2.4M5.8 9H3.4M20.6 9h-2.4M7.6 4.6l1.7 1.7M16.4 4.6l-1.7 1.7"/><path d="M9.4 12.2v6.2a2.6 2.6 0 0 0 5.2 0v-4.6"/>',
    shield: '<path d="M12 3 5 5.4v5.4c0 4.6 2.9 8.2 7 10.2 4.1-2 7-5.6 7-10.2V5.4Z"/><path d="m8.8 11.8 2.3 2.3 4.2-4.6"/>',
    lock: '<rect x="4.8" y="10.4" width="14.4" height="10" rx="2.2"/><path d="M8.2 10.4V7.8a3.8 3.8 0 0 1 7.6 0v2.6"/><path d="M12 14.6v2.2"/>',
    x: '<path d="M6 6l12 12M18 6 6 18"/>',
    check: '<path d="m4.5 12.5 5 5L19.5 6.5"/>',
    arrowRight: '<path d="M4 12h15.2"/><path d="m13.8 6.4 5.6 5.6-5.6 5.6"/>',
    sparkles: '<path d="M11 3.5l1.7 5 5 1.7-5 1.7L11 17l-1.7-5.1-5-1.7 5-1.7Z"/><path d="M18.5 15.5l.8 2.2 2.2.8-2.2.8-.8 2.2-.8-2.2-2.2-.8 2.2-.8Z"/>',
    sun: '<circle cx="12" cy="12" r="3.8"/><path d="M12 2.8v2.6M12 18.6v2.6M2.8 12h2.6M18.6 12h2.6M5.4 5.4l1.9 1.9M16.7 16.7l1.9 1.9M18.6 5.4l-1.9 1.9M7.3 16.7l-1.9 1.9"/>'
  };

  function icon(name, size, cls) {
    var body = ICONS[name] || ICONS.eye;
    size = size || 28;
    return '<svg class="ic' + (cls ? " " + cls : "") + '" width="' + size +
      '" height="' + size + '" viewBox="0 0 24 24" fill="none" ' +
      'stroke="currentColor" stroke-width="2" stroke-linecap="round" ' +
      'stroke-linejoin="round" aria-hidden="true" focusable="false">' +
      body + "</svg>";
  }

  /* Replace <span data-icon="name" data-icon-size="40"></span> placeholders. */
  function hydrate(scope) {
    var rootEl = scope || (typeof document !== "undefined" ? document : null);
    if (!rootEl || !rootEl.querySelectorAll) return 0;
    var nodes = rootEl.querySelectorAll("[data-icon]");
    for (var i = 0; i < nodes.length; i++) {
      var el = nodes[i];
      el.innerHTML = icon(el.getAttribute("data-icon"),
        parseInt(el.getAttribute("data-icon-size"), 10) || 28);
      el.setAttribute("aria-hidden", "true");
    }
    return nodes.length;
  }

  return { ICONS: ICONS, icon: icon, hydrate: hydrate };
});
