// Flute — the second glass design built from scratch (docs/glass-designs.md).
// One entry for its five pages; each part below starts only when its section
// is on the page.
//
// Everything that moves hangs off one clock (GSAP's ticker): the sheet of
// fluted glass, the light behind it and the scroll-scrubbed parts are all
// drawn in the same frame. Motion gates behind html.motion (set in the head
// unless the visitor prefers reduced motion); without it every page simply
// reads, the glass stands still, and nothing is hidden for an entrance.

import './flute.css';
import '../designs/bar.css';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { SplitText } from 'gsap/SplitText';
import { initDesignSwitch } from '../designs/switch.js';
import { initPricing } from '../pricing.js';
import { initContactForm } from '../contact-form.js';
import { createSheet } from './sheet.js';

gsap.registerPlugin(ScrollTrigger, SplitText);

const root = document.documentElement;
const motion = root.classList.contains('motion');
const finePointer = window.matchMedia('(pointer: fine)').matches;
const $ = (selector, scope = document) => scope.querySelector(selector);
const $$ = (selector, scope = document) => [...scope.querySelectorAll(selector)];
const clamp = (value, min = 0, max = 1) => Math.min(max, Math.max(min, value));
const mix = (from, to, t) => from + (to - from) * t;
const smooth = (from, to, value) => {
  const t = clamp((value - from) / (to - from));
  return t * t * (3 - 2 * t);
};
const barHeight = () => parseFloat(getComputedStyle(root).getPropertyValue('--dz-bar')) || 0;

initDesignSwitch();
for (const node of $$('[data-year]')) node.textContent = String(new Date().getFullYear());

// ------------------------------------------------------------ the glass

const canvas = $('#fl-gl');
const sheet = canvas ? createSheet(canvas) : null;
const pointer = { x: 0, y: 0, inside: false };
// what the opening contributes to the frame (set by initHero)
const opening = { intro: motion ? 0 : 1, progress: 0, stage: null, title: null };
const SHUT = -28; // the edge when the sheet covers the whole window

if (finePointer) {
  window.addEventListener(
    'pointermove',
    (event) => {
      pointer.x = event.clientX;
      pointer.y = event.clientY;
      pointer.inside = true;
    },
    { passive: true },
  );
  document.addEventListener('pointerleave', () => {
    pointer.inside = false;
  });
}

// The sheet hangs from the right edge of the window, and every section says
// how far it reaches (data-flute): wide open over the opening's headline, a
// slim fin beside the text, shut across the whole window for the last word.
// The last section whose top has come into the window decides. The light
// keeps close to the sheet's cut edge, so the flutes always have something
// to break into bars.
const stops = $$('[data-flute]').map((element) => ({ element, name: element.dataset.flute }));
const finalTitle = $('.fl-final-title');
const pageHead = $('.fl-page-head');

function station(name, w, h, time) {
  const m = Math.min(w, h);
  const wide = w > 860;
  const driftX = Math.sin(time * 0.19) * m * 0.02;
  const driftY = Math.cos(time * 0.15) * m * 0.025;
  switch (name) {
    case 'hero': {
      const stage = opening.stage?.getBoundingClientRect();
      const title = opening.title?.getBoundingClientRect();
      // the glass stands over the end of the headline
      const open = title ? title.left + title.width * (wide ? 0.6 : 0.72) : w * 0.6;
      const shut = smooth(0.04, 0.62, opening.progress);
      const edge = mix(mix(SHUT, open, opening.intro), SHUT, shut);
      const top = stage ? stage.top : 0;
      const tall = stage ? stage.height : h;
      return {
        edge,
        sunX: mix(open + w * (wide ? 0.19 : 0.2), w * 0.56, shut) + driftX,
        sunY: top + tall * (wide ? 0.43 : 0.36) + driftY,
        sunR: m * (wide ? 0.56 : 0.62),
        top,
      };
    }
    case 'page': {
      const head = pageHead?.getBoundingClientRect();
      const top = head ? head.top : 0;
      return {
        edge: w * (wide ? 0.72 : 0.84),
        sunX: w * (wide ? 0.84 : 0.9) + driftX,
        sunY: top + (head ? head.height * 0.5 : h * 0.3) + driftY,
        sunR: m * 0.52,
        top,
      };
    }
    case 'final': {
      const rect = finalTitle?.getBoundingClientRect();
      const top = rect ? rect.top : h * 0.4;
      return { edge: SHUT, sunX: w * 0.5 + driftX * 2, sunY: top + (rect ? rect.height * 0.6 : 0) + driftY, sunR: m * 0.68, top };
    }
    default:
      // rest: a fin of glass down the right edge of the page
      return { edge: w * (wide ? 0.885 : 0.94), sunX: w * (wide ? 0.95 : 1) + driftX, sunY: h * 0.5 + driftY, sunR: m * 0.5 };
  }
}

