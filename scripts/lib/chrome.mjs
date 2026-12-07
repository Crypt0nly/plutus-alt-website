// The site chrome — the floating nav, the phone menu and the footer — drawn
// once from src/site.js for every page and language, in the site's design
// (Prism, src/prism/prism.css). enrichPage() in discovery.mjs places it on
// the dev server, in the Vite build and again after the German prerender, so
// a page never carries a hand-written copy that could drift from the others.
// The /be-ai game keeps its own nav (header[data-nav="own"]), and a design
// preview (docs/glass-designs.md) keeps its own chrome altogether.

import { NAV, CONTACT, TALK, SIGN_IN, SIGN_UP, DOWNLOAD, BOOK_URL, X_URL, localize, navItemFor } from '../../src/site.js';
import { contentPages } from '../../content/pages.js';

const T = {
  en: {
    primary: 'Primary',
    menu: 'Menu',
    home: 'Home',
    brand: 'Ocur — home',
    login: 'Log in',
    free: 'Start free',
    book: 'Book a demo',
    language: 'Language',
    theme: 'Switch to dark mode',
    tag: 'Say it — or don’t. It happens. You stay in charge.',
    org: 'a product of OcurAI, Inc.',
    x: 'Ocur on X',
    cols: ['Product', 'Get started', 'Trust'],
    overview: 'Overview',
    download: 'Download desktop app',
    game: 'Be the AI — the game',
    privacy: 'Privacy Policy',
    terms: 'Terms of Service',
    data: 'Where your data goes',
  },
  de: {
    primary: 'Hauptnavigation',
    menu: 'Menü',
    home: 'Startseite',
    brand: 'Ocur — Startseite',
    login: 'Anmelden',
    free: 'Kostenlos starten',
    book: 'Demo buchen',
    language: 'Sprache',
    theme: 'Zum dunklen Modus wechseln',
    tag: 'Sag es — oder nicht. Es passiert. Du behältst die Kontrolle.',
    org: 'ein Produkt der OcurAI, Inc.',
    x: 'Ocur auf X',
    cols: ['Produkt', 'Loslegen', 'Vertrauen'],
    overview: 'Überblick',
    download: 'Desktop-App herunterladen',
    game: 'Sei die KI — das Spiel',
    privacy: 'Datenschutz',
    terms: 'AGB',
    data: 'Wohin deine Daten gehen',
  },
};

