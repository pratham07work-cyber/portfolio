import { Spring, springLoop } from "./motion.js";

export const motionQuery = matchMedia("(prefers-reduced-motion: reduce)");
export const finePointer = matchMedia("(hover: hover) and (pointer: fine)");
// One long, soft ease-out shared by every reveal, close to cubic-bezier(0.16, 1, 0.3, 1)
export const EASE = "expo.out";

const root = document.documentElement;
const isHome = document.body.dataset.page === "home";

export function ready(callback) {
  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", callback, { once: true });
  } else {
    callback();
  }
}

// GSAP's media context reverts its effects when the preference changes at runtime.
export function withMotion(callback) {
  ready(() => {
    if (!window.gsap || !window.ScrollTrigger) return;
    window.gsap.registerPlugin(window.ScrollTrigger);
    window.gsap
      .matchMedia()
      .add("(prefers-reduced-motion: no-preference)", callback);
  });
}

// Lets the entrance states go; content never waits on an animation library.
export function releaseEntrance() {
  root.classList.remove("is-entering");
}

const menu = document.querySelector("#site-menu");
const menuButton = document.querySelector(".menu-button");
const header = document.querySelector(".shell-header");
let lenis;
let frame;

export const scroller = {
  stop() {
    lenis?.stop();
  },
  start() {
    lenis?.start();
  },
};

function closeMenu() {
  if (!menu?.open) return;
  menu.close();
}

if (menu && menuButton && typeof menu.showModal === "function") {
  document.body.classList.add("menu-ready");
  menuButton.hidden = false;
  menuButton.addEventListener("click", () => {
    menu.showModal();
    menuButton.setAttribute("aria-expanded", "true");
    document.body.classList.add("menu-open");
    lenis?.stop();
    menu.querySelector(".menu-close").focus();
    if (window.gsap && !motionQuery.matches)
      window.gsap.from(menu.querySelectorAll(".menu-links a"), {
        yPercent: 60,
        opacity: 0,
        duration: 0.9,
        stagger: 0.06,
        ease: EASE,
      });
  });
  menu.querySelector(".menu-close").addEventListener("click", closeMenu);
  menu.addEventListener("close", () => {
    document.body.classList.remove("menu-open");
    menuButton.setAttribute("aria-expanded", "false");
    lenis?.start();
    menuButton.focus({ preventScroll: true });
  });
  menu.addEventListener("click", (event) => {
    if (event.target.closest("a")) closeMenu();
  });
  menu.addEventListener("keydown", (event) => {
    if (event.key !== "Tab") return;
    const controls = [...menu.querySelectorAll("button, a[href]")];
    const first = controls[0],
      last = controls.at(-1);
    if (event.shiftKey && document.activeElement === first) {
      event.preventDefault();
      last.focus();
    } else if (!event.shiftKey && document.activeElement === last) {
      event.preventDefault();
      first.focus();
    }
  });
}

