import { SITE_CONFIG as cfg } from "../js/config.js";
import { RIBBON, coverArt } from "./art.mjs";

export { coverArt };

const e = (value) =>
  String(value).replace(
    /[&<>"']/g,
    (char) =>
      ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[
        char
      ],
  );
const projectPath = (root, slug) => `${root}projects/${slug}/index.html`;
const external = (label, url, className = "") =>
  url
    ? `<a class="${className}" href="${e(url)}" target="_blank" rel="noopener noreferrer">${e(label)}</a>`
    : "";
const heading = (first, second) =>
  `<h2 class="section-heading"><span class="line"><span>${e(first)}</span></span><span class="line"><span>${e(second)}</span></span></h2>`;
const ticker = (text) =>
  `<div class="ticker" aria-hidden="true"><div class="ticker__run">${`<span>${e(text)}</span><i>/</i>`.repeat(6)}</div></div>`;
const badge = (project) =>
  `<span class="status-badge ${project.released ? "" : "is-progress"}">${e(project.status)}</span>`;
const pad = (n) => String(n).padStart(2, "0");

// Lucide's arrow paths, drawn inline so the buttons need no icon font.
const ARROWS = {
  right: '<path d="M5 12h14"/><path d="m12 5 7 7-7 7"/>',
  "up-right": '<path d="M7 7h10v10"/><path d="M7 17 17 7"/>',
};
const arrow = (icon, className) =>
  `<svg class="cta__arrow ${className}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${ARROWS[icon]}</svg>`;
export const mark = (icon = "right", extra = "") =>
  `<span class="cta__mark ${icon === "up-right" ? "cta--diagonal" : ""} ${extra}" aria-hidden="true">${arrow(icon, "cta__arrow--out")}${arrow(icon, "cta__arrow--in")}</span>`;

/** The site's one button: an outlined pill that fills with its own colour on hover. */
function cta(
  label,
  href,
  {
    icon = "right",
    className = "",
    external: ext = false,
    transition = false,
  } = {},
) {
  return `<a ${transition ? "data-transition " : ""}class="cta ${icon === "up-right" ? "cta--diagonal" : ""} ${className}" href="${e(href)}"${ext ? ' target="_blank" rel="noopener noreferrer"' : ""}><span class="cta__label">${e(label)}</span>${mark(icon)}</a>`;
}

export function picture(
  image,
  alt,
  root,
  manifest,
  {
    lazy = true,
    sizes = "(max-width: 420px) 76vw, 320px",
    className = "",
  } = {},
) {
  const meta = manifest[image];
  if (!meta?.sources.length)
    throw new Error(`Run npm run images: missing image metadata for ${image}`);
  return `<picture><source type="image/webp" srcset="${meta.sources.map((source) => `${root}${source.src} ${source.width}w`).join(", ")}" sizes="${e(sizes)}"><img ${className ? `class="${className}"` : ""} src="${root}${image}" alt="${e(alt)}" width="${meta.width}" height="${meta.height}" loading="${lazy ? "lazy" : "eager"}" ${lazy ? "" : 'fetchpriority="high"'} decoding="async"></picture>`;
}

const socialLinks = (className) =>
  ["github", "linkedin", "instagram"]
    .map((key) =>
      external(
        { github: "GitHub", linkedin: "LinkedIn", instagram: "Instagram" }[key],
        cfg.person[key],
        className,
      ),
    )
    .join('<span aria-hidden="true">/</span>');

/**
 * Every page sits on a flat colour field: the home page and About on the signature
 * red, each case study on its own project colour. The bar takes the same field.
 */
export function shell({
  title,
  description,
  root,
  body,
  script = "shared",
  styles = [],
  theme = "",
  field = cfg.hero.field,
  ink = cfg.hero.ink,
  canonical = "",
  socialImage = "",
  page = "",
}) {
  const links = [
    [`${root}index.html#projects`, "Work", true],
    [`${root}about/index.html`, "About", true],
    [cfg.person.github, "GitHub", false, true],
    [cfg.person.linkedin, "LinkedIn", false, true],
  ];
  const navLink = ([href, label, transition, ext], i) =>
    `${i ? '<li class="nav-sep" aria-hidden="true">/</li>' : ""}<li><a class="nav-link" ${transition ? "data-transition" : ""} href="${e(href)}"${ext ? ' target="_blank" rel="noopener noreferrer"' : ""}>${e(label)}</a></li>`;
  const menuLinks = [...links, [`mailto:${cfg.person.email}`, "Email"]]
    .map(
      ([href, label, transition, ext], i) =>
        `<a ${transition ? "data-transition" : ""} href="${e(href)}"${ext ? ' target="_blank" rel="noopener noreferrer"' : ""}><small>${pad(i + 1)}</small><span>${e(label)}</span></a>`,
    )
    .join("");
  return `<!doctype html><html lang="en" ${page === "home" ? "data-hero-wait" : ""}><head>
    <meta charset="UTF-8"><meta name="viewport" content="width=device-width, initial-scale=1">
    <meta name="description" content="${e(description)}"><meta property="og:title" content="${e(title)}"><meta property="og:description" content="${e(description)}"><meta property="og:type" content="website">
    <meta name="theme-color" content="${e(field)}">
    ${canonical ? `<link rel="canonical" href="${e(canonical)}"><meta property="og:url" content="${e(canonical)}">` : ""}
    ${socialImage ? `<meta property="og:image" content="${e(socialImage)}">` : ""}
    <title>${e(title)}</title><link rel="icon" href="${root}assets/favicon.svg" type="image/svg+xml">
    <script>
      // Entrance states hide their elements only once JavaScript has taken over, and never for long:
      // the scripts release them as soon as they run, and this timer releases them regardless.
      (() => {
        const root = document.documentElement;
        root.classList.add("js");
        // The home hero stays hidden until its script has placed it (js/home.js).
        setTimeout(() => root.removeAttribute("data-hero-wait"), 2500);
        if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
        const states = ["is-entering"];
        try {
          if (sessionStorage.getItem("pp-curtain")) states.push("is-arriving");
          sessionStorage.removeItem("pp-curtain");
        } catch {}
        root.classList.add(...states);
        setTimeout(() => root.classList.remove(...states), 2500);
      })();
    </script>
    <link rel="preconnect" href="https://fonts.googleapis.com"><link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
    <link href="https://fonts.googleapis.com/css2?family=Anton&family=IBM+Plex+Mono:wght@400;500&family=Inter+Tight:wght@400;500;600;700&display=swap" rel="stylesheet">
    ${["tokens", "themes", "pages", ...styles].map((name) => `<link rel="stylesheet" href="${root}css/${name}.css">`).join("")}
  </head><body style="--field:${e(field)};--field-ink:${e(ink)}" ${theme ? `data-theme="${e(theme)}"` : ""} ${page ? `data-page="${e(page)}"` : ""}>
    <!-- Generated by scripts/build.mjs. Edit scripts/pages.mjs or js/config.js. -->
    <a class="skip-link" href="#main">Skip to content</a>
    <header class="shell-header"><nav class="header-bar" aria-label="Primary">
      <a class="header-name" href="${root}index.html" aria-label="${e(cfg.person.name)}, home"><span data-enter="fade">${e(cfg.person.name)}</span></a>
      <div class="header-links"><ul class="nav-left" data-enter="fade">${links.map(navLink).join("")}</ul><ul class="nav-right" data-enter="fade"><li><a class="nav-link header-cta" href="mailto:${e(cfg.person.email)}">Email me</a></li></ul></div>
      <button class="menu-button" data-enter="fade" type="button" aria-expanded="false" aria-controls="site-menu" hidden>Menu</button>
    </nav></header>
    <main id="main" tabindex="-1">${body}</main>
    <footer class="footer">
      <div class="footer__top"><div><p class="eyebrow">Say hello</p><p class="footer__headline">Open to internship opportunities.</p></div>${cta(cfg.person.email, `mailto:${cfg.person.email}`, { icon: "up-right", className: "footer__cta" })}</div>
      <div class="footer__right">${socialLinks("ink-link")}</div>
      <div class="footer__mark" aria-hidden="true">${[...cfg.person.name.toUpperCase()].map((letter) => (letter === " " ? "<i></i>" : `<span>${letter}</span>`)).join("")}</div>
      <div class="footer__lower"><span>© <span data-year>2026</span> ${e(cfg.person.name)}</span><span>${e(cfg.hero.status.label)} / ${e(cfg.hero.status.detail)}</span></div>
    </footer>
    <dialog class="menu-overlay" id="site-menu" aria-labelledby="menu-title"><div class="menu-overlay__top"><h2 id="menu-title">Site menu</h2><button class="menu-close" type="button" autofocus>Close <span aria-hidden="true">×</span></button></div><nav class="menu-links" aria-label="Site menu">${menuLinks}</nav><div class="menu-social">${socialLinks("ink-link")}</div></dialog>
    <script src="${root}js/gsap.min.js" defer></script><script src="${root}js/ScrollTrigger.min.js" defer></script><script src="${root}js/lenis.min.js" defer></script><script type="module" src="${root}js/${script}.js"></script>
  </body></html>`;
}

// One line of the headline, each letter its own box so it can rise on its own.
const letters = (text) =>
  [...text]
    .map((c) =>
      c === " "
        ? '<span class="helix__space"></span>'
        : `<span class="helix__ch">${e(c)}</span>`,
    )
    .join("");

/**
 * The home hero: the greeting and name on the field beside a small portrait. With
 * JavaScript, scrolling pulls the two lines apart while the ribbon of project cards
 * spins up through the screen, then the three case studies land in a grid. Without
 * it, or before it runs, the same content sits in normal flow.
 */
function hero(manifest) {
  const h = cfg.hero;
  const [first, ...rest] = h.greeting.split(" ");
  const ribbon = RIBBON.map(
    (card) => `<span class="helix__card" data-src="${card.src}"></span>`,
  ).join("");
  const tiles = cfg.projects
    .map(
      (p, i) =>
        `<a data-transition class="helix__tile" href="${projectPath("", p.slug)}"><span class="helix__tile-img"><img src="assets/images/ribbon/cover-${p.slug}.webp" alt="" width="960" height="640" loading="lazy" decoding="async"></span><span class="helix__cap"><span>${e(p.name)}</span><span>${pad(i + 1)}/${pad(cfg.projects.length)}</span></span></a>`,
    )
    .join("");
  return `<section class="helix" id="top" aria-labelledby="hero-title" data-helix>
    <div class="helix__stage">
      <div class="helix__view"><div class="helix__scene">
        <h1 id="hero-title" class="helix__title"><span class="sr-only">${e(h.greeting)} ${e(cfg.person.name)}</span><span class="helix__line helix__line--1" aria-hidden="true"><span class="helix__lead" data-lead>${letters(`${first} `)}</span>${letters(rest.join(" "))}</span><span class="helix__line helix__line--2" aria-hidden="true">${letters(h.name)}</span></h1>
        <div class="helix__port">${picture("assets/images/pratham-1.jpg", "Pratham Pandey in a dark suit and sunglasses", "", manifest, { lazy: false, sizes: "(min-width: 1024px) 240px, 30vw" })}</div>
        <div class="helix__group" aria-hidden="true"><div class="helix__screw">${ribbon}</div></div>
      </div></div>
      <p class="helix__count"><span class="helix__fade">${e(h.count)}</span></p>
      <nav class="helix__grid" aria-label="Case studies">${tiles}</nav>
      <div class="helix__foot"><p class="helix__bio helix__fade">${e(h.bio)}</p><span class="helix__hint helix__fade" aria-hidden="true">${e(h.scrollHint)}</span></div>
    </div>
  </section>`;
}

export function home(manifest) {
  const rows = cfg.projects
    .map(
      (p) =>
        `<a data-transition class="project-grid__card" href="${projectPath("", p.slug)}" style="--row-field:${p.cover.field};--row-ink:${p.cover.ink}"><span class="project-grid__index">${p.index}</span><span class="project-grid__name">${e(p.name)}</span><span class="project-grid__text">${e(p.tagline)}</span><span class="project-grid__meta"><span>${e(p.platform)}</span><span>${e(p.status)}</span></span>${mark("up-right", "project-grid__arrow")}</a>`,
    )
    .join("");
  const skills = [
    ["Mobile product interfaces", "Flutter / Compose / Capacitor"],
    ["Frontend systems", "React / TypeScript / Vite"],
    ["Media processing", "FFmpegKit"],
    ["Backend services", "FastAPI / Ktor / Dio"],
    ["Edge platform", "Cloudflare Pages / D1 / R2"],
    ["P2P transport", "WebRTC / WebSockets"],
    ["State & local data", "Riverpod / Hive"],
    ["Product & systems thinking", "Architecture / implementation plans"],
  ];
  return `${hero(manifest)}
    ${ticker("Student builder / India / Open to internships / Apps, backends, videos, business models")}
    <section class="section index" id="projects" aria-labelledby="projects-title"><div class="section-intro"><h2 class="eyebrow" id="projects-title">Selected work / ${pad(cfg.projects.length)}</h2><p class="section-intro__note">Three case studies, each with its system model.</p></div><div id="project-grid" class="project-grid">${rows}</div></section>
    <section class="section home-bio" id="about"><span class="eyebrow">About</span>${heading("Curious on", "purpose.")}<div class="bio-copy"><p data-reveal>I’m a first-semester BCom student who builds apps, backends, videos and business models alongside coursework.</p><p data-reveal>I like taking an idea seriously enough to understand its interface, its system and the real constraints behind it.</p>${cta("More about me", "about/index.html", { transition: true })}</div></section>
    ${banner("Tools", "Tools index")}
    <section class="section skills"><h2 class="eyebrow">Skills from the documented builds</h2><ul class="skills-index">${skills.map(([label, stack], i) => `<li data-reveal><b>${pad(i + 1)}</b><span class="skills-index__label">${label}</span><span>${stack}</span></li>`).join("")}</ul></section>`;
}

/** A giant marquee that drifts with the scroll; the label is the real heading. */
function banner(label, text) {
  const run = `<span>${e(text)}</span><i aria-hidden="true">/</i>`;
  return `<section class="display-banner"><h2 class="display-banner__label">${e(label)}</h2><div class="marquee" aria-hidden="true"><div class="marquee__track">${run.repeat(6)}</div></div></section>`;
}

/** A page's opening band on its field: an eyebrow, two big lines and a short note. */
function fieldHero({
  eyebrow,
  lines,
  tagline,
  extra = "",
  aside = "",
  className = "",
}) {
  return `<section class="field-hero ${className}"><div class="field-hero__inner"><div class="field-hero__copy"><span class="eyebrow" data-enter="fade">${eyebrow}</span><h1 class="field-hero__title">${lines.map((line) => `<span class="line"><span data-enter="line">${e(line)}</span></span>`).join("")}</h1>${tagline ? `<p class="field-hero__tagline" data-enter="fade-up">${e(tagline)}</p>` : ""}${extra}</div>${aside}</div></section>`;
}

export function about(manifest) {
  const principles = [
    [
      "Start with the experience.",
      "Whether it is a meme app, a storage node, or a converter, the aim is a focused interaction that makes sense quickly.",
    ],
    [
      "Read the system too.",
      "I work beyond the interface by learning the architecture, flows, services, storage, and deployment assumptions that make a product work.",
    ],
    [
      "Build while studying.",
      "Coursework and practical work are part of the same practice: learn the foundations, then test ideas in real projects.",
    ],
  ];
  return `${fieldHero({
    eyebrow: "About / Pratham Pandey",
    lines: ["Built from", "curiosity."],
    tagline:
      "A first-semester BCom student learning business while making things that need both a point of view and a working system.",
    className: "about-hero",
    aside: `<figure class="field-hero__portrait" data-enter="fade-up">${picture("assets/images/pratham-2.jpg", "Pratham Pandey at Fatehpur Sikri in a yellow patterned shirt", "../", manifest, { lazy: false, sizes: "(max-width: 820px) 60vw, 380px" })}</figure>`,
  })}${ticker("Apps / backends / videos / business models / open to internships")}<section class="section about-page"><p class="about-page__lead" data-reveal>I care about useful constraints: what a user needs, what a device can do, and what a product needs to become real.</p><div class="principles">${principles.map(([title, text], i) => `<article class="principle" data-reveal><b>${pad(i + 1)}</b><div><h2>${title}</h2><p>${text}</p></div></article>`).join("")}</div></section><section class="section section-rule about-cta"><span class="eyebrow">Now looking for</span>${heading("An internship", "with room to build.")}<a class="button cta" href="mailto:${e(cfg.person.email)}"><span class="cta__label">Email Pratham</span>${mark("up-right")}</a></section>`;
}

function architecture(arch) {
  const positions = [
    { x: 18, y: 28 },
    { x: 287, y: 28 },
    { x: 287, y: 218 },
    { x: 18, y: 218 },
  ];
  const nodeMap = new Map(
    arch.nodes.map((node, index) => [
      node.id,
      { ...node, ...positions[index] },
    ]),
  );
  const wires = arch.edges
    .map(([from, to, label]) => {
      const a = nodeMap.get(from),
        b = nodeMap.get(to);
      const dx = b.x - a.x,
        dy = b.y - a.y;
      const scale = 1 / Math.max(Math.abs(dx) / 107.5, Math.abs(dy) / 37);
      return `<path class="arch-wire" d="M ${a.x + 107.5 + dx * scale} ${a.y + 37 + dy * scale} L ${b.x + 107.5 - dx * scale} ${b.y + 37 - dy * scale}" marker-end="url(#arch-arrow)"><title>${e(label)}</title></path>`;
    })
    .join("");
  const nodes = arch.nodes
    .map(
      (node, i) =>
        `<g class="arch-node-group" data-node="${node.id}" transform="translate(${positions[i].x}, ${positions[i].y})" aria-label="${e(node.name)}"><g class="arch-node-visual"><rect class="arch-node-box" width="215" height="74" rx="8"></rect><text class="arch-node-tag" x="12" y="20">${e(node.tag)}</text><text class="arch-node-title" x="12" y="42">${e(node.name)}</text><text class="arch-node-sub" x="12" y="58">${e(node.tech)}</text></g></g>`,
    )
    .join("");
  const details = arch.nodes
    .map(
      (node) =>
        `<article class="arch-hud" id="detail-${node.id}" data-detail="${node.id}"><div class="arch-hud__header"><span class="arch-hud__tag">${e(node.tag)}</span><h4 class="arch-hud__name">${e(node.name)}</h4><span class="arch-hud__tech">${e(node.tech)}</span></div><p class="arch-hud__desc">${e(node.desc)}</p><div class="arch-hud__meta-grid"><div class="arch-meta-item"><span>Interface</span><b>${e(node.protocol)}</b></div><div class="arch-meta-item"><span>Design</span><b>${e(node.behavior)}</b></div></div><div class="arch-console-log"><p><span class="log-prompt">Example event:</span> ${e(node.log.replace(/^Example: /, ""))}</p></div></article>`,
    )
    .join("");
  return `<div class="arch-console" id="arch-console" data-reveal><div class="arch-topbar"><div class="arch-badge-group"><span class="arch-spec-pill">${e(arch.specId)}</span><span class="arch-status">ILLUSTRATIVE MODEL</span></div><div class="arch-controls" hidden><div class="arch-views-nav" aria-label="Architecture views">${[
    ["schematic", "Topology"],
    ["pipeline", "Pipeline"],
    ["highlights", "Decisions"],
  ]
    .map(
      ([view, label]) =>
        `<button type="button" class="arch-tab-btn" id="tab-${view}" data-view="${view}">${label}</button>`,
    )
    .join("")}</div></div></div>
    <p class="arch-disclaimer">A documented system model. Walkthroughs are illustrative; they do not contact or verify a live service.</p>
    <section class="arch-view-panel" id="view-schematic"><h3 class="arch-panel-title">Topology</h3><div class="arch-workbench"><div class="arch-canvas-wrap"><div class="arch-diagram-scroll" tabindex="0" role="region" aria-label="System diagram. Scroll horizontally on smaller screens."><svg class="arch-svg-stage" viewBox="0 0 520 320" role="group" aria-label="System components"><defs><marker id="arch-arrow" markerWidth="6" markerHeight="6" refX="5" refY="3" orient="auto"><path d="M0 0 L6 3 L0 6 Z" fill="currentColor"></path></marker></defs>${wires}${nodes}</svg></div><ul class="arch-connections">${arch.edges.map(([from, to, label]) => `<li><b>${e(nodeMap.get(from).name)} → ${e(nodeMap.get(to).name)}</b>: ${e(label)}</li>`).join("")}</ul></div><div class="arch-details">${details}</div></div><p id="node-status" class="sr-only" role="status" aria-atomic="true"></p></section>
    <section class="arch-view-panel" id="view-pipeline"><h3 class="arch-panel-title">Pipeline</h3><div class="arch-pipeline-wrap">${arch.pipeline.map((step) => `<div class="arch-pipeline-step"><b>${step.step}</b><h4>${e(step.name)}</h4><p>${e(step.desc)}</p></div>`).join("")}</div></section>
    <section class="arch-view-panel" id="view-highlights"><h3 class="arch-panel-title">Decisions</h3><div class="arch-highlights-wrap">${arch.highlights.map((item) => `<div class="arch-highlight-card"><span>${e(item.label)}</span><p>${e(item.value)}</p></div>`).join("")}</div></section>
    <div class="arch-demo" hidden><label for="flow-path">Example path</label><select id="flow-path">${arch.flows.map((flow) => `<option value="${flow.steps.join(",")}">${e(flow.name)}</option>`).join("")}</select><button type="button" class="arch-sim-btn" id="run-sim-btn">Show example flow</button><p id="flow-status" role="status" aria-atomic="true"></p></div>
  </div>`;
}

export function projectPage(project, next, manifest) {
  const root = "../../";
  const facts = [
    ["Role", project.role],
    ["Platform", project.platform],
    ["Stack", project.stack.slice(0, 2).join(" + ")],
    ["Timeframe", project.timeframe],
    ["Status", project.status],
  ];
  const screens = project.gallery
    .map((item, i) => {
      const label = typeof item === "string" ? item : item.label;
      return `<article class="screen">${item.image ? `<div class="screen__media">${picture(item.image, `${label} screenshot`, root, manifest)}</div><div class="screen__label"><span>${pad(i + 1)}</span><span>${e(label)}</span></div>` : `<div class="screen__inside"><b>${pad(i + 1)}</b><small>${e(label)}</small><p class="screen__placeholder">Interface concept<br>Screenshot pending</p></div>`}</article>`;
    })
    .join("");
  const links = [
    project.website && ["Visit website", project.website],
    project.download && ["Get on Google Play", project.download],
    project.instagram && ["Project Instagram", project.instagram],
  ].filter(Boolean);
  return `${fieldHero({
    eyebrow: `Case study / ${project.index}`,
    lines: [project.name],
    tagline: project.tagline,
    className: "project-hero",
    extra: `<div class="project-hero__badge" data-enter="fade">${badge(project)}</div><div class="facts" data-enter="facts">${facts.map(([label, value]) => `<div class="fact"><span class="meta-label">${label}</span><b>${e(value)}</b></div>`).join("")}</div>`,
    aside: `<figure class="field-hero__card" data-enter="fade-up"><img src="${root}assets/images/ribbon/cover-${project.slug}.webp" alt="" width="960" height="640" decoding="async"></figure>`,
  })}${ticker(`${project.name} / ${project.tagline}`)}
    <section class="section case-overview"><div><span class="eyebrow">Overview / 01</span>${heading("The problem,", "the idea.")}</div><div><p data-reveal>${e(project.overview)}</p>${project.note ? `<p class="project-note" data-reveal><strong>Note</strong>${e(project.note)}</p>` : ""}</div></section>
    <section class="section section-rule"><h2 class="eyebrow">Key features / 02</h2><ol class="case-feature-list">${project.features.map((feature, i) => `<li data-reveal><span>${pad(i + 1)}</span>${e(feature)}</li>`).join("")}</ol></section>
    ${banner("Screens / 03", "Screen studies")}<section class="section gallery-outer"><h2 class="eyebrow" id="gallery-title">${project.gallery.some((item) => item.image) ? "Interface studies / Real app screenshots" : "Interface concepts / Screenshots pending"}</h2><p class="gallery-hint" id="gallery-help">Scroll horizontally, swipe, or focus the gallery and use the arrow keys to see every screen.</p><div class="gallery-scroll" tabindex="0" role="region" aria-labelledby="gallery-title" aria-describedby="gallery-help"><div class="case-gallery">${screens}</div></div></section>
    <section class="section section-rule architecture"><div><span class="eyebrow">Architecture / 04</span>${heading("Systems", "with a point.")}<p class="diagram-note" data-reveal>${e(project.architecture.note)}</p></div>${architecture(project.architecture)}</section>
    <section class="section section-rule"><h2 class="eyebrow">Tech stack / 05</h2><div class="stack">${project.stack.map((item) => `<span data-reveal>${e(item)}</span>`).join("")}</div></section>
    <section class="section section-rule"><span class="eyebrow">Links / 06</span>${heading("Take a closer", "look.")}<div class="project-links">${links.map(([label, url]) => `<a class="button cta cta--diagonal" href="${e(url)}" target="_blank" rel="noopener noreferrer"><span class="cta__label">${e(label)}</span>${mark("up-right")}</a>`).join("")}${links.length ? "" : "<p>In development — public links coming soon.</p>"}</div></section>
    <a data-transition class="next-project" href="${projectPath(root, next.slug)}" style="--row-field:${next.cover.field};--row-ink:${next.cover.ink}"><small>Next project / ${next.index}</small><span class="next-project__name">${e(next.name)}</span>${mark("up-right", "next-project__mark")}</a>`;
}

export function notFound(base) {
  return fieldHero({
    eyebrow: "404 / Not found",
    lines: ["Wrong page."],
    tagline: "The page you asked for isn’t here.",
    className: "not-found",
    extra: `<a class="button cta" href="${base}index.html"><span class="cta__label">Back to the front page</span>${mark("right")}</a>`,
  });
}