const riding = { name: '', top: null }; // what the light stood on last frame

function aim(time) {
  const { width: w, height: h } = sheet.size();
  const m = Math.min(w, h);
  let name = stops.length ? stops[0].name : 'rest';
  for (const stop of stops) {
    // the glass shuts for the last word only once that has the window
    if (stop.element.getBoundingClientRect().top < h * (stop.name === 'final' ? 0.5 : 0.7)) name = stop.name;
  }
  const place = station(name, w, h, time);
  const lean = motion && finePointer && pointer.inside;
  if (lean) {
    place.sunX += (pointer.x - w / 2) * 0.035;
    place.sunY += (pointer.y - h / 2) * 0.035;
  }
  // A light that belongs to the page moves with the page, and is carried
  // along with it exactly; only a change of place is a glide.
  const top = place.top ?? null;
  if (top !== null && riding.top !== null && riding.name === name) sheet.pos.sunY += top - riding.top;
  riding.name = name;
  riding.top = top;
  const out = m * 1.4;
  sheet.target.edge = place.edge;
  sheet.target.sunX = place.sunX;
  sheet.target.sunY = clamp(place.sunY, -out, h + out);
  sheet.target.sunR = place.sunR;
  if (sheet.pos.sunY < -out || sheet.pos.sunY > h + out) {
    sheet.pos.sunY = clamp(sheet.pos.sunY, -out, h + out);
    sheet.vel.sunY = 0;
  }

  // Where the pointer rests on the sheet the flutes relax into plain glass.
  const over = lean && pointer.x > sheet.pos.edge + 6;
  if (sheet.pos.cr < 1) {
    // nothing is cleared yet: start under the pointer, not on the way there
    sheet.pos.cx = pointer.x;
    sheet.pos.cy = pointer.y;
  }
  sheet.target.cx = pointer.x;
  sheet.target.cy = pointer.y;
  sheet.target.cr = over ? clamp(m * 0.17, 90, 170) : 0;

  // dawn at the top of the page, dusk at the bottom
  const depth = document.documentElement.scrollHeight - h;
  sheet.day = depth > 0 ? smooth(0.08, 0.92, window.scrollY / depth) : 0;
  sheet.pitch = wide(w) ? 26 : 17;

  // the opening's headline stays with its stage once the stage lets go
  if (opening.stage) sheet.text.y = opening.stage.getBoundingClientRect().top - barHeight();
  sheet.text.on = 1;
}
const wide = (w) => w > 860;

const frameWork = []; // (time, dt) => void, run before the glass is drawn

