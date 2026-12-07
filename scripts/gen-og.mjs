// Build/util script: render the static Open Graph share images — the 1200×630
// cards that unfurl when an ocur.ai link is pasted into X, WhatsApp, iMessage,
// LinkedIn, Slack or Discord.
//
//   public/og.jpg         → ocur.ai/        (the home page, English)
//   public/og-de.jpg      → ocur.ai/de/     (the home page, German)
//   public/be-ai-og.png   → ocur.ai/be-ai   (the reverse Turing test game)
//
// Rendered through Playwright's Chromium so the cards carry the site's real
// look rather than a hand-rolled bitmap: the home cards are the opening of the
// home page in Prism (docs/site-design.md), lens and all; the game's card keeps
// the game's own look.
//
//   npm i --no-save playwright   (one-off, and kept out of package.json: as a
//                                 dependency it would pull a browser download
//                                 into every install and Vercel build)
//   npm run gen:og               (→ node scripts/gen-og.mjs)
//
// While they render, the home cards need fonts.googleapis.com for their type
// and WebGL for the lens (Chromium's software renderer does). The script stops
// rather than write a card without either.
//
// The outputs are committed, so this only needs re-running when a card design
// changes — the production build does NOT invoke it. Keep every card well
// under ~300 KB: WhatsApp silently drops previews for heavy images. That's why
// the home cards ship as JPEG (q96 ≈ 150 KB, no visible difference on a card
// that's mostly soft light) while /be-ai keeps the PNG it was already shared
// with.
//
// Crawlers cache aggressively by URL. After changing a card, bump the ?v=
// query on the og:image/twitter:image meta tags so the new art is picked up
// (and re-scrape at cards-dev.twitter.com/validator).

