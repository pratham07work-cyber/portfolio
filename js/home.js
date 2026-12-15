import { ready } from "./shared.js";
import { initHelix } from "./helix.js";

/**
 * The helix measures its headline once the display face has loaded (or after
 * 2.5s without it), so the headline is fitted once and its intro plays once.
 */
ready(() => {
  const root = document.querySelector("[data-helix]");
  if (!root) return;
  let started = false;
  const go = () => {
    if (started) return;
    started = true;
    window.helix = initHelix(root);
    document.documentElement.removeAttribute("data-hero-wait");
  };
  const timer = setTimeout(go, 2500);
  Promise.all([
    document.fonts.load("400 100px Anton"),
    document.fonts.load("700 13px 'Inter Tight'"),
  ])
    .catch(() => undefined)
    .then(() => {
      clearTimeout(timer);
      // If the timer won, the headline was fitted to a fallback face: fit it again.
      if (started) window.helix?.layout();
      else go();
    });
});
