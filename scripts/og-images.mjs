#!/usr/bin/env node
/**
 * Generates the branded social share (Open Graph) image for every page:
 * public/og/<page>.jpg at 1200×630, plus src/data/og-images.ts, which
 * pageHead() reads so each page's og:image / twitter:image points at its card.
 *
 * Each card uses the page's own hero photo, its H1 (and keyword subtitle),
 * the white RAS logo and the brand typefaces, so cards stay in step with the
 * site. Re-run after changing a page's headline or hero photo:
 *
 *   npm run dev                     # in another terminal
 *   node scripts/og-images.mjs      # or: node scripts/og-images.mjs http://localhost:8081
 *
 * Needs Google Chrome (set CHROME_PATH if it isn't in the default location).
 * Published blog articles get a card too (from /blog/sitemap.xml), used only
 * while the article's headline matches; renamed or new articles share their
 * cover photo until this is re-run. Job postings use the Careers card.
 */
import { spawn } from "node:child_process";
import { createHash } from "node:crypto";
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
const BASE = (process.argv[2] ?? "http://localhost:8081").replace(/\/$/, "");
const CHROME =
  process.env.CHROME_PATH ?? "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome";
const WIDTH = 1200;
const HEIGHT = 630;

/**
 * Per-page card settings. Title and subtitle come from the page's H1 unless
 * given here; the photo comes from the page's og:image unless given here.
 */
const PAGES = {
  "/": {
    variant: "home",
    eyebrow: "Complex challenges. Real solutions.",
    title: "Built for what’s next.",
    image: "/images/hero-video-poster.jpg",
    position: "72% center",
  },
  "/capabilities": {
    eyebrow: "Services & capabilities",
    subtitle: "Facility, construction, civil, water & 24/7 emergency services",
    image: "/images/field/crane-lift-wide.jpg",
  },
  "/capabilities/facility-support-services": {
    eyebrow: "Capabilities",
    subtitle: "O&M, repairs, renovations & facility sustainment",
  },
  "/capabilities/construction-renovation": {
    eyebrow: "Capabilities",
    subtitle: "Commercial, institutional, design-build & tenant improvements",
  },
  "/capabilities/civil-utility-infrastructure": {
    eyebrow: "Capabilities",
    subtitle: "Site work, underground utilities, earthwork & grading",
  },
  "/capabilities/stormwater-water-systems": {
    eyebrow: "Capabilities",
    subtitle: "Water & wastewater systems, reuse, pump stations & pipelines",
  },
  "/capabilities/emergency-response": {
    eyebrow: "Capabilities",
    subtitle: "24/7/365 response, disaster recovery & infrastructure failure",
  },
  "/capabilities/operations-maintenance": {
    eyebrow: "Capabilities",
    subtitle: "Preventive & reactive maintenance, facility reliability",
  },
  "/capabilities/expeditionary-oconus-support": {
    eyebrow: "Capabilities",
    subtitle: "Remote, contingency, expeditionary & international support",
  },
  "/capabilities/program-project-management": {
    eyebrow: "Capabilities",
    subtitle: "Multi-site programs, stakeholder coordination, schedule & budget",
  },
  "/divisions": { eyebrow: "Six divisions", image: "/images/field/crew-briefing-sunrise.jpg" },
  "/divisions/safety": { eyebrow: "RAS Division", image: "/images/ras/safety-rescue.jpg" },
  "/divisions/services": {
    eyebrow: "RAS Division",
    image: "/images/ras/facility-maintenance-6.jpg",
  },
  "/divisions/specialty": { eyebrow: "RAS Division" },
  "/divisions/strategic": { eyebrow: "RAS Division" },
  "/divisions/support": {
    eyebrow: "RAS Division",
    image: "/images/field/crew-teamwork-loading.jpg",
  },
  "/divisions/sustainables": {
    eyebrow: "RAS Division",
    image: "/images/field/wastewater-plant-wide.jpg",
  },
  "/markets": { eyebrow: "Markets we serve", image: "/images/field/crew-trio-golden-hour.jpg" },
  "/markets/commercial-industrial": { eyebrow: "Markets we serve" },
  "/markets/federal-defense": { eyebrow: "Markets we serve" },
  "/markets/infrastructure": { eyebrow: "Markets we serve" },
  "/markets/sustainability": { eyebrow: "Markets we serve" },
  "/about-us": { eyebrow: "About RAS", subtitle: "17+ years of proven performance, nationwide" },
  "/why-choose-us": {
    eyebrow: "Why choose RAS",
    subtitle: "Licensed, bonded & insured · Safety-first · Nationwide coverage",
    image: "/images/field/ras-truck-crew.jpg",
  },
  "/contact": {
    eyebrow: "Contact",
    subtitle:
      "Corporate offices in Anaheim, CA & Gainesville, GA · Satellite offices in ID, TX & FL",
  },
  "/careers": {
    eyebrow: "Careers",
    subtitle: "Open positions nationwide · Apply in minutes",
    image: "/images/field/crew-conversation.jpg",
  },
  "/blog": {
    eyebrow: "RAS Insights",
    subtitle: "Practical guidance on facilities, infrastructure & emergency response",
    image: "/images/field/pump-crew-rigging.jpg",
  },
  "/site-map": {
    eyebrow: "Site map",
    title: "Every page, one place.",
    subtitle: "Divisions, capabilities, markets & company information",
    image: "/images/field/golden-hour-walkthrough.jpg",
  },
  "/privacy-policy": {
    eyebrow: "Legal",
    subtitle: "How we collect, use & protect your information",
    image: "/images/field/site-briefing-team.jpg",
  },
  "/terms-conditions": {
    eyebrow: "Legal",
    subtitle: "The terms that govern use of our website",
    image: "/images/field/plant-walkthrough.jpg",
  },
  "/accessibility": {
    eyebrow: "Accessibility",
    subtitle: "A website built to be usable by everyone",
    image: "/images/field/operator-briefing.jpg",
  },
};

