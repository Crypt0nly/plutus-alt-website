// Dark/light theme. The inline <head> script resolves the theme before
// first paint (stored choice → OS preference → dark); this module renders
// the toggle and keeps the browser's theme colour in step. The choice
// persists in localStorage under the ocur-theme key. A glass study
// (docs/glass-designs.md) keeps its own choice beside it, so trying one
// never changes the theme of the current design.

import { currentLang } from './i18n.js';

// Browser chrome follows the same neutral canvas as every page.
const CANVAS = {
  current: { dark: '#000000', light: '#f2f2f7' },
  aurora: { dark: '#070a1c', light: '#eef0fb' },
  obsidian: { dark: '#050609', light: '#eceef2' },
};
const currentDesign = () => {
  const design = document.documentElement.dataset.design;
  return design in CANVAS ? design : 'current';
};
export const themeKey = (design = currentDesign()) => (design === 'current' ? 'ocur-theme' : `ocur-theme-${design}`);
const LABEL = {
  en: { toLight: 'Switch to light mode', toDark: 'Switch to dark mode' },
  de: { toLight: 'Zum hellen Modus wechseln', toDark: 'Zum dunklen Modus wechseln' },
};
// Lucide sun and moon, drawn with currentColor.
const SUN =
  '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2m-7.07-17.07 1.41 1.41m11.32 11.32 1.41 1.41M2 12h2m16 0h2M6.34 17.66l-1.41 1.41M19.07 4.93l-1.41 1.41"/></svg>';
const MOON = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3a6 6 0 0 0 9 9 9 9 0 1 1-9-9Z"/></svg>';

const currentTheme = () => (document.documentElement.dataset.theme === 'light' ? 'light' : 'dark');

export function syncThemeColor() {
  const meta = document.querySelector('meta[name="theme-color"]');
  if (!meta) return;
  meta.setAttribute('content', CANVAS[currentDesign()][currentTheme()]);
}

// The toggle sits with the language switch in each .g-prefs group (the
// footer and the phone menu); a page without one (the game) keeps it in
// its nav. Every copy shows the same state.
export function initThemeToggle() {
  const labels = LABEL[currentLang] || LABEL.en;
  const groups = [...document.querySelectorAll('.g-prefs')];
  const nav = document.querySelector('.g-nav');
  if (!groups.length && !nav) return;

  const buttons = [];
  const render = () => {
    const theme = currentTheme();
    buttons.forEach((btn) => {
      // moon in dark mode (tap → light), sun in light mode
      btn.innerHTML = theme === 'light' ? SUN : MOON;
      btn.setAttribute('aria-label', theme === 'light' ? labels.toDark : labels.toLight);
      btn.title = btn.getAttribute('aria-label');
    });
    syncThemeColor();
  };
  const make = () => {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'g-theme';
    btn.addEventListener('click', () => {
      const next = currentTheme() === 'light' ? 'dark' : 'light';
      document.documentElement.dataset.theme = next;
      try {
        localStorage.setItem(themeKey(), next);
      } catch {
        /* ignore */
      }
      render();
    });
    buttons.push(btn);
    return btn;
  };

  if (groups.length) groups.forEach((group) => group.append(make()));
  else nav.insertBefore(make(), nav.querySelector('.g-btn-sm'));
  render();
}
