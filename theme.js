// Theme switch: Auto (follow the device) -> Light -> Dark. The choice is remembered on this device only.
(function () {
  var order = ["auto", "light", "dark"];
  var labels = { auto: ["🌓", "Auto"], light: ["☀️", "Light"], dark: ["🌙", "Dark"] };
  var saved = "auto";
  try { saved = localStorage.getItem("theme") || "auto"; } catch (e) {}
  if (order.indexOf(saved) < 0) saved = "auto";

  function apply(mode, button) {
    saved = mode;
    if (mode === "auto") delete document.documentElement.dataset.theme;
    else document.documentElement.dataset.theme = mode;
    try { if (mode === "auto") localStorage.removeItem("theme"); else localStorage.setItem("theme", mode); } catch (e) {}
    button.innerHTML = '<span aria-hidden="true">' + labels[mode][0] + "</span>" + labels[mode][1];
    button.setAttribute("aria-label", "Theme: " + labels[mode][1] + ". Change theme");
    button.title = "Theme: " + labels[mode][1];
  }

  document.addEventListener("DOMContentLoaded", function () {
    var button = document.querySelector(".theme-toggle");
    if (!button) return;
    apply(saved, button);
    button.addEventListener("click", function () {
      apply(order[(order.indexOf(saved) + 1) % order.length], button);
    });
  });
})();