if (sheet) {
  sheet.setTheme(root.dataset.theme === 'dark', true);
  if (motion) {
    let last = 0;
    let first = true;
    gsap.ticker.add((time) => {
      const dt = first ? 0 : time - last;
      last = time;
      for (const work of frameWork) work(time, dt);
      aim(time);
      if (first) {
        sheet.snap();
        first = false;
      }
      sheet.draw(time, dt);
    });
  } else {
    // reduced motion: still glass, drawn again only when something changes
    const still = () => {
      sheet.resize();
      aim(0);
      sheet.draw(0, 0, true);
    };
    let queued = false;
    const ask = () => {
      if (queued) return;
      queued = true;
      requestAnimationFrame(() => {
        queued = false;
        still();
      });
    };
    still();
    window.addEventListener('scroll', ask, { passive: true });
    window.addEventListener('resize', ask);
    document.fonts?.ready.then(ask);
    sheet.redraw = ask;
  }
  window.addEventListener('resize', () => sheet.resize());
} else if (motion) {
  let last = 0;
  gsap.ticker.add((time) => {
    const dt = time - last;
    last = time;
    for (const work of frameWork) work(time, dt);
  });
}

// ------------------------------------------------------------ the theme

function initTheme() {
  const meta = $('meta[name="theme-color"]');
  const paint = () => {
    const dark = root.dataset.theme === 'dark';
    meta?.setAttribute('content', dark ? '#0c0b0a' : '#f3f0e9');
    for (const button of $$('.fl-theme')) button.setAttribute('aria-label', dark ? 'Switch to light mode' : 'Switch to dark mode');
    sheet?.setTheme(dark, !motion);
    sheet?.redraw?.();
  };
  for (const button of $$('.fl-theme')) {
    button.addEventListener('click', () => {
      root.dataset.theme = root.dataset.theme === 'dark' ? 'light' : 'dark';
      try {
        localStorage.setItem('ocur-theme-flute', root.dataset.theme);
      } catch {
        /* private mode: the choice lasts for this page */
      }
      paint();
    });
  }
  paint();
}

// -------------------------------------------------------------- the nav

function initNav() {
  const nav = $('#fl-nav');
  if (!nav) return;
  const here = location.pathname.replace(/\/+$/, '') || '/';
  for (const link of $$('.fl-links a, .fl-menu nav a')) {
    if (new URL(link.href).pathname.replace(/\/+$/, '') === here) link.setAttribute('aria-current', 'page');
  }
  const stick = () => nav.toggleAttribute('data-stuck', window.scrollY > 24);
  stick();
  window.addEventListener('scroll', stick, { passive: true });

  const burger = $('.fl-burger', nav);
  const menu = $('#fl-menu');
  if (!burger || !menu) return;
  const set = (open) => {
    burger.setAttribute('aria-expanded', String(open));
    menu.hidden = !open;
    root.style.overflow = open ? 'hidden' : '';
    if (open && motion) {
      gsap.fromTo(menu, { opacity: 0 }, { opacity: 1, duration: 0.4, ease: 'power2.out' });
      gsap.fromTo($$('nav a, .fl-menu-cta a', menu), { y: 26, opacity: 0 }, { y: 0, opacity: 1, duration: 0.8, ease: 'expo.out', stagger: 0.05, delay: 0.05 });
    }
  };
  burger.addEventListener('click', () => set(menu.hidden));
  menu.addEventListener('click', (event) => event.target.closest('a') && set(false));
  window.addEventListener('keydown', (event) => event.key === 'Escape' && !menu.hidden && (set(false), burger.focus()));
  window.matchMedia('(min-width: 861px)').addEventListener('change', (event) => event.matches && set(false));
}

// ---------------------------------------------------------- the opening