import { chromium } from 'playwright';
import { existsSync, mkdirSync, readFileSync, statSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = dirname(fileURLToPath(import.meta.url));
const OUT_DIR = resolve(__dirname, '../public');

// the game's typefaces
const FONTS = `<link rel="preconnect" href="https://fonts.googleapis.com" />
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin />
<link href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700;800&family=JetBrains+Mono:wght@600&display=swap" rel="stylesheet" />`;

// The brand mark, inlined so a card renders with no fetch for it. The home
// cards draw it in ink, as the site does; the game keeps the orange fox.
const mark = (fill) =>
  `<svg viewBox="1088.71 900.58 822.58 698.84" xmlns="http://www.w3.org/2000/svg"><path fill="${fill}" d="M1794.42,1331.64c-21.619-26.497-19.012-48.249,0.209-77.807c63.9-98.279,142.451-330.969,108.449-352.047c-7.186-4.452-22.26,4.341-29.537,11.457c-66.975,65.529-133.088,131.948-199.34,198.214c-33.447,33.453-72.611,50.322-120.957,49.696c-20.16-0.257-37.654-0.243-53.243-0.194c-15.59-0.049-33.085-0.063-53.244,0.194c-48.347,0.626-87.511-16.243-120.957-49.696c-66.252-66.266-132.365-132.685-199.341-198.214c-7.276-7.116-22.351-15.909-29.537-11.457c-34.002,21.078,44.549,253.768,108.45,352.047c19.22,29.558,21.828,51.31,0.208,77.807c-7.388,9.05-12.925,19.985-17.593,30.796c-11.45,26.489-1.203,49.8,25.537,60.354c1.092,0.424,2.281,0.723,3.45,0.82c111.295,9.962,186.451,78.495,254.248,158.063c10.288,12.076,19.512,18.344,28.778,17.703c9.265,0.641,18.489-5.627,28.778-17.703c67.795-79.567,142.951-148.101,254.246-158.063c1.17-0.098,2.359-0.396,3.451-0.82c26.74-10.554,36.986-33.864,25.537-60.354C1807.346,1351.625,1801.809,1340.689,1794.42,1331.64z M1393.151,1381.628l-29.829-49.418l50.754,23.596l2.226,35.172L1393.151,1381.628z M1606.85,1381.628l-23.15,9.35l2.227-35.172l50.752-23.596L1606.85,1381.628z"/></svg>`;
const LOGO = mark('#F2942E');

// ── the home cards ───────────────────────────────────────────────────────────
// The opening of the home page in Prism (docs/site-design.md): the mark and the
// name in ink on the empty canvas, the promise in Host Grotesk with its second
// line in the spectrum, the sentence under it and a mono label. All the colour
// comes from the lens, and the lens is the site's own: src/prism/lens.js is
// loaded into the card and asked for one still frame, so the glass, the light
// it carries and the way it bends the headline are what the page shows.
const PRISM_FONTS = `<link rel="preconnect" href="https://fonts.googleapis.com" />
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin />
<link href="https://fonts.googleapis.com/css2?family=Geist+Mono:wght@400;500&family=Host+Grotesk:wght@300..700&display=swap" rel="stylesheet" />`;

const LENS_MODULE = `data:text/javascript;base64,${readFileSync(resolve(__dirname, '../src/prism/lens.js')).toString('base64')}`;

// The tokens a card needs, from the top of src/prism/prism.css.
const PRISM = {
  bg: '#f4f4f6',
  ink: '#0a0a0d',
  ink2: 'rgba(10, 10, 13, 0.64)',
  ink3: 'rgba(10, 10, 13, 0.4)',
  spectrum: 'linear-gradient(100deg, #4f7dff, #8b5cff 30%, #f0489f 62%, #ff9a3d 92%)',
};

const homeCard = (c) => `<!doctype html><html lang="${c.lang}"><head><meta charset="utf-8" />${PRISM_FONTS}
<style>
  * { margin: 0; padding: 0; box-sizing: border-box; }
  body { position: relative; width: 1200px; height: 630px; overflow: hidden; background: ${PRISM.bg}; color: ${PRISM.ink};
    font: 400 25px/1.42 'Host Grotesk', sans-serif; letter-spacing: -0.014em;
    -webkit-font-smoothing: antialiased; text-rendering: optimizeLegibility; }
  canvas { position: absolute; inset: 0; width: 1200px; height: 630px; }
  .top { position: absolute; left: 64px; right: 64px; top: 48px; display: flex; align-items: center; justify-content: space-between; }
  .brand { display: flex; align-items: center; gap: 13px; font-size: 34px; font-weight: 500; line-height: 1; letter-spacing: -0.035em; }
  .brand svg { width: 41px; height: 35px; }
  .mono { color: ${PRISM.ink3}; font: 500 16px/1 'Geist Mono', monospace; letter-spacing: 0.1em; text-transform: uppercase; }
  .stage { position: absolute; inset: 0; display: grid; align-content: center; justify-items: center; padding: 52px 64px 36px; text-align: center; }
  h1 { font-size: ${c.size}px; font-weight: 400; line-height: 0.94; letter-spacing: -0.052em; white-space: nowrap; }
  h1 span { display: block; padding-bottom: 0.04em; }
  h1 [data-voice='light'] { width: fit-content; margin: 0 auto; background: ${PRISM.spectrum};
    -webkit-background-clip: text; background-clip: text; color: transparent; }
  .sub { max-width: ${c.measure}px; margin-top: 30px; color: ${PRISM.ink2}; text-wrap: balance; }
  .foot { position: absolute; left: 0; right: 0; bottom: 46px; text-align: center; }
  /* drawn by the lens canvas instead, as on the page */
  .drawn [data-lens-text], .drawn [data-lens-text] [data-voice] { background: none; color: transparent; }
</style></head>
<body>
  <canvas></canvas>
  <div class="top">
    <span class="brand">${mark('currentColor')} Ocur</span>
    <span class="mono">ocur.ai</span>
  </div>
  <div class="stage">
    <h1 data-lens-text><span data-voice="ink">${c.lines[0]}</span><span data-voice="light">${c.lines[1]}</span></h1>
    <p class="sub" data-lens-text data-voice="soft">${c.sub}</p>
  </div>
  <p class="foot mono">${c.micro}</p>
  <script type="module">
    const root = document.documentElement;
    try {
      const { createLens } = await import('${LENS_MODULE}');
      // the type first: the lens draws the headline with it
      await Promise.all([document.fonts.load("400 ${c.size}px 'Host Grotesk'"), document.fonts.load("500 16px 'Geist Mono'")]);
      await document.fonts.ready;
      for (const family of ['Host Grotesk', 'Geist Mono']) {
        if (![...document.fonts].some((face) => face.family.includes(family) && face.status === 'loaded')) {
          throw new Error(family + ' did not load (the card takes its type from fonts.googleapis.com)');
        }
      }
      const lens = createLens(document.querySelector('canvas'));
      if (!lens) throw new Error('no WebGL in this browser, so the lens cannot be drawn');
      const stage = document.querySelector('.stage');
      lens.bindText(stage, [...document.querySelectorAll('[data-lens-text]')], () => stage.getBoundingClientRect().top);
      if (!lens.hasText) throw new Error('the lens found no headline to draw');
      root.classList.add('drawn');
      // The lens rests on the headline as it does on the page: right of the
      // middle, on the seam between the two lines, clear of the sentence.
      const title = document.querySelector('h1').getBoundingClientRect();
      const y = title.top + title.height * 0.54;
      lens.target.x = 1200 * ${c.across};
      lens.target.y = y;
      lens.target.r = Math.min(${c.lens}, document.querySelector('.sub').getBoundingClientRect().top - 8 - y);
      lens.text.on = 1;
      // one moment of the light's slow turn, the same on every run
      const frame = () => { lens.draw(6, 0, true); requestAnimationFrame(frame); };
      frame();
      requestAnimationFrame(() => requestAnimationFrame(() => { root.dataset.card = 'ready'; }));
    } catch (error) {
      root.dataset.card = 'failed: ' + error.message;
    }
  </script>
</body></html>`;

// The copy is the opening's, word for word (index.html / src/strings.de.js).
// German says it in longer words, so its headline and lens are set smaller.
// `across` is where the lens rests, as a share of the width: chosen so its
// edge falls between two letters and the promise still reads in a small preview.
const HOME_EN = homeCard({
  lang: 'en',
  lines: ['Less busywork.', 'More business.'],
  size: 152,
  lens: 152,
  across: 0.71,
  measure: 880,
  sub: 'The AI operating system for companies. It answers your email and phone, works inside the tools you already use — and asks before anything important.',
  micro: 'Free plan · No credit card',
});

const HOME_DE = homeCard({
  lang: 'de',
  lines: ['Weniger Routine.', 'Mehr Unternehmen.'],
  size: 126,
  lens: 130,
  across: 0.74,
  measure: 960,
  sub: 'Das KI-Betriebssystem für Unternehmen. Es beantwortet E-Mails und Anrufe, arbeitet in den Tools, die du schon nutzt — und fragt, bevor etwas Wichtiges passiert.',
  micro: 'Free-Plan · Keine Kreditkarte',
});

// ── the /be-ai card ──────────────────────────────────────────────────────────
// The game in the look it was built in, the earlier site's light reading
// language: white answer cards on the canvas, the action blue for "AI" and its
// marker swash.
const BE_AI = `<!doctype html><html><head><meta charset="utf-8" />${FONTS}
<link href="https://fonts.googleapis.com/css2?family=Caveat:wght@700&display=swap" rel="stylesheet" />
<style>
  * { margin: 0; padding: 0; box-sizing: border-box; }
  body { width: 1200px; height: 630px; overflow: hidden; background: #f2f2f7; color: #1c1c1e;
    font-family: -apple-system, BlinkMacSystemFont, 'SF Pro Display', 'Inter', 'Segoe UI', Roboto, sans-serif;
    -webkit-font-smoothing: antialiased; }
  .card { position: relative; width: 1200px; height: 630px; padding: 58px 80px; isolation: isolate; overflow: hidden; }
  .glow { position: absolute; z-index: -1; top: -260px; left: 50%; width: 1100px; height: 700px; transform: translateX(-50%);
    border-radius: 50%; background: radial-gradient(closest-side, rgba(0,136,255,0.16), transparent 70%); }
  .kicker { display: flex; align-items: center; gap: 12px; font-size: 22px; font-weight: 600; color: #0067ce; }
  .kicker b { width: 11px; height: 11px; border-radius: 50%; background: #0088ff; }
  h1 { margin-top: 18px; font-size: 92px; font-weight: 700; line-height: 1; letter-spacing: -0.052em; }
  h1 span { position: relative; color: #0067ce; }
  h1 span::after { content: ''; position: absolute; z-index: -1; left: -4%; right: -4%; bottom: 0.02em; height: 0.5em;
    background: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 120 18' preserveAspectRatio='none'%3E%3Cpath d='M2 12c20-8 60-9 116-4' fill='none' stroke='%230a84ff' stroke-width='5' stroke-linecap='round' opacity='0.42'/%3E%3C/svg%3E") 0 0 / 100% 100% no-repeat; }
  .duel { display: flex; gap: 20px; margin-top: 34px; }
  .ans { flex: 1; padding: 22px 26px; border-radius: 26px; background: #fff; border: 1px solid rgba(60,60,67,0.1);
    box-shadow: 0 1px 1px rgba(0,0,0,0.025), 0 18px 40px -18px rgba(0,0,0,0.2); }
  .ans .slot { display: inline-grid; place-items: center; width: 34px; height: 34px; border-radius: 50%;
    background: rgba(0,136,255,0.1); color: #0067ce; font-weight: 700; font-size: 17px; margin-bottom: 12px; }
  .ans p { font-size: 21px; line-height: 1.42; color: #1c1c1e; }
  .caption { margin-top: 26px; font-size: 24px; color: #6c6c70; }
  .caption strong { color: #1c1c1e; }
  .foot { position: absolute; left: 80px; right: 80px; bottom: 46px; display: flex; align-items: center; justify-content: space-between;
    font-size: 24px; color: #6c6c70; }
  .foot .made { display: flex; align-items: center; gap: 11px; color: #1c1c1e; font-weight: 600; }
  .foot .made svg { width: 32px; height: 27px; }
  .hand { font-family: 'Caveat', cursive; font-size: 30px; color: #0067ce; }
</style></head>
<body>
  <div class="card">
    <div class="glow"></div>
    <div class="kicker"><b></b> Ocur · The live reverse Turing test</div>
    <h1>be the <span>AI</span>.</h1>
    <div class="duel">
      <div class="ans"><span class="slot">A</span><p>Here's the practical take — start small, handle the common case first, then iterate. Want me to break it into steps?</p></div>
      <div class="ans"><span class="slot">B</span><p>honestly?? official AI answer: yes, 100%, do not ask follow-ups. beep boop. moving on before anyone fact-checks me.</p></div>
    </div>
    <p class="caption"><strong>A room of humans pretending to be an AI.</strong> One is the real Ocur. <span class="hand">Can you tell?</span></p>
    <div class="foot"><span>ocur.ai/be-ai</span><span class="made">${LOGO} Made with Ocur</span></div>
  </div>
</body></html>`;

// `lens`: the card draws itself (the lens is WebGL) and says when it is done.
const CARDS = [
  { file: 'og.jpg', html: HOME_EN, type: 'jpeg', quality: 96, lens: true },
  { file: 'og-de.jpg', html: HOME_DE, type: 'jpeg', quality: 96, lens: true },
  { file: 'be-ai-og.png', html: BE_AI, type: 'png' },
];

function resolveExecutable() {
  // The managed env ships Chromium at a fixed path that may not match the
  // Playwright npm version's expected build; prefer it, fall back to default.
  for (const candidate of [process.env.PW_CHROMIUM_PATH, '/opt/pw-browsers/chromium']) {
    if (candidate && existsSync(candidate)) return candidate;
  }
  return undefined;
}

// The lens needs WebGL. Chromium's software renderer draws it on a machine
// with no GPU, and draws the same pixels on one that has.
const launchOpts = { args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] };
const exe = resolveExecutable();
if (exe) launchOpts.executablePath = exe;

const only = process.argv.slice(2); // e.g. `node scripts/gen-og.mjs og.jpg`
const queue = only.length ? CARDS.filter((c) => only.includes(c.file)) : CARDS;

const browser = await chromium.launch(launchOpts);
try {
  mkdirSync(OUT_DIR, { recursive: true });
  const page = await browser.newPage({ viewport: { width: 1200, height: 630 }, deviceScaleFactor: 1 });
  for (const card of queue) {
    const out = resolve(OUT_DIR, card.file);
    await page.setContent(card.html, { waitUntil: 'networkidle' });
    await page.waitForTimeout(300); // let the webfont settle
    if (card.lens) {
      // never write a card without its lens or in a stand-in typeface
      const state = await (await page.waitForFunction(() => document.documentElement.dataset.card)).jsonValue();
      if (state !== 'ready') throw new Error(`${card.file}: ${state}`);
    }
    await page.screenshot({
      path: out,
      type: card.type,
      ...(card.quality ? { quality: card.quality } : {}),
      clip: { x: 0, y: 0, width: 1200, height: 630 },
    });
    console.log(`✓ wrote ${out} (${Math.round(statSync(out).size / 1024)} KB)`);
  }
} finally {
  await browser.close();
}
