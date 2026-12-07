// Prism — the glass design built from scratch (docs/glass-designs.md). One
// entry for its five pages; each part below starts only when its section is
// on the page.
//
// Everything that moves hangs off one clock (GSAP's ticker): the lens, the
// tools around it and the scroll-scrubbed parts are all drawn in the same
// frame. Motion gates behind html.motion (set in the head unless the visitor
// prefers reduced motion); without it every page simply reads, the lens is a
// still object, and nothing is hidden for an entrance.

import './prism.css';
import '../designs/bar.css';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { SplitText } from 'gsap/SplitText';
import { initDesignSwitch } from '../designs/switch.js';
import { initPricing } from '../pricing.js';
import { initContactForm } from '../contact-form.js';
import { createLens } from './lens.js';

gsap.registerPlugin(ScrollTrigger, SplitText);

const root = document.documentElement;
const motion = root.classList.contains('motion');
const finePointer = window.matchMedia('(pointer: fine)').matches;
const $ = (selector, scope = document) => scope.querySelector(selector);
const $$ = (selector, scope = document) => [...scope.querySelectorAll(selector)];
const clamp = (value, min = 0, max = 1) => Math.min(max, Math.max(min, value));
const smooth = (from, to, value) => {
  const t = clamp((value - from) / (to - from));
  return t * t * (3 - 2 * t);
};
const barHeight = () => parseFloat(getComputedStyle(root).getPropertyValue('--dz-bar')) || 0;

initDesignSwitch();
for (const node of $$('[data-year]')) node.textContent = String(new Date().getFullYear());

// ------------------------------------------------------------- the lens

const canvas = $('#pz-gl');
const lens = canvas ? createLens(canvas) : null;
const pointer = { x: 0, y: 0, inside: false };
// what the opening contributes to the frame (set by initHero)
const opening = { intro: motion ? 0 : 1, progress: 0, stage: null };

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

// The lens has a place in every section it passes: a station. A section
// names its station with data-lens; the last one whose top has come into the
// window is where the lens goes. Stations that name an element follow it, so
// the lens keeps its place behind a pane while the page scrolls (`top` is
// what it rides on).
//
// The lens is the calm thing on the page, so the stations of one page keep to
// one side of it where they can: a change of section is a short glide, not a
// flight across the window. At rest it drifts a hand's width, over half a
// minute.
const stops = $$('[data-lens]').map((element) => ({ element, name: element.dataset.lens }));
const anchors = {
  work: $('.pz-window'),
  control: $('.pz-tiles'),
  tools: $('.pz-orbit'),
  family: $('.pz-cards'),
  final: $('.pz-final-title'),
  page: $('.pz-page-head'),
};

