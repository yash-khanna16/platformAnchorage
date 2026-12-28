// Where a browser keeps the choice of whoever pressed the switch: "dark" or "light".
export const KEY = "anchorage-theme";

// The look follows the device (also when a phone turns dark in the evening) until someone presses
// the switch. From then on their choice counts, in every open tab. This runs in <head> before
// anything is drawn, so a dark screen never flashes white first.
export const startTheme = `(function () {
  var page = document.documentElement, device = matchMedia("(prefers-color-scheme: dark)");
  function apply() {
    var choice = null;
    try { choice = localStorage.getItem("${KEY}"); } catch (e) {}
    if (choice ? choice === "dark" : device.matches) page.setAttribute("data-theme", "dark");
    else page.removeAttribute("data-theme");
  }
  apply();
  if (device.addEventListener) device.addEventListener("change", apply);
  addEventListener("storage", function (e) { if (e.key === "${KEY}") apply(); });
})();`;