const fileFor = (path) => (path === "/" ? "home" : path.slice(1).replace(/\//g, "--"));

const decode = (text) =>
  text
    .replace(/<br\s*\/?>/g, " ")
    .replace(/<[^>]+>/g, "")
    .replace(/&amp;/g, "&")
    .replace(/&#x27;|&#39;/g, "’")
    .replace(/&quot;/g, '"')
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/\s+/g, " ")
    .trim();

const escape = (text) =>
  text.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

/** Published articles, with their category and cover photo. */
async function articlePages() {
  const xml = await (await fetch(BASE + "/blog/sitemap.xml")).text();
  const paths = [...xml.matchAll(/<loc>([^<]+)<\/loc>/g)]
    .map((match) => new URL(match[1]).pathname)
    .filter((path) => path.startsWith("/blog/"));
  const pages = {};
  for (const path of paths) {
    const html = await (await fetch(BASE + path)).text();
    const section = html.match(/property="article:section" content="([^"]+)"/)?.[1];
    // The cover photo from the article's structured data (og:image may be this card).
    const cover = html
      .match(/"@type":"BlogPosting"[\s\S]*?"image":\{"@type":"ImageObject","url":"([^"]+)"/)?.[1]
      ?.replace(/^https?:\/\/[^/]+/, "");
    pages[path] = {
      variant: "article",
      eyebrow: section ? `RAS Insights · ${decode(section)}` : "RAS Insights",
      image: cover,
    };
  }
  return pages;
}

/** Reads the page's H1 (title + keyword subtitle) and current og:image. */
async function readPage(path) {
  const html = await (await fetch(BASE + path)).text();
  const h1 = html.match(/<h1[^>]*>([\s\S]*?)<\/h1>/)?.[1] ?? "";
  const spans = [...h1.matchAll(/<span class="[^"]*\bblock\b[^"]*"[^>]*>([\s\S]*?)<\/span>/g)].map(
    (match) => decode(match[1]),
  );
  const image = html
    .match(/property="og:image" content="([^"]+)"/)?.[1]
    ?.replace(/^https?:\/\/[^/]+/, "");
  return { title: spans[0] ?? decode(h1), subtitle: spans[1], image };
}

