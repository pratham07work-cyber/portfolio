// Each project's flat cover illustration, shared by the ribbon cards and the case studies.
const COVER_ART = {
  capsule: (c) =>
    `<rect width="100" height="139" fill="${c.cover}"/><circle cx="74" cy="58" r="9" fill="#fbf0c9"/><g fill="${c.spine}" opacity="0.55"><circle cx="20" cy="66" r="1.6"/><circle cx="30" cy="124" r="1.6"/><circle cx="84" cy="122" r="1.6"/><circle cx="58" cy="70" r="1.2"/></g><g transform="rotate(-28 50 96)"><path d="M50 82H34a14 14 0 0 0 0 28h16Z" fill="${c.spine}"/><path d="M50 82h16a14 14 0 0 1 0 28H50Z" fill="#fff8dd"/><rect x="30" y="87" width="14" height="3" rx="1.5" fill="#fff" opacity="0.45"/></g>`,
  cloud: (c) =>
    `<rect width="100" height="139" fill="${c.cover}"/><g fill="none" stroke="${c.spine}" stroke-linecap="round" stroke-width="2.6"><path d="M36 74a20 20 0 0 1 28 0" opacity="0.35"/><path d="M41 80a12 12 0 0 1 18 0" opacity="0.65"/></g><circle cx="50" cy="86" r="2.4" fill="${c.spine}"/><rect x="35" y="94" width="30" height="45" rx="6" fill="#f3f8ff" stroke="#9dbcea" stroke-width="2"/><rect x="41" y="102" width="18" height="2.4" rx="1.2" fill="#9dbcea"/><rect x="41" y="108" width="12" height="2.4" rx="1.2" fill="#c3d6f3"/><rect x="0" y="128" width="100" height="11" fill="#bcd2f3"/>`,
  convert: (c) =>
    `<rect width="100" height="139" fill="${c.cover}"/><rect x="14" y="84" width="24" height="24" rx="4" fill="${c.spine}"/><path d="M45 96h12m-5-6 6 6-6 6" fill="none" stroke="${c.spine}" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/><circle cx="76" cy="96" r="13" fill="#c2b2f1"/><circle cx="76" cy="96" r="5" fill="#f4f0ff"/><rect x="0" y="122" width="100" height="17" fill="#d3c8f1"/>`,
};

export const coverArt = (
  project,
  viewBox = "0 0 100 139",
  className = "cover-art",
  fit = "xMidYMid slice",
) =>
  `<svg class="${className}" viewBox="${viewBox}" preserveAspectRatio="${fit}" aria-hidden="true" focusable="false">${COVER_ART[project.cover.art](project.cover.colors)}</svg>`;

/**
 * The ribbon of 3:2 cards that spins through the home hero, in order. Covers come
 * first because the grid uses them. Only "screens" cards hold real screenshots;
 * the rest are drawn from each case study's own copy and system model.
 */
export const RIBBON = [
  ["cover", "meme-capsule"],
  ["cover", "easy-storage-cloud"],
  ["cover", "convertix"],
  ["screens-a", "meme-capsule"],
  ["system", "easy-storage-cloud"],
  ["portrait", ""],
  ["pipeline", "convertix"],
  ["screens-b", "meme-capsule"],
  ["pipeline", "easy-storage-cloud"],
  ["system", "convertix"],
  ["system", "meme-capsule"],
  ["about", ""],
].map(([kind, slug]) => ({
  kind,
  slug,
  src: `assets/images/ribbon/${kind}${slug ? `-${slug}` : ""}.webp`,
}));