ready(() => {
  const updateScrolling = () => {
    cancelAnimationFrame(frame);
    lenis?.destroy();
    lenis = undefined;
    if (motionQuery.matches || !window.Lenis) return;
    // The home hero eases toward the scroll itself, so it is not smoothed twice.
    if (isHome) return;
    lenis = new window.Lenis({ lerp: 0.09, smoothWheel: true });
    if (menu?.open) lenis.stop();
    lenis.on("scroll", () => window.ScrollTrigger?.update());
    const tick = (time) => {
      lenis.raf(time);
      frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
  };
  updateScrolling();
  motionQuery.addEventListener("change", updateScrolling);
});

document.querySelectorAll("[data-year]").forEach((element) => {
  element.textContent = String(new Date().getFullYear());
});

/* ------------------------- Scroll progress and header ------------------------- */

const progress = document.createElement("div");
progress.className = "scroll-progress";
progress.setAttribute("aria-hidden", "true");
document.body.prepend(progress);
let lastY = scrollY;
const helixStage = document.querySelector("[data-helix]");
const onScroll = () => {
  const y = scrollY;
  progress.style.setProperty(
    "--progress",
    String(
      y / Math.max(1, document.documentElement.scrollHeight - innerHeight),
    ),
  );
  // The header steps aside while reading down the page and returns on the way back up.
  header?.classList.toggle("is-scrolled", y > 8);
  // The bar stays put while the home hero's stage is pinned beneath it.
  const pinned =
    helixStage && helixStage.getBoundingClientRect().bottom > innerHeight + 1;
  if (!menu?.open && Math.abs(y - lastY) > 4) {
    header?.classList.toggle("is-hidden", !pinned && y > lastY && y > 160);
    lastY = y;
  }
};
window.addEventListener("scroll", onScroll, { passive: true });
window.addEventListener("resize", onScroll);
header?.addEventListener("focusin", () => header.classList.remove("is-hidden"));
onScroll();

/* ------------------------------ Page transitions ------------------------------ */

let curtain;
let transition;
document.addEventListener("click", (event) => {
  const link = event.target.closest("a[data-transition]");
  if (
    !link ||
    event.defaultPrevented ||
    event.button !== 0 ||
    event.metaKey ||
    event.ctrlKey ||
    event.shiftKey ||
    event.altKey ||
    link.target ||
    link.hasAttribute("download")
  )
    return;
  const target = new URL(link.href);
  if (
    target.origin !== location.origin ||
    (target.pathname === location.pathname &&
      target.search === location.search &&
      target.hash)
  )
    return;
  if (!window.gsap || motionQuery.matches) return;
  event.preventDefault();
  if (curtain) return;
  // The ink closes from the point that was clicked, then opens off the next page.
  const x = event.clientX || innerWidth / 2;
  const y = event.clientY || innerHeight / 2;
  const radius = Math.hypot(
    Math.max(x, innerWidth - x),
    Math.max(y, innerHeight - y),
  );
  curtain = document.createElement("div");
  curtain.className = "page-curtain";
  curtain.setAttribute("aria-hidden", "true");
  document.body.append(curtain);
  const navigate = () => {
    try {
      sessionStorage.setItem("pp-curtain", "1");
    } catch {}
    location.assign(target.href);
  };
  transition = window.gsap.fromTo(
    curtain,
    { clipPath: `circle(0px at ${x}px ${y}px)` },
    {
      clipPath: `circle(${radius}px at ${x}px ${y}px)`,
      duration: 0.6,
      ease: "power3.inOut",
      onComplete: navigate,
    },
  );
});

// Opens the arriving page's curtain as soon as the page can paint.
if (root.classList.contains("is-arriving")) {
  requestAnimationFrame(() =>
    requestAnimationFrame(() => root.classList.add("is-arrived")),
  );
  setTimeout(() => root.classList.remove("is-arriving", "is-arrived"), 900);
}

// A back/forward-cache restore must not retain the outgoing curtain or modal.
window.addEventListener("pageshow", () => {
  transition?.kill();
  curtain?.remove();
  curtain = undefined;
  root.classList.remove("is-arriving", "is-arrived");
  header?.classList.remove("is-hidden");
  closeMenu();
  onScroll();
});

/* ------------------------------ Magnetic buttons ------------------------------ */

// A button's label and disc lean toward the cursor; the button's own box never moves.
function magnetic() {
  document.querySelectorAll(".cta").forEach((button) => {
    const feel = { stiffness: 220, damping: 18, mass: 0.6 };
    const sx = new Spring(0, feel);
    const sy = new Spring(0, feel);
    const kick = springLoop([sx, sy], () => {
      button.style.setProperty("--mx", `${sx.value}px`);
      button.style.setProperty("--my", `${sy.value}px`);
    });
    button.addEventListener("pointermove", (event) => {
      if (event.pointerType !== "mouse" || motionQuery.matches) return;
      const rect = button.getBoundingClientRect();
      sx.set((event.clientX - rect.left - rect.width / 2) * 0.16);
      sy.set((event.clientY - rect.top - rect.height / 2) * 0.3);
      kick();
    });
    button.addEventListener("pointerleave", () => {
      sx.set(0);
      sy.set(0);
      kick();
    });
  });
}
if (finePointer.matches) magnetic();

/* ------------------------------ Entrances and reveals ------------------------------ */

/**
 * The navbar and a page's opening lines. Built while the states are still hidden,
 * then released, so nothing flashes before it rises. Returns the paused timeline.
 */
export function entrance(extra) {
  const gsap = window.gsap;
  const timeline = gsap.timeline({ paused: true, defaults: { ease: EASE } });
  timeline.from(".header-name > span", { opacity: 0, y: 6, duration: 0.8 }, 0);
  // The bar opens outward from the wordmark: the links nearest it arrive first.
  const left = [...document.querySelectorAll(".nav-left > li")].reverse();
  const right = [
    ...document.querySelectorAll(".nav-right > li"),
    ...document.querySelectorAll(".menu-button"),
  ];
  [left, right].forEach((items) =>
    items.forEach((item, step) =>
      timeline.from(
        item,
        { opacity: 0, y: 8, duration: 0.8 },
        0.15 + step * 0.08,
      ),
    ),
  );
  extra?.(timeline);
  return timeline;
}

function pageEntrance(timeline) {
  timeline
    .from(
      "main [data-enter='line']",
      { yPercent: 110, duration: 1.1, stagger: 0.09 },
      0.1,
    )
    .from(
      "main [data-enter='fade']",
      { opacity: 0, y: 10, duration: 0.8 },
      0.15,
    )
    .from(
      "main [data-enter='fade-up']",
      { opacity: 0, y: 24, duration: 1 },
      0.35,
    )
    .from(
      "main [data-enter='facts'] > *",
      { opacity: 0, y: 18, duration: 0.9, stagger: 0.06 },
      0.5,
    );
}

export function reveals() {
  const gsap = window.gsap;
  document.querySelectorAll(".section-heading").forEach((heading) =>
    gsap.from(heading.querySelectorAll(".line > span"), {
      yPercent: 110,
      duration: 1.1,
      stagger: 0.08,
      ease: EASE,
      scrollTrigger: { trigger: heading, start: "top 88%" },
    }),
  );
  gsap.utils.toArray("[data-reveal]").forEach((element) =>
    gsap.from(element, {
      y: 36,
      opacity: 0,
      duration: 1.1,
      ease: EASE,
      scrollTrigger: { trigger: element, start: "top 92%" },
    }),
  );
  // The marquee banners drift against the scroll, alternating direction.
  gsap.utils.toArray(".marquee__track").forEach((track, i) =>
    gsap.fromTo(
      track,
      { xPercent: i % 2 ? -30 : 0 },
      {
        xPercent: i % 2 ? 0 : -30,
        ease: "none",
        scrollTrigger: {
          trigger: track.closest(".display-banner"),
          start: "top bottom",
          end: "bottom top",
          scrub: 0.6,
        },
      },
    ),
  );
  gsap.from(".footer__mark span", {
    yPercent: 105,
    duration: 1.1,
    stagger: 0.035,
    ease: EASE,
    scrollTrigger: { trigger: ".footer__mark", start: "top 95%" },
  });
  document.querySelectorAll("[data-parallax] img").forEach((image) =>
    gsap.fromTo(
      image,
      { yPercent: -8 },
      {
        yPercent: 0,
        ease: "none",
        scrollTrigger: {
          trigger: image.closest("[data-parallax]"),
          start: "top bottom",
          end: "bottom top",
          scrub: true,
        },
      },
    ),
  );
}

// Every page plays its entrance at once; the home hero runs its own (js/helix.js).
ready(() => {
  if (!window.gsap || motionQuery.matches) {
    releaseEntrance();
    return;
  }
  withMotion(() => {
    const timeline = entrance(pageEntrance);
    releaseEntrance();
    timeline.play();
    reveals();
  });
  // If the motion context never runs (no ScrollTrigger), the content still shows.
  if (!window.ScrollTrigger) releaseEntrance();
});