function initHero() {
  const hero = $('.fl-hero');
  if (!hero) return;
  const stage = $('.fl-hero-stage', hero);
  const title = $('.fl-hero-title', hero);
  opening.stage = stage;
  opening.title = title;
  // each button on its own: a faded parent would stop the glass one frosting
  const around = $$('.fl-hero-label, .fl-hero-sub, .fl-hero-foot .fl-btn, .fl-hero-foot .fl-micro', hero);
  const cue = $('.fl-hero-cue', hero);
  if (!motion) return;

  // The canvas takes over the headline once the type has loaded and been
  // measured. Until then, and wherever there is no WebGL, the real text shows.
  const takeOver = () => {
    if (!sheet || sheet.lost) return;
    sheet.bindText(stage, [title], barHeight);
    if (sheet.hasText) root.classList.add('fl-gl-text');
  };
  if (sheet) {
    (document.fonts?.ready || Promise.resolve()).then(takeOver);
    document.fonts?.addEventListener?.('loadingdone', () => sheet.drawText());
    window.addEventListener('resize', () => requestAnimationFrame(() => sheet.drawText()));
  }

  // arrival: the page opens behind the glass, the glass slides off the
  // headline, and the rest of the opening rises
  gsap.to(opening, { intro: 1, duration: 2.2, ease: 'power3.inOut', delay: 0.45 });
  gsap.from(around, { y: 24, opacity: 0, duration: 1.2, ease: 'expo.out', stagger: 0.09, delay: 1.5 });
  gsap.from(cue, { opacity: 0, duration: 1.2, delay: 2.4 });
  gsap.from('.fl-nav-in', { y: -18, opacity: 0, duration: 1.1, ease: 'expo.out', delay: 0.9 });
  if (!sheet) gsap.from($$('.fl-hero-line', title), { yPercent: 40, opacity: 0, duration: 1.4, ease: 'expo.out', stagger: 0.12, delay: 0.2 });

  // leaving: the track's scroll slides the glass back across the headline
  ScrollTrigger.create({
    trigger: hero,
    start: 0,
    end: () => hero.offsetHeight - stage.offsetHeight,
    onUpdate: (self) => {
      opening.progress = self.progress;
    },
  });
  const leaving = { trigger: hero, start: 0, end: () => (hero.offsetHeight - stage.offsetHeight) * 0.5, scrub: true };
  gsap.to(around, { y: -30, autoAlpha: 0, ease: 'none', immediateRender: false, scrollTrigger: leaving });
  gsap.to(cue, { autoAlpha: 0, ease: 'none', immediateRender: false, scrollTrigger: { ...leaving, end: 120 } });
}

// ------------------------------------------------- text read by scroll

function initRead() {
  if (!motion) return;
  for (const text of $$('[data-read]')) {
    const split = SplitText.create(text, { type: 'words', wordsClass: 'fl-w' });
    gsap.to(split.words, {
      opacity: 1,
      ease: 'none',
      stagger: 0.12,
      scrollTrigger: { trigger: text, start: 'top 82%', end: 'bottom 50%', scrub: 0.5 },
    });
  }
}

// -------------------------------------------------------- the working day

// Each job is done as it comes into view: its steps land and are ticked off
// one after another, then the result. A line beside the jobs fills with the
// day as the page passes.
function initDay() {
  const day = $('[data-day]');
  if (!day || !motion) return;
  const fill = { p: 0 };
  gsap.to(fill, {
    p: 1,
    ease: 'none',
    scrollTrigger: { trigger: day, start: 'top 72%', end: 'bottom 60%', scrub: 0.6 },
    onUpdate: () => day.style.setProperty('--p', fill.p.toFixed(3)),
  });
  for (const job of $$('.fl-job', day)) {
    const steps = $$('.fl-job-steps li', job);
    const result = $('.fl-job-result', job);
    const counter = $('[data-count]', job);
    const timeline = gsap.timeline({ scrollTrigger: { trigger: job, start: 'top 76%', once: true }, onStart: () => job.setAttribute('data-on', '') });
    timeline.from(job.querySelectorAll('.fl-job-ask, .fl-job-reply'), { opacity: 0, y: 14, duration: 0.7, ease: 'expo.out', stagger: 0.12 });
    for (const step of steps) {
      timeline
        .from(step, { opacity: 0, x: -14, duration: 0.5, ease: 'power3.out' }, '-=0.3')
        .fromTo(step.querySelector('.fl-tick circle'), { strokeDasharray: 60, strokeDashoffset: 60 }, { strokeDashoffset: 0, duration: 0.35, ease: 'power2.inOut' }, '+=0.05')
        .fromTo(step.querySelector('.fl-tick path'), { strokeDasharray: 16, strokeDashoffset: 16 }, { strokeDashoffset: 0, duration: 0.25, ease: 'power2.out' }, '-=0.1');
    }
    timeline.from(result, { opacity: 0, y: 16, duration: 0.8, ease: 'expo.out' }, '-=0.1');
    if (counter) {
      const end = Number(counter.dataset.count);
      const prefix = counter.dataset.prefix || '';
      const value = { n: 0 };
      timeline.to(value, { n: end, duration: 1.1, ease: 'power3.out', onUpdate: () => (counter.textContent = prefix + Math.round(value.n).toLocaleString('en-US')) }, '<');
    }
  }
}