function cardHtml({ variant, eyebrow, title, subtitle, image, position }) {
  const home = variant === "home";
  return `<!doctype html><html><head><meta charset="utf-8"><style>
@font-face{font-family:"Barlow";font-weight:500;src:url(/fonts/barlow-normal-500.woff2) format("woff2")}
@font-face{font-family:"Barlow";font-weight:600;src:url(/fonts/barlow-normal-600.woff2) format("woff2")}
@font-face{font-family:"Barlow Condensed";font-weight:600;src:url(/fonts/barlow-condensed-normal-600.woff2) format("woff2")}
@font-face{font-family:"Barlow Condensed";font-weight:700;src:url(/fonts/barlow-condensed-normal-700.woff2) format("woff2")}
*{box-sizing:border-box;margin:0;padding:0}
html,body{width:${WIDTH}px;height:${HEIGHT}px;overflow:hidden;background:#0f1830}
.card{position:relative;width:100%;height:100%;color:#fff;font-family:"Barlow",sans-serif}
.bg{position:absolute;inset:0;width:100%;height:100%;object-fit:cover;object-position:${position ?? "center"}}
.shade{position:absolute;inset:0;background:
  linear-gradient(90deg,rgba(15,24,48,.97) 0%,rgba(15,24,48,.92) ${home ? 30 : 38}%,rgba(15,24,48,${home ? 0.35 : 0.55}) ${home ? 60 : 68}%,rgba(15,24,48,${home ? 0.05 : 0.2}) 100%),
  linear-gradient(0deg,rgba(15,24,48,.85) 0%,rgba(15,24,48,0) 30%)}
.topbar{position:absolute;top:0;left:0;right:0;height:8px;background:linear-gradient(90deg,#c8102e 0 160px,#334a76 160px)}
.logo{position:absolute;top:52px;left:72px;height:${home ? 78 : 64}px}
.content{position:absolute;left:72px;top:${home ? 152 : 158}px;width:${home ? 720 : 680}px}
.eyebrow{display:flex;align-items:center;gap:14px;font-family:"Barlow Condensed";font-weight:600;font-size:23px;letter-spacing:.24em;text-transform:uppercase;color:#b9c0d8}
.eyebrow:before{content:"";width:34px;height:3px;background:#c8102e}
h1{margin-top:16px;font-family:"Barlow Condensed";font-weight:700;text-transform:uppercase;line-height:.95;letter-spacing:-.005em;font-size:${home ? 108 : 96}px;text-wrap:balance}
.rule{margin-top:24px;width:64px;height:5px;background:#b9c0d8}
.sub{margin-top:22px;font-family:"Barlow Condensed";font-weight:600;font-size:${home ? 27 : 28}px;line-height:1.2;letter-spacing:.08em;text-transform:uppercase;color:#b9c0d8;text-wrap:balance}
.foot{position:absolute;left:72px;right:72px;bottom:38px;display:flex;justify-content:space-between;align-items:center;font-family:"Barlow Condensed";font-weight:600;font-size:22px;letter-spacing:.14em;text-transform:uppercase}
.foot .url{color:#fff}
.foot .phone{display:flex;align-items:center;gap:12px;color:#fff}
.foot .phone i{font-style:normal;background:#c8102e;padding:5px 11px 4px;font-size:18px;letter-spacing:.16em}
</style></head><body><div class="card">
<img class="bg" src="${image}" alt="">
<div class="shade"></div><div class="topbar"></div>
<img class="logo" src="/brand/ras-logo-white.svg" alt="">
<div class="content">
  <p class="eyebrow">${escape(eyebrow)}</p>
  <h1 id="title">${escape(title)}</h1>
  <div class="rule"></div>
  ${subtitle ? `<p class="sub" id="sub">${escape(subtitle)}</p>` : ""}
</div>
<div class="foot"><span class="url">${home ? "17+ years · Nationwide · NMSDC certified MBE" : "rightanglesolutionsinc.com"}</span><span class="phone"><i>24/7</i>(855) 218-0440</span></div>
</div></body></html>`;
}

/* --------------------------------------------------------- Chrome (CDP) -- */

async function openChrome() {
  const port = 9300 + Math.floor(Math.random() * 400);
  const profile = mkdtempSync(join(tmpdir(), "ras-og-"));
  const chrome = spawn(
    CHROME,
    [
      "--headless=new",
      "--disable-gpu",
      "--hide-scrollbars",
      `--remote-debugging-port=${port}`,
      `--user-data-dir=${profile}`,
      "about:blank",
    ],
    { stdio: "ignore" },
  );
  let socket;
  for (let attempt = 0; attempt < 80 && !socket; attempt++) {
    try {
      const targets = await (await fetch(`http://127.0.0.1:${port}/json`)).json();
      const page = targets.find((target) => target.type === "page");
      if (page) socket = new WebSocket(page.webSocketDebuggerUrl);
    } catch {
      /* not up yet */
    }
    if (!socket) await new Promise((resolve) => setTimeout(resolve, 150));
  }
  if (!socket) throw new Error(`Couldn't start Chrome at ${CHROME}`);
  await new Promise((resolve) => socket.addEventListener("open", resolve));
  let id = 0;
  const pending = new Map();
  socket.addEventListener("message", (event) => {
    const message = JSON.parse(event.data);
    if (message.id && pending.has(message.id)) {
      pending.get(message.id)(message);
      pending.delete(message.id);
    }
  });
  const send = (method, params = {}) =>
    new Promise((resolve) => {
      const next = ++id;
      pending.set(next, resolve);
      socket.send(JSON.stringify({ id: next, method, params }));
    });
  const close = async () => {
    socket.close();
    const exited = new Promise((resolve) => chrome.once("exit", resolve));
    chrome.kill();
    await exited;
    try {
      rmSync(profile, { recursive: true, force: true, maxRetries: 5, retryDelay: 200 });
    } catch {
      /* a temp folder left behind is harmless */
    }
  };
  return { send, close };
}