function station(name, w, h, time) {
  const m = Math.min(w, h);
  const wide = w > 860;
  const follow = motion && finePointer && pointer.inside; // a still lens does not lean
  const rect = anchors[name]?.getBoundingClientRect();
  const driftX = Math.sin(time * 0.21) * m * 0.022;
  const driftY = Math.cos(time * 0.17) * m * 0.022;
  // Under a mouse the glass leans toward the pointer: far enough to be drawn
  // over a word, never so far that it chases the pointer around the window.
  // `carry` is how much of the page's scrolling the place still takes part in.
  const lean = (x, y, share) =>
    follow ? { x: x + (pointer.x - x) * share, y: y + (pointer.y - y) * share, carry: 1 - share } : { x, y, carry: 1 };
  switch (name) {
    case 'hero': {
      const stage = opening.stage?.getBoundingClientRect();
      const top = stage ? stage.top : 0;
      const tall = stage ? stage.height : h;
      const r = clamp(m * (wide ? 0.2 : 0.19), 64, 210);
      const share = 0.4 * (1 - smooth(0.15, 0.55, opening.progress));
      return { ...lean(w * (wide ? 0.66 : 0.74) + driftX, top + tall * (wide ? 0.4 : 0.27) + driftY, share), r, top };
    }
    case 'say':
      return { x: w * (wide ? 0.9 : 0.86) + driftX * 0.5, y: h * 0.52 + driftY, r: m * (wide ? 0.27 : 0.24) };
    case 'work':
      return rect ? { x: rect.right - (wide ? 20 : 44), y: rect.top + 56, r: m * 0.2, top: rect.top } : null;
    case 'control':
      return rect ? { x: rect.right - (wide ? 70 : 60), y: rect.bottom - 80, r: m * 0.21, top: rect.top } : null;
    case 'tools':
      return rect
        ? { x: rect.left + rect.width / 2, y: rect.top + rect.height / 2, r: clamp(Math.min(rect.height * 0.27, m * 0.17), 56, 150), top: rect.top }
        : null;
    case 'family':
      return rect ? { x: rect.left + rect.width * (wide ? 0.5 : 0.78), y: rect.top + 26, r: m * 0.19, top: rect.top } : null;
    case 'final': {
      const r = clamp(m * 0.26, 80, 260);
      return rect ? { ...lean(rect.left + rect.width / 2 + driftX * 1.4, rect.top + rect.height * 0.5 + driftY, 0.4), r, top: rect.top } : null;
    }
    // the inner pages: the lens waits at one edge of the window, behind
    // whatever pane passes in front of it
    case 'left':
      return { x: w * (wide ? 0.02 : 0.04) + driftX * 0.5, y: h * 0.56 + driftY, r: m * (wide ? 0.24 : 0.2) };
    case 'right':
      return { x: w * (wide ? 0.98 : 0.96) + driftX * 0.5, y: h * 0.5 + driftY, r: m * (wide ? 0.24 : 0.2) };
    case 'page':
      // the head of an inner page: the lens rests beside the title
      return rect
        ? { x: w * (wide ? 0.82 : 0.84) + driftX, y: rect.top + rect.height * (wide ? 0.42 : 0.2) + driftY, r: m * (wide ? 0.2 : 0.17), top: rect.top }
        : null;
    default:
      return null;
  }
}

const riding = { name: '', top: null }; // what the lens stood on last frame

function aimLens(time) {
  const { width: w, height: h } = lens.size();
  let name = stops.length ? stops[0].name : 'hero';
  for (const stop of stops) {
    if (stop.element.getBoundingClientRect().top < h * 0.66) name = stop.name;
  }
  let place = station(name, w, h, time);
  if (!place) {
    name = 'say';
    place = station(name, w, h, time);
  }
  // away from the opening and the last word the lens still leans toward the
  // pointer a little: it is glass on a table, not a picture of glass
  if (motion && finePointer && pointer.inside && name !== 'hero' && name !== 'final') {
    place.x += (pointer.x - w / 2) * 0.03;
    place.y += (pointer.y - h / 2) * 0.03;
  }
  // A station that belongs to the page moves with the page, and the glass is
  // carried along with it exactly: scrolling is never a reason for it to
  // trail behind and catch up. Only a change of place is a glide.
  const top = place.top ?? null;
  if (top !== null && riding.top !== null && riding.name === name) lens.pos.y += (top - riding.top) * (place.carry ?? 1);
  riding.name = name;
  riding.top = top;
  // a station far above or below waits just out of sight, so the way back
  // into the window is always short
  const out = Math.min(w, h) * 1.2;
  lens.target.x = place.x;
  lens.target.y = clamp(place.y, -out, h + out);
  lens.target.r = place.r;
  if (lens.pos.y < -out || lens.pos.y > h + out) {
    lens.pos.y = clamp(lens.pos.y, -out, h + out);
    lens.vel.y = 0;
  }

  // the opening's text: it gathers out of its colours on arrival and comes
  // apart into them again as the page leaves
  const leave = smooth(0.08, 0.8, opening.progress);
  const arrive = opening.intro;
  lens.text.on = arrive * (1 - leave);
  lens.text.split = (1 - arrive) ** 2 * 54 + leave * leave * 90;
  lens.text.zoom = 1 + leave * 0.2 - (1 - arrive) * 0.05;
}

const frameWork = []; // (time, dt) => void, run before the lens is drawn

