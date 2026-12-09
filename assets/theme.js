/* Theme before first paint: stored choice, else the OS setting.
   Loaded in <head> so the page never flashes the wrong palette. */
(function () {
  var theme = null;
  var m = /[?&]theme=(dark|light)/.exec(location.search);
  if (m) theme = m[1];
  if (!theme) { try { theme = localStorage.getItem("afg.theme"); } catch (e) { /* private mode */ } }
  if (theme !== "dark" && theme !== "light") {
    theme = (window.matchMedia && window.matchMedia("(prefers-color-scheme: dark)").matches) ? "dark" : "light";
  }
  document.documentElement.setAttribute("data-theme", theme);
})();