// -------------------------------------------- the tools behind the plate

function initBelt() {
  const belt = $('[data-belt]');
  if (!belt || !motion) return;
  const row = $('.fl-belt-row', belt);
  // the row twice, so the belt can run on without a seam
  for (const item of [...row.children]) {
    const copy = item.cloneNode(true);
    copy.setAttribute('aria-hidden', 'true');
    row.append(copy);
  }
  belt.setAttribute('data-running', '');
  // Chromium can bend what is behind an element through an SVG filter, so
  // there the plate is real fluted glass; elsewhere it stays frosted.
  if (navigator.userAgentData?.brands?.some((entry) => entry.brand === 'Chromium')) root.classList.add('fl-reed');
}

// --------------------------------------------- small things that arrive

function initTouches() {
  if (!motion) return;
  // A heading rises line by line out of its own baseline, like type coming
  // up from behind a ledge. Nothing that is on screen when the page opens
  // waits for an entrance except the opening itself.
  for (const heading of $$('.fl-h2, .fl-final-title, .fl-page-title')) {
    const split = SplitText.create(heading, { type: 'lines', mask: 'lines', linesClass: 'fl-l' });
    gsap.from(split.lines, {
      yPercent: 105,
      duration: 1.3,
      ease: 'expo.out',
      stagger: 0.09,
      scrollTrigger: { trigger: heading, start: 'top 90%', once: true },
    });
  }
  for (const text of $$('.fl-head .fl-label, .fl-say .fl-label, .fl-page-head .fl-label, .fl-final .fl-label, .fl-lede, .fl-after, .fl-note, .fl-final .fl-btn, .fl-final .fl-micro, .fl-final-alt, .fl-rise')) {
    gsap.from(text, { y: 20, opacity: 0, duration: 1.1, ease: 'expo.out', scrollTrigger: { trigger: text, start: 'top 93%', once: true } });
  }
  // Panes rise one after another. Each pane is moved itself, never a parent:
  // a faded parent would stop its panes from frosting what is behind them.
  ScrollTrigger.batch('.fl-pane:not(.fl-job)', {
    start: 'top 93%',
    once: true,
    onEnter: (batch) => gsap.from(batch, { y: 48, opacity: 0, duration: 1.2, ease: 'expo.out', stagger: 0.08, clearProps: 'transform,opacity' }),
  });
  ScrollTrigger.batch('.fl-job', {
    start: 'top 93%',
    once: true,
    onEnter: (batch) => gsap.from(batch, { y: 40, opacity: 0, duration: 1.1, ease: 'expo.out', stagger: 0.08, clearProps: 'transform,opacity' }),
  });
  // the plain lists come in line by line
  ScrollTrigger.batch('.fl-row, .fl-q, .fl-extras li', {
    start: 'top 95%',
    once: true,
    onEnter: (batch) => gsap.from(batch, { y: 24, opacity: 0, duration: 1, ease: 'expo.out', stagger: 0.06, clearProps: 'transform,opacity' }),
  });
}

// --------------------------------------------- the other pages' parts

