/* Movement for the shared-table sections; original covers stay untouched. */
(function () {
  "use strict";
  var preference = window.matchMedia("(prefers-reduced-motion: reduce)");
  if (preference.matches || !("IntersectionObserver" in window)) return;

  var groups = [
    [".table-intro__copy", ".label, h2, .table-lead, .table-mark, p:not(.label):not(.table-lead), .table-button"],
    [".coffee-collage", "figure"],
    [".album", ".album-photo"],
    [".table-menu__grid", "article"],
    [".sweet-collections__grid", "article"],
    [".sweet-process ol", "li"],
    [".table-place", "img, div"],
    [".table-section-head", ".label, h2, p:not(.label)"]
  ];
  var targets = [];
  var depthLayers = [];
  var depthFrame = 0;
  var compact = window.matchMedia("(max-width: 639px)");
  [
    [".coffee-collage__main", 0.035],
    [".coffee-collage__small", -0.055],
    [".album-photo--main", 0.025],
    [".album-photo--top", -0.035],
    [".album-photo--right", 0.045],
    [".album-photo--front", -0.055],
    [".sweet-collections .album-photo", 0.025]
  ].forEach(function (layer) {
    document.querySelectorAll(layer[0]).forEach(function (el) {
      depthLayers.push({ el: el, speed: layer[1] });
    });
  });

  function paintDepth() {
    depthFrame = 0;
    if (preference.matches) return;
    var height = window.innerHeight;
    depthLayers.forEach(function (layer) {
      if (!layer.el.getClientRects().length) return;
      var rect = layer.el.getBoundingClientRect();
      if (rect.bottom < -80 || rect.top > height + 80) return;
      var limit = compact.matches ? 9 : 22;
      var previous = parseFloat(layer.el.style.getPropertyValue("--depth-y")) || 0;
      var offset = (height / 2 - (rect.top - previous) - rect.height / 2) * layer.speed;
      offset = Math.max(-limit, Math.min(limit, offset));
      layer.el.style.setProperty("--depth-y", offset.toFixed(2) + "px");
    });
  }
  function requestDepth() {
    if (!preference.matches && !depthFrame) depthFrame = requestAnimationFrame(paintDepth);
  }
  window.addEventListener("scroll", requestDepth, { passive: true });
  window.addEventListener("resize", requestDepth);
  var modeObserver = new MutationObserver(requestDepth);
  modeObserver.observe(document.documentElement, { attributes: true, attributeFilter: ["data-mode"] });
  requestDepth();
  var observer = new IntersectionObserver(function (entries) {
    entries.forEach(function (entry) {
      if (!entry.isIntersecting) return;
      entry.target.classList.add("table-motion-visible");
      observer.unobserve(entry.target);
    });
  }, { threshold: 0.08, rootMargin: "0px 0px -24px 0px" });

  groups.forEach(function (group) {
    document.querySelectorAll(group[0]).forEach(function (container) {
      Array.prototype.filter.call(container.children, function (el) {
        return el.matches(group[1]);
      }).forEach(function (el, index) {
        el.style.setProperty("--entrance-delay", Math.min(index * 75, 225) + "ms");
        el.classList.add("table-motion");
        targets.push(el);
        observer.observe(el);
      });
    });
  });

  // Keyboard navigation must never focus an invisible control.
  document.addEventListener("focusin", function (event) {
    var target = event.target.closest(".table-motion");
    if (!target) return;
    target.style.setProperty("--entrance-delay", "0ms");
    target.classList.add("table-motion-visible");
    observer.unobserve(target);
  });

  // A live OS preference change also stops pending entrances immediately.
  preference.addEventListener("change", function (event) {
    if (!event.matches) return;
    observer.disconnect();
    modeObserver.disconnect();
    window.removeEventListener("scroll", requestDepth);
    window.removeEventListener("resize", requestDepth);
    cancelAnimationFrame(depthFrame);
    depthLayers.forEach(function (layer) { layer.el.style.removeProperty("--depth-y"); });
    targets.forEach(function (el) { el.classList.remove("table-motion"); });
  });
})();
