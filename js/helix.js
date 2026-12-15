/**
 * The home hero's scroll story. The name sits on the field beside a small portrait;
 * scrolling pulls the two lines apart while a ribbon of project cards, bent round a
 * helix, rises through the screen and spins past. When it has gone the three case
 * studies drop into a captioned grid. The section pins its stage for SCREENS screen
 * heights. Reduced motion keeps the pin but fades the hero out and the grid in.
 *
 * Without JavaScript, or until this runs, the same content sits in normal flow.
 */

export const clamp01 = (v) => (v < 0 ? 0 : v > 1 ? 1 : v);
/** 0 before a, 1 after b, linear between. */
export const seg = (p, a, b) => clamp01((p - a) / (b - a));
export const easeInOut = (t) =>
  t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
export const easeOut = (t) => 1 - Math.pow(1 - t, 3);
export const easeSine = (t) => 0.5 - 0.5 * Math.cos(Math.PI * t);

export const SCREENS = 5;

/** Scroll windows of the story, 0 to 1 over the pin. */
export const PHASE = {
  bio: [0, 0.06],
  split: [0.08, 0.36],
  helix: [0.02, 0.62],
  grid: [0.53, 0.63],
  gridStagger: 0.026,
  gridScroll: [0.8, 1],
  // reduced motion: fades in place instead
  calmOut: [0.04, 0.2],
  calmIn: [0.42, 0.58],
};

/** Cards per helix turn, slices per card, and the turn's rise in card heights. */
export const HELIX = {
  perTurn: 7,
  slices: 4,
  pitch: 1.34,
  tiltZ: -17,
  tiltX: -9,
};

/** Headline lines slide apart: line one right, line two left. */
export function headline(p) {
  const t = easeInOut(seg(p, PHASE.split[0], PHASE.split[1]));
  return { l1: t, l2: -t, gone: t >= 1 };
}

/** Where the ribbon is: rise 0 = hidden below, 1 = gone above; spin in radians. */
export function helix(p) {
  const t = seg(p, PHASE.helix[0], PHASE.helix[1]);
  return {
    rise: easeSine(t) * 0.35 + t * 0.65,
    spin: -0.85 * Math.PI + t * 2.1 * Math.PI,
    t,
  };
}

/** Landing progress of grid card i. */
export function gridCard(p, i) {
  const a = PHASE.grid[0] + i * PHASE.gridStagger;
  return easeOut(seg(p, a, a + (PHASE.grid[1] - PHASE.grid[0])));
}

export function gridScroll(p) {
  return easeInOut(seg(p, PHASE.gridScroll[0], PHASE.gridScroll[1]));
}

const px = (v) => v.toFixed(2) + "px";
const motionQuery = matchMedia("(prefers-reduced-motion: reduce)");

