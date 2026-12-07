// Design preview: the bar at the very top of a marketing page that switches
// between the current design and the two glass studies (Aurora, Obsidian).
// See docs/glass-designs.md.
//
// The head script (partials/head.html) has already resolved the design and
// decided whether the bar shows, before first paint. This module only wires
// the bar's buttons. A choice is stored and the page reloads into it: every
// measurement the scroll choreography took (pins, split headlines, the
// opening's height) is then taken again in the new design, instead of being
// patched in place.

const KEY = 'ocur-design';
export const DESIGNS = ['current', 'aurora', 'obsidian'];

export const activeDesign = () => {
  const design = document.documentElement.dataset.design;
  return DESIGNS.includes(design) ? design : 'current';
};

// The address without ?design=…: the parameter would otherwise win over the
// choice just made on the next load.
function cleanUrl() {
  const url = new URL(location.href);
  if (!url.searchParams.has('design')) return;
  url.searchParams.delete('design');
  history.replaceState(history.state, '', url.pathname + url.search + url.hash);
}

function choose(design) {
  try {
    localStorage.setItem(KEY, design);
  } catch {
    /* private mode: the choice lasts for this page only */
  }
  cleanUrl();
  if (design === activeDesign()) return;
  location.reload();
}

// Closing puts the current design back and takes the bar away. On ocur.ai it
// stays away until a page is opened with ?design=… again; on a preview or a
// local build it returns with the next page, since that is what it is for.
function close(bar) {
  try {
    localStorage.removeItem(KEY);
  } catch {
    /* ignore */
  }
  cleanUrl();
  if (activeDesign() !== 'current') {
    try {
      sessionStorage.setItem('ocur-design-closed', '1');
    } catch {
      /* ignore */
    }
    location.reload();
    return;
  }
  bar.hidden = true;
  delete document.documentElement.dataset.designBar;
}

export function initDesignSwitch({ onPick } = {}) {
  const root = document.documentElement;
  const bar = document.getElementById('dz-bar');
  if (!bar) return;
  // closed a moment ago from a glass study: stay closed for this page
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
