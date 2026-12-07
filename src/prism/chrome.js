// The site's chrome in the browser, shared by every page in the site's
// design: the marketing pages (main.js) and the reading pages (reading.js).
// The nav, the phone menu and the footer are drawn at build time
// (scripts/lib/chrome.mjs), the current page already marked; this gives them
// their behaviour. No animation library: main.js adds its own motion through
// the hooks below.

import { track } from '../analytics.js';
import { readCampaign } from '../attribution.js';
import { SIGNUP_LINKS } from '../doors.js';

const root = document.documentElement;
const $ = (selector, scope = document) => scope.querySelector(selector);
const $$ = (selector, scope = document) => [...scope.querySelectorAll(selector)];

// ------------------------------------------------------------ the theme

const THEME_KEY = 'ocur-theme';
const THEME_LABELS = {
  en: { light: 'Switch to light mode', dark: 'Switch to dark mode' },
  de: { light: 'Zum hellen Modus wechseln', dark: 'Zum dunklen Modus wechseln' },
};

// The head has already resolved the theme (partials/prism-head.html). The
// buttons turn it, and it follows the system until the visitor has chosen.
export function initTheme(onChange) {
  const meta = $('meta[name="theme-color"]');
  const buttons = $$('.pz-theme');
  const paint = () => {
    const dark = root.dataset.theme === 'dark';
    const labels = THEME_LABELS[root.lang === 'de' ? 'de' : 'en'];
    meta?.setAttribute('content', dark ? '#060608' : '#f4f4f6');
    for (const button of buttons) button.setAttribute('aria-label', dark ? labels.light : labels.dark);
    onChange?.(dark);
  };
  const kept = () => {
    try {
      return localStorage.getItem(THEME_KEY);
    } catch {
      return null;
    }
  };
  for (const button of buttons) {
    button.addEventListener('click', () => {
      root.dataset.theme = root.dataset.theme === 'dark' ? 'light' : 'dark';
      try {
        localStorage.setItem(THEME_KEY, root.dataset.theme);
      } catch {
        /* private mode: the choice lasts for this page */
      }
      paint();
    });
  }
  window.matchMedia('(prefers-color-scheme: dark)').addEventListener('change', (event) => {
    if (kept() === 'light' || kept() === 'dark') return;
    root.dataset.theme = event.matches ? 'dark' : 'light';
    paint();
  });
  paint();
}

// -------------------------------------------------------------- the nav

// `onOpen(menu)` runs each time the phone menu opens.
export function initNav({ onOpen } = {}) {
  const nav = $('#pz-nav');
  if (!nav) return;
  const stick = () => nav.toggleAttribute('data-stuck', window.scrollY > 24);
  stick();
  window.addEventListener('scroll', stick, { passive: true });

  // a capsule slides to the link under the pointer, and home to the current page
  const links = $('.pz-links', nav);
  if (links) {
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
    window.addEventListener('resize', () => rest(current));
    rest(current);
  }

  const burger = $('.pz-burger', nav);
  const menu = $('#pz-menu');
  if (!burger || !menu) return;
  const set = (open) => {
    burger.setAttribute('aria-expanded', String(open));
    menu.hidden = !open;
    root.style.overflow = open ? 'hidden' : '';
    if (open) {
      track('mobile_menu_open');
      onOpen?.(menu);
    }
  };
  burger.addEventListener('click', () => set(menu.hidden));
  menu.addEventListener('click', (event) => event.target.closest('a') && set(false));
  window.addEventListener('keydown', (event) => event.key === 'Escape' && !menu.hidden && (set(false), burger.focus()));
  window.matchMedia('(min-width: 861px)').addEventListener('change', (event) => event.matches && set(false));
}

// --------------------------------------------------------- the language