function initPages() {
  // pricing: the two ladders and their billing switches (src/pricing.js)
  if ($('[data-solo-plan], [data-company-plan]')) initPricing(document, 'en');
  // every segmented control slides its thumb to the pressed segment
  const seg = (group) => {
    const on = $('[aria-pressed="true"]', group);
    if (!on) return;
    group.style.setProperty('--x', `${on.offsetLeft}px`);
    group.style.setProperty('--w', `${on.offsetWidth}px`);
  };
  const ladders = $$('[data-ladder-pick]');
  for (const button of ladders) {
    button.addEventListener('click', () => {
      for (const other of ladders) other.setAttribute('aria-pressed', String(other === button));
      for (const ladder of $$('[data-ladder]')) ladder.hidden = ladder.dataset.ladder !== button.dataset.ladderPick;
      // the other ladder's switch could not be measured while it was hidden
      $$('.fl-seg').forEach(seg);
      ScrollTrigger.refresh();
      if (!motion) return;
      const shown = $(`[data-ladder="${button.dataset.ladderPick}"]`);
      gsap.fromTo($$('.fl-plan', shown), { y: 32, opacity: 0 }, { y: 0, opacity: 1, duration: 0.9, ease: 'expo.out', stagger: 0.07, overwrite: true, clearProps: 'transform,opacity' });
    });
  }
  // a new billing period: the prices rise into place (src/pricing.js has
  // just written them)
  for (const button of $$('[data-solo-interval], [data-billing-interval]')) {
    if (!motion) break;
    button.addEventListener('click', () => {
      const prices = $$('[data-solo-plan] .g-price, [data-company-plan] .g-price', button.closest('[data-ladder]'));
      gsap.fromTo(prices, { yPercent: 30, opacity: 0 }, { yPercent: 0, opacity: 1, duration: 0.8, ease: 'expo.out', stagger: 0.06, overwrite: true, clearProps: 'transform,opacity' });
    });
  }
  for (const group of $$('.fl-seg')) {
    seg(group);
    group.addEventListener('click', () => requestAnimationFrame(() => seg(group)));
  }
  const settle = () => $$('.fl-seg').forEach(seg);
  document.fonts?.ready.then(settle);
  window.addEventListener('resize', settle);

  // questions open and close at the pace of everything else
  for (const item of $$('.fl-q')) {
    const summary = $('summary', item);
    const body = $('.fl-q-a', item);
    if (!summary || !body || !motion) continue;
    summary.addEventListener('click', (event) => {
      event.preventDefault();
      const opens = !item.open || item.hasAttribute('data-shut');
      if (opens) item.open = true;
      // the sign turns at once, the answer follows
      item.toggleAttribute('data-shut', !opens);
      gsap.killTweensOf(body);
      gsap.fromTo(
        body,
        { height: opens ? 0 : body.offsetHeight, opacity: opens ? 0 : 1 },
        {
          height: opens ? 'auto' : 0,
          opacity: opens ? 1 : 0,
          duration: 0.6,
          ease: 'expo.out',
          onComplete: () => {
            if (!opens) item.open = false;
            item.removeAttribute('data-shut');
            gsap.set(body, { clearProps: 'height,opacity' });
            ScrollTrigger.refresh();
          },
        },
      );
    });
  }

  // product: the first ten minutes fill in as the page passes them
  const path = $('[data-path]');
  if (path && motion) {
    const steps = $$('.fl-stop', path);
    const state = { p: 0 };
    const down = () => window.innerWidth <= 860;
    gsap.to(state, {
      p: 1,
      ease: 'none',
      scrollTrigger: { trigger: path, start: 'top 80%', end: () => (down() ? 'bottom 62%' : 'top 30%'), scrub: 0.6, invalidateOnRefresh: true },
      onUpdate: () => {
        path.style.setProperty('--p', state.p.toFixed(3));
        steps.forEach((step, i) => step.toggleAttribute('data-on', state.p > i / steps.length + 0.02));
      },
    });
  }

  initContactForm();
}

initTheme();
initNav();
initHero();
initRead();
initDay();
initBelt();
initTouches();
initPages();

// type that loads late moves everything a ScrollTrigger measured
document.fonts?.ready.then(() => ScrollTrigger.refresh());