/** Shrinks the headline until it fits in at most three lines. */
const FIT = `(async () => {
  await document.fonts.ready;
  await Promise.all([...document.images].map((img) => img.complete ? 0 : new Promise((r) => { img.onload = img.onerror = r; })));
  const title = document.getElementById("title");
  let size = parseFloat(getComputedStyle(title).fontSize);
  const lines = () => Math.round(title.getBoundingClientRect().height / (size * 0.95));
  while ((lines() > 3 || title.scrollWidth > title.clientWidth) && size > 52) {
    size -= 2;
    title.style.fontSize = size + "px";
  }
  const sub = document.getElementById("sub");
  if (sub) {
    let subSize = parseFloat(getComputedStyle(sub).fontSize);
    while (sub.getBoundingClientRect().height > subSize * 1.2 * 2 + 2 && subSize > 20) {
      subSize -= 1;
      sub.style.fontSize = subSize + "px";
    }
  }
  // Keep the whole block clear of the footer line.
  const content = document.querySelector(".content");
  const limit = ${HEIGHT} - 96;
  while (content.getBoundingClientRect().bottom > limit && size > 52) {
    size -= 2;
    title.style.fontSize = size + "px";
  }
  if (sub) {
    let subSize = parseFloat(getComputedStyle(sub).fontSize);
    while (content.getBoundingClientRect().bottom > limit && subSize > 20) {
      subSize -= 1;
      sub.style.fontSize = subSize + "px";
    }
  }
  return size;
})()`;

/* ----------------------------------------------------------------- Run -- */

const outDir = join(ROOT, "public/og");
mkdirSync(outDir, { recursive: true });
const { send, close } = await openChrome();
await send("Runtime.enable");
await send("Emulation.setDeviceMetricsOverride", {
  width: WIDTH,
  height: HEIGHT,
  deviceScaleFactor: 1,
  mobile: false,
});

const manifest = {};
try {
  const all = { ...PAGES, ...(await articlePages()) };
  for (const [path, settings] of Object.entries(all)) {
    const page = await readPage(path);
    const card = {
      variant: settings.variant,
      eyebrow: settings.eyebrow,
      title: settings.title ?? page.title,
      subtitle: settings.subtitle ?? page.subtitle,
      image: settings.image ?? page.image ?? "/images/hero-site-lead.jpg",
      position: settings.position,
    };
    // Same-origin blank page, so fonts and photos load from the dev server.
    await send("Page.navigate", { url: `${BASE}/llms.txt` });
    await new Promise((resolve) => setTimeout(resolve, 400));
    await send("Runtime.evaluate", {
      expression: `document.open();document.write(${JSON.stringify(cardHtml(card))});document.close();`,
    });
    await send("Runtime.evaluate", { expression: FIT, awaitPromise: true });
    const shot = await send("Page.captureScreenshot", { format: "jpeg", quality: 88 });
    const bytes = Buffer.from(shot.result.data, "base64");
    const file = `${fileFor(path)}.jpg`;
    writeFileSync(join(outDir, file), bytes);
    const version = createHash("sha1").update(bytes).digest("hex").slice(0, 8);
    manifest[path] = {
      src: `/og/${file}?v=${version}`,
      alt: `${card.title.replace(/\.$/, "")}${card.subtitle ? ` — ${card.subtitle}` : ""} | Right Angle Solutions`,
      title: card.title,
    };
    console.log(`✓ ${path.padEnd(46)} /og/${file} (${Math.round(bytes.length / 1024)} KB)`);
  }
} finally {
  await close();
}

writeFileSync(
  join(ROOT, "src/data/og-images.ts"),
  `/**
 * Branded social share images (1200×630), one per page.
 * Generated by scripts/og-images.mjs — re-run that script instead of editing.
 * The ?v= suffix changes when an image changes, so LinkedIn, Facebook and X
 * fetch the new card instead of a cached one.
 */
export const OG_IMAGE_SIZE = { width: ${WIDTH}, height: ${HEIGHT} } as const;

export const OG_IMAGES: Record<string, { src: string; alt: string; title: string }> = ${JSON.stringify(manifest, null, 2)};
`,
);
console.log(
  `\n${Object.keys(manifest).length} cards → public/og, manifest → src/data/og-images.ts`,
);