if (lens) {
  lens.setTheme(root.dataset.theme === 'dark', true);
  if (motion) {
    let last = 0;
    let first = true;
    gsap.ticker.add((time) => {
      const dt = first ? 0 : time - last;
      last = time;
      for (const work of frameWork) work(time, dt);
      aimLens(time);
      if (first) {
        lens.snap();
        lens.pos.r = 0; // the lens grows into place
        first = false;
      }
      lens.draw(time, dt);
    });
  } else {
    // reduced motion: a still lens, drawn again only when something changes
    const still = () => {
      lens.resize();
      aimLens(0);
      lens.draw(0, 0, true);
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
    lens.redraw = ask;
  }
  window.addEventListener('resize', () => lens.resize());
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
    meta?.setAttribute('content', dark ? '#060608' : '#f4f4f6');
    for (const button of $$('.pz-theme')) button.setAttribute('aria-label', dark ? 'Switch to light mode' : 'Switch to dark mode');
    lens?.setTheme(dark, !motion);
    lens?.redraw?.();
  };
  for (const button of $$('.pz-theme')) {
    button.addEventListener('click', () => {
      root.dataset.theme = root.dataset.theme === 'dark' ? 'light' : 'dark';
      try {
        localStorage.setItem('ocur-theme-prism', root.dataset.theme);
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
  const nav = $('#pz-nav');
  if (!nav) return;
  const here = location.pathname.replace(/\/+$/, '') || '/';
  for (const link of $$('.pz-links a, .pz-menu nav a')) {
    if (new URL(link.href).pathname.replace(/\/+$/, '') === here) link.setAttribute('aria-current', 'page');
  }
  const stick = () => nav.toggleAttribute('data-stuck', window.scrollY > 24);
  stick();
  window.addEventListener('scroll', stick, { passive: true });

  // a capsule slides to the link under the pointer, and home to the current page
  const links = $('.pz-links', nav);
  const current = $('a[aria-current="page"]', links);
  const rest = (link) => {
    if (!link) return delete links.dataset.on;
    links.style.setProperty('--x', `${link.offsetLeft}px`);
    links.style.setProperty('--w', `${link.offsetWidth}px`);
    links.dataset.on = '';
  };
  links.addEventListener('pointerover', (event) => rest(event.target.closest('a') || current));
  links.addEventListener('pointerleave', () => rest(current));
  links.addEventListener('focusin', (event) => rest(event.target.closest('a')));
  links.addEventListener('focusout', () => rest(current));
  document.fonts?.ready.then(() => rest(current));
  rest(current);

  const burger = $('.pz-burger', nav);
  const menu = $('#pz-menu');
  if (!burger || !menu) return;
  const set = (open) => {
    burger.setAttribute('aria-expanded', String(open));
    menu.hidden = !open;
    root.style.overflow = open ? 'hidden' : '';
    if (open && motion) {
      gsap.fromTo(menu, { opacity: 0 }, { opacity: 1, duration: 0.4, ease: 'power2.out' });
      gsap.fromTo($$('nav a, .pz-menu-cta a', menu), { y: 26, opacity: 0 }, { y: 0, opacity: 1, duration: 0.8, ease: 'expo.out', stagger: 0.05, delay: 0.05 });
    }
  };
  burger.addEventListener('click', () => set(menu.hidden));
  menu.addEventListener('click', (event) => event.target.closest('a') && set(false));
  window.addEventListener('keydown', (event) => event.key === 'Escape' && !menu.hidden && (set(false), burger.focus()));
  window.matchMedia('(min-width: 861px)').addEventListener('change', (event) => event.matches && set(false));
}

// ---------------------------------------------------------- the opening

function initHero() {
  const hero = $('.pz-hero');
  if (!hero) return;
  const stage = $('.pz-hero-stage', hero);
  opening.stage = stage;
  const below = $$('.pz-hero-cta, .pz-hero-micro', hero);
  const cue = $('.pz-hero-cue', hero);
  const drawn = $$('[data-lens-text]', hero);
  if (!motion) return;

  // The canvas takes over the headline once the type has loaded and been
  // measured. Until then, and wherever there is no WebGL, the real text shows.
  const takeOver = () => {
    if (!lens || lens.lost) return;
    lens.bindText(stage, drawn, barHeight);
    if (lens.hasText) root.classList.add('pz-gl-text');
  };
  if (lens) {
    (document.fonts?.ready || Promise.resolve()).then(takeOver);
    document.fonts?.addEventListener?.('loadingdone', () => lens.drawText());
    window.addEventListener('resize', () => requestAnimationFrame(() => lens.drawText()));
  }

  // arrival: the headline gathers, then the rest rises
  gsap.to(opening, { intro: 1, duration: 2.1, ease: 'expo.out', delay: 0.2 });
  gsap.from(below, { y: 26, opacity: 0, duration: 1.2, ease: 'expo.out', stagger: 0.09, delay: 0.75 });
  gsap.from(cue, { opacity: 0, duration: 1.2, delay: 1.6 });
  gsap.from('.pz-nav-pill', { y: -22, opacity: 0, duration: 1.1, ease: 'expo.out', delay: 0.35 });
  if (!lens) gsap.from(drawn, { y: 40, opacity: 0, filter: 'blur(14px)', duration: 1.4, ease: 'expo.out', stagger: 0.12, delay: 0.15 });

  // leaving: the track's scroll is the opening's progress
  ScrollTrigger.create({
    trigger: hero,
    start: 0,
    end: () => hero.offsetHeight - stage.offsetHeight,
    onUpdate: (self) => {
      opening.progress = self.progress;
    },
  });
  const leaving = { trigger: hero, start: 0, end: () => (hero.offsetHeight - stage.offsetHeight) * 0.6, scrub: true };
  gsap.to(below, { y: -40, autoAlpha: 0, ease: 'none', immediateRender: false, scrollTrigger: leaving });
  gsap.to(cue, { autoAlpha: 0, ease: 'none', immediateRender: false, scrollTrigger: { ...leaving, end: 120 } });
  // without the canvas the real headline leaves the same way, minus the colours
  if (!lens) gsap.to(drawn, { y: -60, scale: 1.08, autoAlpha: 0, filter: 'blur(12px)', ease: 'none', immediateRender: false, scrollTrigger: { ...leaving, end: () => (hero.offsetHeight - stage.offsetHeight) * 0.7 } });
}

// ------------------------------------------------- text read by scroll

function initRead() {
  if (!motion) return;
  for (const text of $$('[data-read]')) {
    const split = SplitText.create(text, { type: 'words', wordsClass: 'pz-w' });
    gsap.to(split.words, {
      opacity: 1,
      ease: 'none',
      stagger: 0.12,
      scrollTrigger: { trigger: text, start: 'top 80%', end: 'bottom 48%', scrub: 0.5 },
    });
  }
}

// ------------------------------------------------------ the work window

function initWork() {
  const win = $('.pz-window');
  if (!win) return;
  const tablist = $('.pz-tabs', win);
  const tabs = $$('[role="tab"]', tablist);
  const jobs = $$('.pz-job', win);
  let index = 0;
  let timeline = null;
  let hold = null;
  let split = null;
  let seen = false;

  const place = () => {
    const tab = tabs[index];
    tablist.style.setProperty('--x', `${tab.offsetLeft}px`);
    tablist.style.setProperty('--w', `${tab.offsetWidth}px`);
  };

  const show = (next) => {
    index = next;
    tabs.forEach((tab, i) => {
      tab.setAttribute('aria-selected', String(i === index));
      tab.tabIndex = i === index ? 0 : -1;
    });
    jobs.forEach((job, i) => {
      job.toggleAttribute('data-active', i === index);
      job.inert = i !== index;
    });
    place();
  };

  // One job, start to finish: the sentence is typed, Ocur answers, each step
  // lands and is ticked off, and the result counts up.
  const play = (next) => {
    timeline?.kill();
    hold?.kill();
    split?.revert();
    show(next);
    if (!motion) return;
    const job = jobs[index];
    const ask = $('.pz-ask', job);
    const steps = $$('.pz-steps li', job);
    const result = $('.pz-result', job);
    const counter = $('[data-count]', job);
    split = SplitText.create(ask, { type: 'words,chars' });
    win.dataset.state = 'run';
    gsap.set([$('.pz-reply', job), ...steps, result], { clearProps: 'all' });
    timeline = gsap.timeline({
      onUpdate: () => tablist.style.setProperty('--pz-progress', timeline.progress().toFixed(3)),
      onComplete: () => {
        win.dataset.state = 'done';
        hold = gsap.delayedCall(3.6, () => play((index + 1) % jobs.length));
      },
    });
    timeline
      .from(split.chars, { opacity: 0, duration: 0.01, stagger: 0.016, ease: 'none' })
      .from($('.pz-reply', job), { opacity: 0, y: 10, duration: 0.6, ease: 'power3.out' }, '+=0.2');
    for (const step of steps) {
      const tick = $('.pz-tick path', step);
      const ring = $('.pz-tick circle', step);
      timeline
        .from(step, { opacity: 0, y: 16, duration: 0.6, ease: 'power3.out' }, '-=0.15')
        .fromTo(ring, { strokeDasharray: 60, strokeDashoffset: 60 }, { strokeDashoffset: 0, duration: 0.5, ease: 'power2.inOut' }, '+=0.25')
        .fromTo(tick, { strokeDasharray: 16, strokeDashoffset: 16 }, { strokeDashoffset: 0, duration: 0.3, ease: 'power2.out' }, '-=0.1');
    }
    timeline.from(result, { opacity: 0, y: 18, duration: 0.7, ease: 'power3.out' }, '+=0.15');
    if (counter) {
      const end = Number(counter.dataset.count);
      const prefix = counter.dataset.prefix || '';
      const value = { n: 0 };
      timeline.to(value, { n: end, duration: 1.1, ease: 'power3.out', onUpdate: () => (counter.textContent = prefix + Math.round(value.n).toLocaleString('en-US')) }, '<');
    }
  };

  tabs.forEach((tab, i) => {
    tab.addEventListener('click', () => play(i));
    tab.addEventListener('keydown', (event) => {
      const step = event.key === 'ArrowRight' ? 1 : event.key === 'ArrowLeft' ? -1 : 0;
      if (!step) return;
      event.preventDefault();
      const to = (i + step + tabs.length) % tabs.length;
      play(to);
      tabs[to].focus();
    });
  });
  show(0);
  win.dataset.state = 'done';
  document.fonts?.ready.then(place);
  window.addEventListener('resize', place);

  if (!motion) return;
  // the job starts when the window is in view, and rests when it is not
  ScrollTrigger.create({
    trigger: win,
    start: 'top 70%',
    end: 'bottom 10%',
    onToggle: (self) => {
      if (self.isActive && !seen) {
        seen = true;
        play(0);
      } else if (self.isActive) {
        timeline?.resume();
        hold?.resume();
      } else {
        timeline?.pause();
        hold?.pause();
      }
    },
  });

  // it tips up into place as it arrives, then leans toward the pointer
  const frame = win.parentElement.classList.contains('pz-window-frame') ? win.parentElement : null;
  if (frame) {
    gsap.fromTo(frame, { rotateX: 16, scale: 0.9, y: 70, transformPerspective: 1500 }, { rotateX: 0, scale: 1, y: 0, ease: 'none', scrollTrigger: { trigger: frame, start: 'top 98%', end: 'top 42%', scrub: 0.6 } });
  }
  if (finePointer) {
    const tiltX = gsap.quickTo(win, 'rotationX', { duration: 0.9, ease: 'power3.out' });
    const tiltY = gsap.quickTo(win, 'rotationY', { duration: 0.9, ease: 'power3.out' });
    gsap.set(win, { transformPerspective: 1500 });
    win.addEventListener('pointermove', (event) => {
      const rect = win.getBoundingClientRect();
      tiltY(((event.clientX - rect.left) / rect.width - 0.5) * 3.2);
      tiltX(((event.clientY - rect.top) / rect.height - 0.5) * -2.6);
    });
    win.addEventListener('pointerleave', () => {
      tiltX(0);
      tiltY(0);
    });
  }
}

// ------------------------------------------------- the tools' orbit

function initTools() {
  const track = $('.pz-tools');
  const orbit = $('.pz-orbit');
  if (!track || !orbit || !motion) return;
  const tools = $$('.pz-tool', orbit);
  const state = { progress: 0, shown: 0 };
  ScrollTrigger.create({
    trigger: track,
    start: 'top bottom',
    end: 'bottom top',
    onUpdate: (self) => {
      state.progress = self.progress;
    },
    onToggle: (self) => gsap.to(state, { shown: self.isActive ? 1 : 0, duration: 1.2, ease: 'power3.out' }),
  });
  // A ring seen from a little above: the far half runs behind the lens (and
  // shows through it, smaller and dimmer), the near half passes in front.
  frameWork.push((time) => {
    if (state.shown < 0.002) return;
    const rect = orbit.getBoundingClientRect();
    const rx = Math.min(rect.width * 0.45, 540);
    // the nearest disc and its name stay clear of the line under the ring
    const ry = Math.max(40, Math.min(rect.height / 2 - 64, rx * 0.4));
    const turn = time * 0.11 + state.progress * Math.PI * 2.4;
    const middle = { x: rect.left + rect.width / 2, y: rect.top + rect.height / 2 };
    tools.forEach((tool, i) => {
      const angle = turn + (i / tools.length) * Math.PI * 2;
      const x = Math.cos(angle) * rx;
      const y = Math.sin(angle) * ry;
      const near = (Math.sin(angle) + 1) / 2; // 0 far … 1 near
      const scale = 0.58 + 0.42 * near;
      // behind the glass, wherever the glass is just now: seen through it
      const apart = lens ? Math.hypot(middle.x + x - lens.pos.x, middle.y + y - lens.pos.y) - lens.pos.r : 1e3;
      const through = near < 0.5 ? 0.32 + 0.68 * smooth(-6, 30, apart) : 1;
      tool.style.transform = `translate3d(${x.toFixed(1)}px, ${y.toFixed(1)}px, 0) scale(${scale.toFixed(3)})`;
      tool.style.opacity = ((0.22 + 0.78 * near) * through * state.shown).toFixed(3);
      tool.style.zIndex = String(Math.round(near * 100));
      tool.style.setProperty('--front', smooth(0.82, 1, near).toFixed(2));
    });
  });
}

// ------------------------------------------------- the family's cards

function initFamily() {
  const cards = $$('.pz-card');
  if (!cards.length) return;
  const open = (card) => {
    if (window.innerWidth <= 860) return;
    for (const other of cards) other.toggleAttribute('data-open', other === card);
  };
  for (const card of cards) {
    card.addEventListener('pointerenter', () => finePointer && open(card));
    card.addEventListener('click', () => open(card));
    card.addEventListener('focusin', () => open(card));
  }
}

// ------------------------------------- small things: light, pull, rise

function initTouches() {
  // the light under the pointer on a pane
  if (finePointer) {
    for (const pane of $$('[data-glow]')) {
      pane.addEventListener('pointermove', (event) => {
        const rect = pane.getBoundingClientRect();
        pane.style.setProperty('--mx', `${event.clientX - rect.left}px`);
        pane.style.setProperty('--my', `${event.clientY - rect.top}px`);
      });
    }
  }
  // the pull of the pointer on a button
  if (finePointer && motion) {
    for (const button of $$('[data-magnet]')) {
      button.addEventListener('pointermove', (event) => {
        const rect = button.getBoundingClientRect();
        button.style.setProperty('--tx', `${((event.clientX - rect.left) / rect.width - 0.5) * 14}px`);
        button.style.setProperty('--ty', `${((event.clientY - rect.top) / rect.height - 0.5) * 10}px`);
      });
      button.addEventListener('pointerleave', () => {
        button.style.setProperty('--tx', '0px');
        button.style.setProperty('--ty', '0px');
      });
    }
  }
  if (!motion) return;

  // Headings gather out of a blur, word by word, as they come into view.
  // Nothing that is on screen when the page opens waits for an entrance
  // except the opening itself.
  // A lit line (.pz-light) arrives whole: its colour is one gradient clipped
  // to the text, and word boxes of their own would each lose it.
  for (const heading of $$('.pz-h2, .pz-final-title, .pz-page-title')) {
    const lit = $$('.pz-light', heading);
    const plain = lit.length ? $$(':scope > :not(.pz-light)', heading) : [heading];
    const parts = [...SplitText.create(plain, { type: 'words' }).words, ...lit];
    gsap.from(parts, {
      yPercent: 55,
      opacity: 0,
      filter: 'blur(12px)',
      duration: 1.2,
      ease: 'expo.out',
      stagger: 0.045,
      clearProps: 'filter',
      scrollTrigger: { trigger: heading, start: 'top 88%', once: true },
    });
  }
  for (const text of $$('.pz-label, .pz-lede, .pz-after, .pz-note, .pz-final .pz-cta, .pz-final .pz-micro, .pz-final-alt, .pz-rise')) {
    gsap.from(text, { y: 22, opacity: 0, duration: 1.1, ease: 'expo.out', scrollTrigger: { trigger: text, start: 'top 92%', once: true } });
  }
  // Panes rise one after another. Each pane is moved itself, never a parent:
  // a faded parent would stop its panes from frosting what is behind them.
  ScrollTrigger.batch('.pz-tile, .pz-card, .pz-pane', {
    start: 'top 92%',
    once: true,
    onEnter: (batch) => gsap.from(batch, { y: 54, opacity: 0, duration: 1.2, ease: 'expo.out', stagger: 0.09, clearProps: 'transform,opacity' }),
  });
  // the plain lists come in line by line
  ScrollTrigger.batch('.pz-row, .pz-q, .pz-stop, .pz-extras li', {
    start: 'top 94%',
    once: true,
    onEnter: (batch) => gsap.from(batch, { y: 26, opacity: 0, duration: 1, ease: 'expo.out', stagger: 0.06, clearProps: 'transform,opacity' }),
  });
  const word = $('.pz-foot-word');
  if (word) gsap.from(word, { yPercent: 34, ease: 'none', scrollTrigger: { trigger: word, start: 'top bottom', end: 'bottom bottom', scrub: 0.4 } });
}

// --------------------------------------------- the other pages' parts

function initPages() {
  // pricing: the two ladders and their billing switches (src/pricing.js)
  if ($('[data-solo-plan], [data-company-plan]')) initPricing(document, 'en');
  const ladders = $$('[data-ladder-pick]');
  for (const button of ladders) {
    button.addEventListener('click', () => {
      for (const other of ladders) other.setAttribute('aria-pressed', String(other === button));
      for (const ladder of $$('[data-ladder]')) ladder.hidden = ladder.dataset.ladder !== button.dataset.ladderPick;
      // the other ladder's switch could not be measured while it was hidden
      $$('.pz-seg').forEach(seg);
      ScrollTrigger.refresh();
      if (!motion) return;
      const shown = $(`[data-ladder="${button.dataset.ladderPick}"]`);
      gsap.fromTo($$('.pz-plan', shown), { y: 36, opacity: 0 }, { y: 0, opacity: 1, duration: 0.9, ease: 'expo.out', stagger: 0.07, overwrite: true, clearProps: 'transform,opacity' });
    });
  }
  // a new billing period: the prices come up out of a blur (src/pricing.js
  // has just written them)
  for (const button of $$('[data-solo-interval], [data-billing-interval]')) {
    if (!motion) break;
    button.addEventListener('click', () => {
      const prices = $$('[data-solo-plan] .g-price, [data-company-plan] .g-price', button.closest('[data-ladder]'));
      gsap.fromTo(prices, { yPercent: 28, opacity: 0, filter: 'blur(8px)' }, { yPercent: 0, opacity: 1, filter: 'blur(0px)', duration: 0.8, ease: 'expo.out', stagger: 0.06, overwrite: true, clearProps: 'transform,opacity,filter' });
    });
  }
  // every segmented control slides its thumb to the pressed segment
  const seg = (group) => {
    const on = $('[aria-pressed="true"]', group);
    if (!on) return;
    group.style.setProperty('--x', `${on.offsetLeft}px`);
    group.style.setProperty('--w', `${on.offsetWidth}px`);
  };
  for (const group of $$('.pz-seg')) {
    seg(group);
    group.addEventListener('click', () => requestAnimationFrame(() => seg(group)));
  }
  const settle = () => $$('.pz-seg').forEach(seg);
  document.fonts?.ready.then(settle);
  window.addEventListener('resize', settle);

  // questions open and close at the pace of everything else
  for (const item of $$('.pz-q')) {
    const summary = $('summary', item);
    const body = $('.pz-q-a', item);
    if (!summary || !body || !motion) continue;
    summary.addEventListener('click', (event) => {
      event.preventDefault();
      const opening = !item.open || item.hasAttribute('data-shut');
      if (opening) item.open = true;
      // the sign turns at once, the answer follows
      item.toggleAttribute('data-shut', !opening);
      gsap.killTweensOf(body);
      gsap.fromTo(
        body,
        { height: opening ? 0 : body.offsetHeight, opacity: opening ? 0 : 1 },
        {
          height: opening ? 'auto' : 0,
          opacity: opening ? 1 : 0,
          duration: 0.6,
          ease: 'expo.out',
          onComplete: () => {
            if (!opening) item.open = false;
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
    const steps = $$('.pz-stop', path);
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
initWork();
initTools();
initFamily();
initPages();
initTouches();

// the type decides where everything sits: measure again once it is in
document.fonts?.ready.then(() => ScrollTrigger.refresh());
