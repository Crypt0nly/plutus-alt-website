// Design preview: the bar at the very top of a marketing page that switches
// between the current design, the two glass studies drawn on it (Aurora,
// Obsidian) and Prism, the glass design built from scratch.
// See docs/glass-designs.md.
//
// Two kinds of design sit behind the same bar:
//
// - Aurora and Obsidian restyle the page they are on. The head script
//   (partials/head.html) has already resolved the stored choice and decided
//   whether the bar shows, before first paint. A choice is stored and the
//   page reloads into it: every measurement the scroll choreography took
//   (pins, split headlines, the opening's height) is then taken again in the
//   new design, instead of being patched in place.
// - Prism has markup of its own, so it lives on pages of its own under
//   /prism. Choosing it is a navigation to the same page there, and choosing
//   anything else from a Prism page is a navigation back.

const KEY = 'ocur-design';
export const DESIGNS = ['current', 'aurora', 'obsidian', 'prism'];
const PRISM = '/prism';
const PRISM_PAGES = ['/', '/product', '/pricing', '/faq', '/contact'];

export const activeDesign = () => {
  const design = document.documentElement.dataset.design;
  return DESIGNS.includes(design) ? design : 'current';
};

const bare = (path) => (path === '/' ? '/' : path.replace(/\/+$/, ''));

// /pricing → /prism/pricing. Prism is English only, so a German page goes to
// its English twin; a page Prism does not draw goes to its home page.
export function prismPath(pathname) {
  let path = bare(pathname);
  if (path === '/de') path = '/';
  else if (path.startsWith('/de/')) path = path.slice(3);
  if (!PRISM_PAGES.includes(path)) path = '/';
  return path === '/' ? PRISM : PRISM + path;
}

// /prism/pricing → /pricing
export function classicPath(pathname) {
  const path = bare(pathname);
  if (path === PRISM) return '/';
  return path.startsWith(`${PRISM}/`) ? path.slice(PRISM.length) : path;
}

// The address without ?design=…: the parameter would otherwise win over the
// choice just made on the next load.
function cleanUrl() {
  const url = new URL(location.href);
  if (!url.searchParams.has('design')) return;
  url.searchParams.delete('design');
  history.replaceState(history.state, '', url.pathname + url.search + url.hash);
}

function store(design) {
  try {
    if (design) localStorage.setItem(KEY, design);
    else localStorage.removeItem(KEY);
  } catch {
    /* private mode: the choice lasts for this page only */
  }
}

function choose(design) {
  const from = activeDesign();
  if (design === from) return;
  if (design === 'prism') {
    // the classic page keeps whatever design it had; Prism is an address
    location.assign(prismPath(location.pathname));
    return;
  }
  store(design);
  if (from === 'prism') {
    location.assign(classicPath(location.pathname));
    return;
  }
  cleanUrl();
  location.reload();
}

// Closing puts the current design back and takes the bar away. On ocur.ai it
// stays away until a page is opened with ?design=… again; on a preview or a
// local build it returns with the next page, since that is what it is for.
function close(bar) {
  const from = activeDesign();
  store(null);
  if (from !== 'current') {
    try {
      sessionStorage.setItem('ocur-design-closed', '1');
    } catch {
      /* ignore */
    }
    if (from === 'prism') location.assign(classicPath(location.pathname));
    else {
      cleanUrl();
      location.reload();
    }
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
  // closed a moment ago from another design: stay closed for this page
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