export function initHelix(root) {
  const $ = (selector) => root.querySelector(selector);
  const stage = $(".helix__stage");
  const view = $(".helix__view");
  const group = $(".helix__group");
  const screw = $(".helix__screw");
  const l1 = $(".helix__line--1");
  const l2 = $(".helix__line--2");
  const port = $(".helix__port");
  const countEl = $(".helix__count");
  const foot = $(".helix__foot");
  const grid = $(".helix__grid");
  const header = document.querySelector(".shell-header");
  if (!stage || !screw || !l1 || !l2 || !grid) return;

  const S = HELIX.slices;
  // The ribbon's lower end leaves the screen last, while the grid lands, so the
  // covers sit at its upper end and are gone before their tiles arrive.
  const sources = [...screw.querySelectorAll("[data-src]")]
    .map((card) => card.dataset.src)
    .reverse();
  const n = sources.length;
  screw.replaceChildren(
    ...sources.flatMap((src) =>
      Array.from({ length: S * 2 }, () => {
        const slice = document.createElement("span");
        slice.className = "helix__slice";
        slice.style.backgroundImage = `url("${src}")`;
        return slice;
      }),
    ),
  );
  const slices = [...screw.children];
  const cards = [...grid.children];

  // Letters rise one after another, the second line a little behind the first.
  [l1, l2].forEach((line, row) =>
    line.querySelectorAll(".helix__ch").forEach((ch, i) => {
      ch.style.animationDelay = `${(row ? 0.3 : 0.08) + i * 0.045}s`;
    }),
  );

  const L = {
    W: 0,
    H: 0,
    R: 0,
    cw: 0,
    ch: 0,
    pitch: 0,
    dTheta: 0,
    persp: 0,
    zHead: 0,
    cols: 3,
    slot: [],
    tw: 0,
    th: 0,
    gridH: 0,
    top: 0,
    g: 0,
  };
  let cur = 0;
  const shade = new Float32Array(slices.length).fill(-1);

  const layout = () => {
    const W = stage.clientWidth;
    const H = stage.clientHeight;
    if (!W || !H) return;
    L.W = W;
    L.H = H;
    const mobile = W < 720;
    const g = parseFloat(getComputedStyle(foot).paddingLeft) || 24;
    L.g = g;

    // helix
    const U = Math.max(Math.min(W, H * 1.6), H * 0.62);
    L.cw = U * 0.4;
    L.ch = L.cw / 1.5;
    L.dTheta = (Math.PI * 2) / HELIX.perTurn;
    L.R = L.cw / L.dTheta;
    L.pitch = L.ch * HELIX.pitch;
    L.persp = U * 1.05;
    view.style.perspective = px(L.persp);
    const sw = 2 * L.R * Math.sin(L.dTheta / S / 2);
    const dy = (L.pitch * (L.dTheta / S)) / (Math.PI * 2);
    const skew = (Math.atan2(dy, sw) * 180) / Math.PI;
    // Two faces per slice, both readable: the back one is turned round and shows
    // the mirror segment, so the ribbon never shows reversed text.
    for (let k = 0; k < slices.length; k++) {
      const back = k % 2;
      const i = Math.floor(k / (2 * S));
      const j = Math.floor(k / 2) % S;
      const a = i * L.dTheta + (j + 0.5) * (L.dTheta / S);
      const y = -(L.pitch * a) / (Math.PI * 2);
      const el = slices[k];
      // 1px of overlap each side hides the anti-aliasing hairline at every seam
      el.style.width = px(sw + 2);
      el.style.height = px(L.ch);
      el.style.backgroundSize = `${px(sw * S)} ${px(L.ch)}`;
      el.style.backgroundPosition = `${px(1 - (back ? S - 1 - j : j) * sw)} 0px`;
      el.style.transform =
        `rotateY(${((a * 180) / Math.PI).toFixed(3)}deg) translate3d(${px(-sw / 2 - 1)},${px(y - L.ch / 2 + dy / 2)},${px(L.R)}) skewY(${(-skew).toFixed(3)}deg)` +
        (back ? ` translateX(${px(sw + 2)}) rotateY(180deg)` : "");
    }

    // Headline: measured at 100px, then fitted. It sits a little behind the
    // ribbon's front so the near cards pass in front of it; its layout is
    // enlarged by exactly what the perspective takes away, so it renders 1:1.
    L.zHead = -L.R * 0.45;
    const s = L.persp / (L.persp - L.zHead);
    l1.style.fontSize = "100px";
    l2.style.fontSize = "100px";
    const w1 = l1.offsetWidth;
    const w2 = l2.offsetWidth;
    // Anton's cap height and baseline in a line-height: 1 box, as fractions of the size.
    const cap = 0.86;
    const base = 0.925;
    const lead1 = l1.querySelector("[data-lead]");
    const o2 = lead1 ? lead1.offsetWidth / 100 : 0.5;
    const pw = cap * 0.8;
    const gap = 0.06;
    const lg = cap * 0.1;
    const bw = Math.max(w1 / 100 + gap + pw, o2 + w2 / 100);
    const bh = cap * 2 + lg;
    const f = Math.min(
      ((mobile ? 0.9 : 0.8) * W) / bw,
      ((mobile ? 0.36 : 0.47) * H) / bh,
    );
    const capH = cap * f;
    const left = -(bw * f) / 2 + (mobile ? 0 : W * 0.015);
    const topY = H * (mobile ? -0.08 : -0.06) - (bh * f) / 2;
    const place = (el, x, capTop) => {
      el.style.fontSize = px(f / s);
      el.dataset.x = String(x / s);
      el.dataset.y = String((capTop - base * f + capH) / s);
    };
    place(l1, left, topY);
    place(l2, left + o2 * f, topY + capH + lg * f);
    port.style.width = px((pw * f) / s);
    port.style.height = px(capH / s);
    port.dataset.x = String((left + (w1 / 100 + gap) * f) / s);
    port.dataset.y = String(topY / s);
    // the count sits on the second line's baseline, left of it (under it on phones)
    const countH = countEl.offsetHeight;
    const baseline2 = topY + capH * 2 + lg * f;
    countEl.style.left = px(W / 2 + left);
    countEl.style.top = px(
      H / 2 + baseline2 + (mobile ? 22 : -countH - capH * 0.02),
    );

    // grid
    const cols = mobile ? 1 : 3;
    const gx = mobile ? 12 : Math.round(g * 0.9);
    const gy = mobile ? 18 : Math.round(g * 1.2);
    const navH = header ? header.offsetHeight : 0;
    L.cols = cols;
    const capRow = 24;
    const rows = Math.ceil(cards.length / cols);
    L.top = navH + (mobile ? 12 : g * 0.6);
    let tw = (W - 2 * g - (cols - 1) * gx) / cols;
    // On phones the column stack is narrowed until it fits between the bar and the foot.
    const fit = (H - L.top - g - rows * capRow - (rows - 1) * gy) / rows;
    if (tw / 1.5 > fit) tw = fit * 1.5;
    L.tw = tw;
    L.th = tw / 1.5;
    L.gridH = rows * (L.th + capRow) + (rows - 1) * gy;
    const x0 = (W - (cols * tw + (cols - 1) * gx)) / 2;
    L.slot = cards.map((_, i) => ({
      x: x0 + (i % cols) * (tw + gx),
      y: Math.floor(i / cols) * (L.th + capRow + gy),
    }));
    cards.forEach((card) => {
      const img = card.firstElementChild;
      img.style.width = px(L.tw);
      img.style.height = px(L.th);
      card.style.width = px(L.tw);
    });
    draw(true);
  };

  let landed = null;
  const draw = (force) => {
    const p = cur;
    const { W, H } = L;
    if (!W) return;
    const calm = motionQuery.matches;

    // headline + chrome
    const hd = headline(p);
    const out = calm ? 1 - seg(p, PHASE.calmOut[0], PHASE.calmOut[1]) : 1;
    const shift = W * 0.95;
    const z = L.zHead;
    const s = L.persp / (L.persp - z);
    const setHead = (el, dx) => {
      const x = Number(el.dataset.x) + dx / s;
      const y = Number(el.dataset.y);
      el.style.transform = `translate3d(${px(x)},${px(y)},${px(z)})`;
      el.style.opacity = calm ? String(out) : hd.gone ? "0" : "1";
    };
    setHead(l1, calm ? 0 : hd.l1 * shift);
    setHead(port, calm ? 0 : hd.l1 * shift);
    setHead(l2, calm ? 0 : hd.l2 * shift);
    const bioT = calm ? 1 - out : seg(p, PHASE.bio[0], PHASE.bio[1]);
    foot.style.opacity = String(1 - bioT);
    foot.style.transform = `translateY(${px(bioT * 40)})`;
    const cT = calm ? 1 - out : seg(p, PHASE.split[0], PHASE.split[0] + 0.08);
    countEl.style.opacity = String(1 - cT);
    countEl.style.transform = `translateX(${px(-cT * 30)})`;

    // helix
    const hx = helix(p);
    if (calm || hx.t <= 0 || hx.t >= 1) {
      group.style.visibility = "hidden";
    } else {
      group.style.visibility = "visible";
      const span = (L.pitch * ((n - 1) * L.dTheta)) / (Math.PI * 2);
      const reach = H / 2 + span / 2 + L.ch * 1.6;
      const rise = reach - hx.rise * 2 * reach;
      const phi = hx.spin;
      const screwY = -(L.pitch * phi) / (Math.PI * 2);
      const centre = -(span / 2) + screwY;
      group.style.transform = `translate3d(${px(-W * 0.04)},${px(rise - centre)},${px(-L.R)}) rotateZ(${HELIX.tiltZ}deg) rotateX(${HELIX.tiltX}deg)`;
      screw.style.transform = `rotateY(${((phi * 180) / Math.PI).toFixed(3)}deg) translateY(${px(screwY)})`;
      for (let k = 0; k < slices.length; k++) {
        const i = Math.floor(k / (2 * S));
        const j = Math.floor(k / 2) % S;
        const a = i * L.dTheta + (j + 0.5) * (L.dTheta / S) + phi;
        const c = k % 2 ? -Math.cos(a) : Math.cos(a);
        if (c < -0.05) continue;
        const b = 0.66 + 0.34 * Math.max(0, c);
        if (force || Math.abs(b - shade[k]) > 0.015) {
          shade[k] = b;
          slices[k].style.filter = `brightness(${b.toFixed(3)})`;
        }
      }
    }

    // grid
    const scrollY = gridScroll(p);
    const avail = H - L.top - L.g;
    const landY = H * 0.4;
    const endY =
      L.gridH <= avail ? L.top + (avail - L.gridH) / 2 : H - L.g - L.gridH;
    const baseY = landY + (endY - landY) * scrollY;
    let all = true;
    for (let i = 0; i < cards.length; i++) {
      const el = cards[i];
      const slot = L.slot[i];
      const t = calm
        ? seg(p, PHASE.calmIn[0], PHASE.calmIn[1])
        : gridCard(p, i);
      if (t < 0.98) all = false;
      if (t <= 0) {
        el.style.opacity = "0";
        continue;
      }
      const img = el.firstElementChild;
      const cap = el.lastElementChild;
      if (calm) {
        el.style.opacity = String(t);
        el.style.transform = `translate(${px(slot.x)},${px(baseY + slot.y)})`;
        el.style.width = px(L.tw);
        img.style.width = px(L.tw);
        img.style.height = px(L.th);
        img.style.filter = "";
        cap.style.opacity = "1";
        continue;
      }
      // From the edge where the ribbon left, larger and tipped back. Each card
      // arrives from its own side, so none crosses a landed one.
      const k = 1 - t;
      const grow = 1 + 0.4 * k;
      const w = L.tw * grow;
      const h = L.th * grow;
      const row = Math.floor(i / L.cols);
      const col = i % L.cols;
      const sx = slot.x - (w - L.tw) / 2;
      const sy = baseY + slot.y;
      let fromX = sx;
      let fromY = sy;
      if (row > 0) fromY = H + h * 0.1;
      else if (L.cols === 1) fromY = -h * 1.05;
      else if (col === 0) fromX = -w * 1.05;
      else if (col === L.cols - 1) fromX = W + w * 0.05;
      else fromY = -h * 1.05;
      const x = sx + (fromX - sx) * k;
      const y = sy + (fromY - sy) * k;
      img.style.width = px(w);
      img.style.height = px(h);
      el.style.width = px(w);
      el.style.opacity = String(Math.min(1, t * 3));
      img.style.filter = k > 0.01 ? `blur(${(k * 7).toFixed(2)}px)` : "";
      el.style.transform = `translate(${px(x)},${px(y)}) perspective(${px(L.persp)}) rotateX(${(k * 16).toFixed(2)}deg)`;
      cap.style.opacity = String(seg(t, 0.8, 1));
    }
    // The tiles are links: they take the pointer and the keyboard once they have landed.
    if (all !== landed) {
      landed = all;
      grid.inert = !all;
      root.toggleAttribute("data-landed", all);
    }
  };

  // ---- scroll and loop ----
  const target = () => {
    const r = root.getBoundingClientRect();
    const run = r.height - stage.offsetHeight;
    return run > 0 ? clamp01(-r.top / run) : 0;
  };
  let raf = 0;
  let last = performance.now();
  let visible = true;
  const tick = (now) => {
    const dt = Math.min(64, now - last);
    last = now;
    const goal = target();
    if (motionQuery.matches) cur = goal;
    else {
      cur += (goal - cur) * (1 - Math.exp(-dt / 110));
      if (Math.abs(goal - cur) < 0.00005) cur = goal;
    }
    draw();
    raf = visible ? requestAnimationFrame(tick) : 0;
  };
  // the loop sleeps while the scene is off screen
  new IntersectionObserver((entries) => {
    visible = entries[entries.length - 1].isIntersecting;
    if (visible && !raf) {
      last = performance.now();
      raf = requestAnimationFrame(tick);
    }
  }).observe(root);
  motionQuery.addEventListener("change", () => draw(true));

  root.style.setProperty("--helix-screens", String(SCREENS + 1));
  root.dataset.ready = "true";
  new ResizeObserver(() => layout()).observe(stage);
  layout();
  cur = target();
  draw(true);
  raf = requestAnimationFrame(tick);
  return { layout, draw, set: (p) => ((cur = p), draw(true)) };
}