// EN | DE are real links to this page's twin. Following one is also a
// choice: it is kept, so the next visit opens in that language (src/i18n.js
// and the redirects in vercel.json read it).
export function initLanguage() {
  for (const link of $$('.pz-lang a[lang]')) {
    link.addEventListener('click', () => {
      const lang = link.lang === 'de' ? 'de' : 'en';
      try {
        localStorage.setItem('ocur-lang', lang);
      } catch {
        /* storage blocked: the cookie still carries it */
      }
      document.cookie = `ocur-lang=${lang};path=/;max-age=31536000;SameSite=Lax`;
    });
  }
}

export function setYear() {
  const year = String(new Date().getFullYear());
  for (const node of $$('[data-year]')) node.textContent = year;
}

// ------------------------------------------------------------ the doors

// Where a sign-up link sits, for signup_click. The first match wins, so the
// phone menu is checked before the nav, and a plan before its page.
const SIGNUP_PLACES = [
  ['#pz-menu', 'menu'],
  ['.pz-nav', 'nav'],
  ['.pz-hero', 'hero'],
  ['.pz-family', 'products'],
  ['.pz-plan', 'pricing-card'],
  ['.pz-fine', 'pricing-pilot'],
  ['#pricing-faq', 'pricing-faq'],
  ['.pz-final', 'final'],
  ['.pz-foot', 'footer'],
  ['.pz-solo', 'contact'],
  ['.pz-qs', 'faq'],
  ['.l-cta', 'guide'],
];

export function signupPlacement(link) {
  for (const [selector, name] of SIGNUP_PLACES) if (link.closest(selector)) return name;
  // anywhere else on the product page: the section it closes
  const section = link.closest('main section[id]');
  return section ? `product-${section.id}` : 'page';
}

// Every Book a demo, on any page, is counted by where it sits (data-book).
// Every way into sign-up (Start free, Get Pro, …) is counted as signup_click,
// with where it sits, the plan it carries and the visit's campaign tags.
// The X Ads conversions ride in src/xads.js.
export function initDoors() {
  for (const link of $$('a[data-book]')) {
    link.addEventListener('click', () => track('book_demo_click', { placement: link.dataset.book }));
  }
  for (const link of $$(SIGNUP_LINKS)) {
    link.addEventListener('click', () => {
      let plan = 'free';
      let interval;
      let product = 'ocur';
      let drop;
      try {
        const url = new URL(link.href);
        plan = url.searchParams.get('plan') || 'free';
        interval = url.searchParams.get('interval') || undefined;
        if (url.host === 'oworlds.ai' || url.pathname.startsWith('/worlds')) {
          product = 'oworlds';
          drop = url.searchParams.get('drop') || undefined;
        }
      } catch {
        /* not a URL: counted as a free sign-up */
      }
      track('signup_click', { placement: signupPlacement(link), plan, interval, product, drop, ...readCampaign() });
    });
  }
  for (const link of $$('a[data-demo]')) {
    link.addEventListener('click', () => track('demo_click', { product: link.dataset.demo, placement: signupPlacement(link), ...readCampaign() }));
  }
  // a plan's "talk to us first": which plan the form opens for
  for (const link of $$('a[data-talk]')) {
    link.addEventListener('click', () => track('talk_open', { plan: link.dataset.talk }));
  }
}

// ------------------------------------------- a reading page's contents

// The table of contents beside a long page marks the chapter being read.
export function initContents() {
  const anchors = $$('.l-toc a[href^="#"]');
  const targets = anchors.map((anchor) => document.getElementById(decodeURIComponent(anchor.getAttribute('href').slice(1))));
  if (!anchors.length || targets.some((target) => !target)) return;
  let active = -1;
  let frame = 0;
  const update = () => {
    frame = 0;
    const line = window.innerHeight * 0.3;
    let next = 0;
    targets.forEach((target, index) => {
      if (target.getBoundingClientRect().top <= line) next = index;
    });
    if (next === active) return;
    active = next;
    anchors.forEach((anchor, index) => (index === active ? anchor.setAttribute('aria-current', 'true') : anchor.removeAttribute('aria-current')));
  };
  const ask = () => {
    if (!frame) frame = requestAnimationFrame(update);
  };
  window.addEventListener('scroll', ask, { passive: true });
  window.addEventListener('resize', ask, { passive: true });
  update();
}
