// Renders the home ribbon's 3:2 cards (scripts/art.mjs lists them) with headless
// Chromium, then writes them as WebP. Run with `npm run ribbon` after content changes.
import { chromium } from "@playwright/test";
import sharp from "sharp";
import { readFile, mkdir } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import { resolve } from "node:path";
import { SITE_CONFIG as cfg } from "../js/config.js";
import { RIBBON, coverArt } from "./art.mjs";

const root = fileURLToPath(new URL("../", import.meta.url));
const W = 720;
const H = 480;
const e = (value) =>
  String(value).replace(
    /[&<>"]/g,
    (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c],
  );
const dataURI = async (path) =>
  `data:image/jpeg;base64,${(await readFile(resolve(root, path))).toString("base64")}`;
const project = (slug) => cfg.projects.find((p) => p.slug === slug);
const shot = (p, name) =>
  p.gallery.find((item) => item.image?.includes(name)).image;

const CSS = `
*{box-sizing:border-box;margin:0}
body{width:${W}px;height:${H}px;overflow:hidden;font-family:'Inter Tight',sans-serif;-webkit-font-smoothing:antialiased}
.card{position:relative;width:${W}px;height:${H}px;overflow:hidden;padding:28px;display:flex;flex-direction:column}
.display{font-family:Anton,Impact,sans-serif;font-weight:400;text-transform:uppercase;line-height:.92;letter-spacing:-.005em}
.label{font-size:13px;font-weight:700;letter-spacing:.03em;text-transform:uppercase;line-height:1}
.row{display:flex;justify-content:space-between;align-items:flex-end;gap:16px}
.phone{border:5px solid #101010;border-radius:24px;overflow:hidden;background:#101010;box-shadow:0 18px 40px -18px rgb(0 0 0/.55)}
.phone img{display:block;width:100%;height:100%;object-fit:cover}
.art{border-radius:16px;overflow:hidden}
.art svg{display:block;width:100%;height:100%}
.node{border:2px solid currentColor;border-radius:10px;padding:12px 14px;display:flex;flex-direction:column;gap:6px;background:rgb(255 255 255/.5)}
.node small{font-size:11px;font-weight:700;letter-spacing:.04em;opacity:.6}
.node b{font-size:19px;font-weight:700;line-height:1.1}
.node span{font-size:13px;font-weight:500;opacity:.75}
.node p{margin-top:auto;font-size:12px;line-height:1.35;font-weight:500;color:#171412;opacity:.7;display:-webkit-box;-webkit-line-clamp:4;-webkit-box-orient:vertical;overflow:hidden}
.step{border-top:2px solid currentColor;padding-top:12px;display:flex;flex-direction:column;gap:8px}
.step b{font-family:Anton,sans-serif;font-weight:400;font-size:44px;line-height:1}
.step strong{font-size:17px;line-height:1.15}
.step p{font-size:13px;line-height:1.3;opacity:.8;font-weight:500}
`;

async function card({ kind, slug }) {
  const p = slug ? project(slug) : null;
  if (kind === "cover") {
    const right =
      slug === "meme-capsule"
        ? `<div class="phone" style="position:absolute;right:56px;top:40px;width:176px;height:380px;transform:rotate(6deg)"><img src="${await dataURI(shot(p, "home-screen"))}"></div>`
        : `<div class="art" style="position:absolute;right:28px;top:28px;width:190px;height:166px">${coverArt(p, "0 52 100 87")}</div>`;
    return `<div class="card" style="background:${p.cover.field};color:${p.cover.ink}">
      <div class="row label"><span>Case study ${p.index}</span></div>
      ${right}
      <div style="margin-top:auto;max-width:520px">
        <h1 class="display" style="font-size:96px">${e(p.name).replace(/ (?=\S+$)/, "<br>")}</h1>
        <p style="font-size:19px;font-weight:600;margin-top:16px;line-height:1.2">${e(p.tagline)}</p>
        <p class="label" style="margin-top:16px;opacity:.75">${e(p.platform)} / ${e(p.status)}</p>
      </div></div>`;
  }
  if (kind.startsWith("screens")) {
    const names =
      kind === "screens-a"
        ? ["loading-screen", "home-screen", "meme-loaded"]
        : ["vault", "moodboards"];
    const phones = await Promise.all(
      names.map(
        async (name, i) =>
          `<div class="phone" style="width:150px;height:322px;transform:translateY(${i % 2 ? -14 : 10}px) rotate(${(i - (names.length - 1) / 2) * 4}deg)"><img src="${await dataURI(shot(p, name))}"></div>`,
      ),
    );
    const dark = kind === "screens-a";
    return `<div class="card" style="background:${dark ? "#131313" : "#f4c300"};color:${dark ? "#f4c300" : "#22113a"}">
      <div class="row label"><span>${e(p.name)}</span><span>Real app screens</span></div>
      <div style="flex:1;display:flex;align-items:center;justify-content:${dark ? "center" : "flex-end"};gap:22px;padding-right:${dark ? 0 : 24}px">${phones.join("")}</div>
      ${dark ? "" : `<h2 class="display" style="position:absolute;left:28px;bottom:28px;font-size:84px;max-width:330px">One tap.<br>One meme.</h2>`}
    </div>`;
  }
  if (kind === "system") {
    const nodes = p.architecture.nodes
      .map(
        (n) =>
          `<div class="node"><small>${e(n.tag)}</small><b>${e(n.name)}</b><span>${e(n.tech)}</span><p>${e(n.desc)}</p></div>`,
      )
      .join("");
    return `<div class="card" style="background:#f7f3ee;color:${p.cover.field === "#1e1535" ? "#1e1535" : p.cover.field}">
      <div class="row label"><span>${e(p.name)}</span><span>System model / illustrative</span></div>
      <div style="flex:1;display:grid;grid-template-columns:1fr 1fr;gap:18px;margin-top:22px">${nodes}</div>
    </div>`;
  }
  if (kind === "pipeline") {
    const steps = p.architecture.pipeline
      .map(
        (s) =>
          `<div class="step"><b>${e(s.step)}</b><strong>${e(s.name)}</strong><p>${e(s.desc)}</p></div>`,
      )
      .join("");
    return `<div class="card" style="background:${p.cover.field};color:${p.cover.ink}">
      <div class="row label"><span>${e(p.name)}</span><span>How it works</span></div>
      <h2 class="display" style="font-size:72px;margin-top:20px">${e(p.name)}</h2>
      <div style="margin-top:auto;display:grid;grid-template-columns:repeat(4,1fr);gap:16px">${steps}</div>
    </div>`;
  }
  if (kind === "portrait") {
    return `<div class="card" style="background:${cfg.hero.field};color:${cfg.hero.ink};padding:0;flex-direction:row">
      <img src="${await dataURI("assets/images/pratham-1.jpg")}" style="width:300px;height:100%;object-fit:cover;object-position:50% 20%">
      <div style="flex:1;padding:28px;display:flex;flex-direction:column">
        <span class="label">${e(cfg.hero.status.label)} / ${e(cfg.hero.status.detail)}</span>
        <h2 class="display" style="font-size:104px;margin-top:auto">${cfg.person.name.split(" ").map(e).join("<br>")}</h2>
        <p class="label" style="margin-top:18px">Apps / backends / videos / business models</p>
      </div></div>`;
  }
  // about
  return `<div class="card" style="background:#f7f3ee;color:#171412;padding:0;flex-direction:row">
    <div style="flex:1;padding:28px;display:flex;flex-direction:column">
      <span class="label">About</span>
      <h2 class="display" style="font-size:92px;margin-top:auto;color:${cfg.hero.field}">Built from<br>curiosity.</h2>
      <p style="font-size:17px;font-weight:600;margin-top:16px;line-height:1.25;max-width:330px">Learning business while making things that need a point of view and a working system.</p>
    </div>
    <img src="${await dataURI("assets/images/pratham-2.jpg")}" style="width:300px;height:100%;object-fit:cover">
  </div>`;
}

await mkdir(resolve(root, "assets/images/ribbon"), { recursive: true });
const browser = await chromium.launch({ channel: "chromium" });
const page = await browser.newPage({
  viewport: { width: W, height: H },
  deviceScaleFactor: 2,
});
for (const item of RIBBON) {
  await page.setContent(
    `<!doctype html><html><head><link href="https://fonts.googleapis.com/css2?family=Anton&family=Inter+Tight:wght@500;600;700&display=block" rel="stylesheet"><style>${CSS}</style></head><body>${await card(item)}</body></html>`,
    { waitUntil: "networkidle" },
  );
  await page.evaluate(() => document.fonts.ready);
  const png = await page.screenshot({ type: "png" });
  const info = await sharp(png)
    .resize({ width: 960 })
    .webp({ quality: 80, effort: 6 })
    .toFile(resolve(root, item.src));
  console.log(`${item.src} ${info.width}x${info.height} ${info.size} bytes`);
}
await browser.close();
