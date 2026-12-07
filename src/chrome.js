// The game's own chrome (/be-ai): its nav's scroll edge and the lens that
// follows the section on screen. The rest of the site wears the design in
// src/prism, with chrome of its own (src/prism/chrome.js). One passive
// scroll listener, coalesced into a single animation frame.

// The lens: the app tab bar's selection, sliding between section links.
function createLens(links) {
  const anchors = [...links.querySelectorAll('a[href^="#"]')];
  const targets = anchors.map((a) => document.getElementById(a.getAttribute('href').slice(1)));
  if (!anchors.length || targets.some((el) => !el)) return null;
  const lens = document.createElement('span');
  lens.className = 'g-lens';
  lens.setAttribute('aria-hidden', 'true');
  links.prepend(lens);
  let active = -1;

  const place = () => {
    const anchor = anchors[active];
    if (!anchor) {
      links.classList.remove('has-lens');
      return;
    }
    lens.style.width = `${anchor.offsetWidth}px`;
    lens.style.transform = `translateX(${anchor.offsetLeft}px)`;
    links.classList.add('has-lens');
  };

  const update = () => {
    const line = innerHeight * 0.42;
    let next = -1;
    targets.forEach((el, i) => {
      if (el.getBoundingClientRect().top <= line) next = i;
    });
    // past the end of the last chapter nothing is current
    if (next === targets.length - 1 && targets[next].getBoundingClientRect().bottom < line) next = -1;
    if (next === active) return;
    const appearing = active === -1;
    active = next;
    anchors.forEach((a, i) => (i === active ? a.setAttribute('aria-current', 'true') : a.removeAttribute('aria-current')));
    if (appearing) {
      // arrive in place, rather than sliding in from the first link
      lens.style.transition = 'opacity 240ms ease';
      place();
      void lens.offsetWidth;
      lens.style.transition = '';
    } else {
      place();
    }
  };

  if ('ResizeObserver' in window) new ResizeObserver(place).observe(links);
  return { update };
}

export function initChrome() {
  const root = document.documentElement;
  const links = document.querySelector('.g-nav .g-links');
  const lens = links ? createLens(links) : null;
  let frame = 0;

  const sync = () => {
    frame = 0;
    root.classList.toggle('is-scrolled', scrollY > 4);
    lens?.update();
  };
  const request = () => {
    if (!frame) frame = requestAnimationFrame(sync);
  };

  addEventListener('scroll', request, { passive: true });
  addEventListener('resize', request, { passive: true });
  addEventListener('pageshow', request);
  sync();
}
