// Design preview: the bar at the very top of a marketing page that switches
// between the current design and the glass designs built from scratch, Prism
// and Flute. See docs/glass-designs.md.
//
// A glass design has markup of its own, so it lives on pages of its own
// (/prism, /flute). Choosing one is a navigation to the same page there, and
// choosing "Current" from one is a navigation back. Nothing restyles a page
// in place, so there is no design to store: the one thing kept is that the
// visitor has seen the bar, so that it is still there after the way back.

const KEY = 'ocur-design';
export const STUDIES = ['prism', 'flute'];
export const DESIGNS = ['current', ...STUDIES];
const STUDY_PAGES = ['/', '/product', '/pricing', '/faq', '/contact'];

export const activeDesign = () => {
  const design = document.documentElement.dataset.design;
  return DESIGNS.includes(design) ? design : 'current';
};

const bare = (path) => (path === '/' ? '/' : path.replace(/\/+$/, ''));
const studyOf = (path) => STUDIES.find((study) => path === `/${study}` || path.startsWith(`/${study}/`));

// /prism/pricing → /pricing
export function classicPath(pathname) {
  const path = bare(pathname);
  const study = studyOf(path);
  if (!study) return path;
  return path === `/${study}` ? '/' : path.slice(study.length + 1);
}

// /pricing → /prism/pricing, and /prism/pricing → /flute/pricing. A glass
// design is English only, so a German page goes to its English twin; a page
// the design does not draw goes to its home page.
export function studyPath(study, pathname) {
  let path = classicPath(pathname);
  if (path === '/de') path = '/';
  else if (path.startsWith('/de/')) path = path.slice(3);
  if (!STUDY_PAGES.includes(path)) path = '/';
  return path === '/' ? `/${study}` : `/${study}${path}`;
}

// The address without ?design=…: the bar has been asked for, once is enough.
function cleanUrl() {
  const url = new URL(location.href);
  if (!url.searchParams.has('design')) return;
  url.searchParams.delete('design');
  history.replaceState(history.state, '', url.pathname + url.search + url.hash);
}

function remember(seen) {
  try {
    if (seen) localStorage.setItem(KEY, 'current');
    else localStorage.removeItem(KEY);
  } catch {
    /* private mode: the bar lasts for this page only */
  }
}

function choose(design) {
  const from = activeDesign();
  if (design === from) return;
  if (STUDIES.includes(design)) {
    location.assign(studyPath(design, location.pathname));
    return;
  }
  // back to the current design, with the bar still there
  remember(true);
  location.assign(classicPath(location.pathname));
}

// Closing takes the bar away and, from a glass design, goes back to the
// current one. On ocur.ai the bar stays away until a page is opened with
// ?design=… again; on a preview or a local build it returns with the next
// page, since that is what it is for.
function close(bar) {
  remember(false);
  if (activeDesign() !== 'current') {
    try {
      sessionStorage.setItem('ocur-design-closed', '1');
    } catch {
      /* ignore */
    }
    location.assign(classicPath(location.pathname));
    return;
  }
  cleanUrl();
  bar.hidden = true;
  delete document.documentElement.dataset.designBar;
}

export function initDesignSwitch({ onPick } = {}) {
  const root = document.documentElement;
  const bar = document.getElementById('dz-bar');
  if (!bar) return;
  // closed a moment ago from a glass design: stay closed for this page
  let closed = false;
  try {
    closed = sessionStorage.getItem('ocur-design-closed') === '1';
    sessionStorage.removeItem('ocur-design-closed');
  } catch {
    /* ignore */
  }
  if (closed || !('designBar' in root.dataset)) {
    delete root.dataset.designBar;
    return;
  }
  bar.hidden = false;
  cleanUrl();
  const current = activeDesign();
  bar.querySelectorAll('[data-design-pick]').forEach((button) => {
    const design = button.dataset.designPick;
    button.setAttribute('aria-pressed', String(design === current));
    button.addEventListener('click', () => {
      onPick?.(design);
      choose(design);
    });
  });
  bar.querySelector('.dz-bar-close')?.addEventListener('click', () => close(bar));
}
