/* theme-init.js — pose data-theme sur <html> AVANT le rendu (pas de flash).
   Charge en script bloquant dans <head> (compatible CSP script-src 'self').
   Lit le mode memorise par appareil : 'light' / 'dark' / (absent => auto). */
(function () {
  var root = document.documentElement;
  var v = null;
  try {
    v = localStorage.getItem("kerskol_theme");
  } catch (e) {}
  if (v === "light" || v === "dark") {
    root.setAttribute("data-theme", v);
  } else {
    root.removeAttribute("data-theme");
  }
  // Classe .dark (composants @fluid / shadcn) = sombre EFFECTIF ; ensuite
  // tenue a jour par src/theme/mode.ts (syncDarkClass, watchSystemScheme).
  try {
    var dark = v === "dark" || (v !== "light" && window.matchMedia("(prefers-color-scheme: dark)").matches);
    root.classList.toggle("dark", dark);
  } catch (e) {}
})();