const escape = (text) => String(text).replace(/[&<>"']/g, (char) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[char]));
const home = (lang) => (lang === 'de' ? '/de' : '/');

// The pages the nav names: the three destinations and the contact page.
const LINKS = [...NAV, CONTACT];
const currentOf = (lang, path) => (path === localize(CONTACT.path, lang) ? CONTACT : navItemFor(path));

const brand = (lang) => `<a class="pz-brand" href="${home(lang)}" aria-label="${T[lang].brand}"><svg aria-hidden="true"><use href="#pz-mark" /></svg><span>Ocur</span></a>`;

// Sun on the light canvas, moon on the dark one (src/prism/chrome.js turns
// the theme and keeps the label in step).
const themeButton = (lang) =>
  `<button class="pz-theme" type="button" aria-label="${T[lang].theme}"><svg viewBox="0 0 24 24" aria-hidden="true"><circle class="pz-theme-sun" cx="12" cy="12" r="4.2" /><path class="pz-theme-rays" d="M12 2.5v2M12 19.5v2M4.6 4.6 6 6m12 12 1.4 1.4M2.5 12h2m15 0h2M4.6 19.4 6 18M18 6l1.4-1.4" /><path class="pz-theme-moon" d="M20 14.5A8 8 0 0 1 9.5 4a8 8 0 1 0 10.5 10.5Z" /></svg></button>`;

// The current page is marked here, at build time; a capsule slides to the
// link under the pointer and home to this one (src/prism/chrome.js).
export function renderNav(lang, path) {
  const t = T[lang];
  const current = currentOf(lang, path);
  const links = LINKS.map((item) => `<a href="${localize(item.path, lang)}"${item === current ? ' aria-current="page"' : ''}>${escape(item[lang])}</a>`).join('');
  return `<div class="pz-nav-pill">
        ${brand(lang)}
        <nav class="pz-links" aria-label="${t.primary}"><span class="pz-links-thumb" aria-hidden="true"></span>${links}</nav>
        ${themeButton(lang)}
        <a class="pz-login" href="${SIGN_IN}">${t.login}</a>
        <a class="pz-btn pz-btn-sm pz-nav-free" href="${SIGN_UP}"><span>${t.free}</span></a>
        <button class="pz-burger" type="button" aria-label="${t.menu}" aria-expanded="false" aria-controls="pz-menu"><i></i><i></i></button>
      </div>`;
}

// EN | DE: real links, so the choice is shareable. Drawn only for a page
// that has a twin in the other language.
export function languageLinks(en, de, lang) {
  const t = T[lang];
  return `<div class="pz-lang" role="group" aria-label="${t.language}">${[['en', en], ['de', de]].map(([code, url]) =>
    `<a href="${escape(new URL(url, 'https://ocur.ai').pathname)}" lang="${code}" hreflang="${code}"${code === lang ? ' aria-current="true"' : ''}>${code.toUpperCase()}</a>`).join('')}</div>`;
}

const languages = (lang, alternates) => (alternates ? languageLinks(alternates.en, alternates.de, lang) : '');

export function renderMenu(lang, path, alternates) {
  const t = T[lang];
  const current = currentOf(lang, path);
  const links = [`<a href="${home(lang)}"${path === home(lang) ? ' aria-current="page"' : ''}>${t.home}</a>`,
    ...LINKS.map((item) => `<a href="${localize(item.path, lang)}"${item === current ? ' aria-current="page"' : ''}>${escape(item[lang])}</a>`)].join('');
  return `<div class="pz-menu" id="pz-menu" hidden>
      <nav aria-label="${t.menu}">${links}</nav>
      <div class="pz-menu-cta">
        <a class="pz-btn" href="${SIGN_UP}"><span>${t.free}</span></a>
        <a class="pz-btn pz-btn-glass" href="${SIGN_IN}"><span>${t.login}</span></a>
        <a class="pz-btn pz-btn-glass" href="${BOOK_URL}" target="_blank" rel="noopener" data-book="menu"><span>${t.book}</span></a>
      </div>
      ${languages(lang, alternates)}
    </div>`;
}

export function renderFooter(lang, alternates) {
  const t = T[lang];
  const guides = contentPages.map((page) => [page.path, page[lang].label]);
  const col = (title, links) => `<nav class="pz-foot-col" aria-label="${escape(title)}"><p>${escape(title)}</p>${links.join('')}</nav>`;
  const link = (href, label, extra = '') => `<a href="${href.startsWith('/') ? localize(href, lang) : href}"${extra}>${escape(label)}</a>`;
  return `<div class="pz-foot-in">
        <div class="pz-foot-top">
          ${brand(lang)}
          <p class="pz-foot-tag">${t.tag}</p>
        </div>
        ${col(t.cols[0], [link('/product', t.overview), ...guides.map(([href, label]) => link(href, label)), link(DOWNLOAD, t.download, ' data-download="footer"')])}
        ${col(t.cols[1], [link('/pricing', NAV[1][lang]), link(BOOK_URL, t.book, ' target="_blank" rel="noopener" data-book="footer"'), link(TALK, CONTACT[lang]), link('/faq', NAV[2][lang]), link('/be-ai', t.game)])}
        ${col(t.cols[2], [link('/privacy', t.privacy), link('/terms', t.terms), link('/data', t.data), ...(lang === 'de' ? [link('/de/impressum', 'Impressum')] : [])])}
        <div class="pz-foot-base">
          <span>Ocur © <span data-year>2026</span> · ${t.org}</span>
          <span class="pz-foot-tools">
            ${languages(lang, alternates)}
            ${themeButton(lang)}
            <a class="pz-x" href="${X_URL}" target="_blank" rel="noopener" aria-label="${t.x}" title="${t.x}"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M18.901 1.153h3.68l-8.04 9.19L24 22.846h-7.406l-5.8-7.584-6.638 7.584H.474l8.6-9.83L0 1.154h7.594l5.243 6.932ZM17.61 20.644h2.039L6.486 3.24H4.298Z" /></svg></a>
          </span>
        </div>
      </div>
      <p class="pz-foot-word" aria-hidden="true">Ocur</p>`;
}
