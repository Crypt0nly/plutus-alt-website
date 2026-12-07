// The design preview (docs/glass-designs.md): the bar at the top of the
// marketing pages, the two glass studies drawn on them (Aurora, Obsidian)
// and Prism, the glass design on pages of its own. What these tests guard
// is the promise that the current design is untouched: a study only exists
// under html[data-design='…'], the bar under html[data-design-bar], and
// Prism under /prism, where no search engine is asked to look.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { load } from 'cheerio';
import { fillPartials } from '../scripts/lib/partials.mjs';
import { english, fileFor, PAGES } from './pages.mjs';
import { classicPath, DESIGNS, prismPath } from '../src/designs/switch.js';

const read = (path) => readFileSync(new URL(`../${path}`, import.meta.url), 'utf8');

// Every style rule's selector list in a stylesheet, whatever at-rule it sits
// in. Keyframes are skipped: their "selectors" are percentages.
function selectors(css) {
  const found = [];
  const walk = (block) => {
    let depth = 0;
    let start = 0;
    let prelude = '';
    for (let i = 0; i < block.length; i += 1) {
      const char = block[i];
      if (char === '{') {
        if (depth === 0) {
          prelude = block.slice(start, i).trim();
          start = i + 1;
        }
        depth += 1;
      } else if (char === '}') {
        depth -= 1;
        if (depth === 0) {
          const body = block.slice(start, i);
          if (/^@(media|supports|container|layer)\b/.test(prelude)) walk(body);
          else if (!prelude.startsWith('@')) found.push(prelude.replace(/\s+/g, ' '));
          start = i + 1;
        }
      } else if (char === ';' && depth === 0) {
        start = i + 1; // an at-rule without a block
      }
    }
  };
  walk(css.replace(/\/\*[\s\S]*?\*\//g, ''));
  return found;
}

// a selector list, split at the commas that are not inside :is(…)
function parts(list) {
  const out = [];
  let depth = 0;
  let from = 0;
  for (let i = 0; i < list.length; i += 1) {
    if (list[i] === '(') depth += 1;
    else if (list[i] === ')') depth -= 1;
    else if (list[i] === ',' && depth === 0) {
      out.push(list.slice(from, i).trim());
      from = i + 1;
    }
  }
  out.push(list.slice(from).trim());
  return out;
}

test('every marketing page carries the bar and the light layer once', () => {
  for (const path of PAGES) {
    const $ = english(path);
    assert.equal($('#dz-bar').length, 1, `${path} has the bar`);
    assert.notEqual($('#dz-bar').attr('hidden'), undefined, `${path}: the bar stays hidden until the head script allows it`);
    assert.deepEqual(
      $('#dz-bar [data-design-pick]')
        .toArray()
        .map((button) => $(button).attr('data-design-pick')),
      DESIGNS,
    );
    assert.ok($('#dz-bar .dz-bar-close').attr('aria-label'), 'the close button has a name');
    assert.equal($('.dz-ambient').length, 1);
    assert.equal($('.dz-ambient').attr('aria-hidden'), 'true');
    assert.ok($('body').children('.dz-bar').length, 'the bar is a direct child of the body, above the nav');
  }
});

test('the design is resolved before first paint, and ocur.ai shows no bar unasked', () => {
  const $ = load(fillPartials(read(fileFor('/'))));
  const script = $('head script')
    .toArray()
    .map((element) => $(element).html())
    .find((text) => text.includes('ocur-design'));
  assert.ok(script, 'the head script resolves the design');

  // run it against a small stand-in for the browser
  const run = ({ hostname, search = '', pathname = '/', stored = {}, session = {} }) => {
    const store = { ...stored };
    const went = [];
    const root = { classList: { add() {} }, dataset: {} };
    const links = [];
    const document = {
      documentElement: root,
      head: { appendChild: (link) => links.push(link) },
      createElement: () => ({}),
    };
    const window = { matchMedia: () => ({ matches: false }) };
    const storage = (bag) => ({ getItem: (key) => (key in bag ? bag[key] : null), setItem: (key, value) => (bag[key] = value) });
    new Function('document', 'window', 'location', 'localStorage', 'sessionStorage', 'URLSearchParams', script)(
      document,
      window,
      { hostname, search, pathname, replace: (to) => went.push(to) },
      storage(store),
      storage({ ...session }),
      URLSearchParams,
    );
    return { root: root.dataset, store, links, went };
  };

  const visitor = run({ hostname: 'ocur.ai' });
  assert.equal('design' in visitor.root, false, 'a visitor gets the current design');
  assert.equal('designBar' in visitor.root, false, 'and no bar');
  assert.equal(visitor.links.length, 0, 'and downloads no study font');

  const www = run({ hostname: 'www.ocur.ai' });
  assert.equal('designBar' in www.root, false);

  const asked = run({ hostname: 'ocur.ai', search: '?design=obsidian' });
  assert.equal(asked.root.design, 'obsidian');
  assert.equal(asked.root.theme, 'dark', 'Obsidian opens dark');
  assert.equal('designBar' in asked.root, true, 'asking for a study brings the bar');
  assert.equal(asked.store['ocur-design'], 'obsidian', 'and the choice follows to the next page');
  assert.match(asked.links[0].href, /fonts\.googleapis\.com\/css2\?family=Geist/);

  const aurora = run({ hostname: 'ocur.ai', stored: { 'ocur-design': 'aurora', 'ocur-theme': 'dark' } });
  assert.equal(aurora.root.design, 'aurora');
  assert.equal(aurora.root.theme, 'light', 'Aurora opens light, whatever the current design is set to');
  assert.equal(aurora.store['ocur-theme'], 'dark', 'the current design keeps its own theme');

  const preview = run({ hostname: 'ocur-git-some-branch.vercel.app' });
  assert.equal('design' in preview.root, false);
  assert.equal('designBar' in preview.root, true, 'a preview shows the bar straight away');

  const closed = run({ hostname: 'localhost', session: { 'ocur-design-closed': '1' } });
  assert.equal('designBar' in closed.root, false, 'closed a moment ago: no bar on this page');

  // Prism has pages of its own: asking for it is a move to the same page there
  const prism = run({ hostname: 'ocur.ai', search: '?design=prism', pathname: '/de/pricing/' });
  assert.deepEqual(prism.went, ['/prism/pricing']);
  assert.equal('ocur-design' in prism.store, false, 'the classic pages keep their own design');
  assert.deepEqual(run({ hostname: 'ocur.ai', search: '?design=prism', pathname: '/privacy' }).went, ['/prism']);
  assert.deepEqual(asked.went, [], 'no other design leaves the page');

  const junk = run({ hostname: 'ocur.ai', search: '?design=<script>' });
  assert.equal('design' in junk.root, false);
  assert.equal('ocur-design' in junk.store, false, 'an unknown name is never stored');
});

test('a study never styles the current design', () => {
  for (const study of ['aurora', 'obsidian']) {
    const scope = `html[data-design='${study}']`;
    const list = selectors(read(`src/designs/${study}.css`));
    assert.ok(list.length > 40, `${study}.css has rules`);
    for (const selector of list) {
      for (const part of parts(selector)) {
        assert.ok(part.startsWith(scope), `${study}.css: “${part}” is not scoped to ${scope}`);
      }
    }
  }
});

test('the shared rules exist only for a study or for the bar', () => {
  assert.match(read('src/designs/designs.css'), /@import '\.\/bar\.css';/, 'the bar’s own rules come with the shared ones');
  for (const file of ['designs.css', 'bar.css']) {
    const list = selectors(read(`src/designs/${file}`));
    assert.ok(list.length > 5, `${file} has rules`);
    for (const selector of list) {
      for (const part of parts(selector)) {
        // .dz-* elements are the preview's own; everything else needs a flag on <html>
        const own = /^\.dz-[a-z-]+/.test(part) && !/[\s>+~]\.(?!dz-)/.test(part);
        const flagged = /^html(\[data-design(-bar|='(aurora|obsidian|prism)')?\]|:not\(\[data-design\]\))/.test(part);
        assert.ok(own || flagged, `${file}: “${part}” would reach the current design`);
      }
    }
  }
});

test('the three stylesheets are loaded in order, after the site’s own', () => {
  const main = read('src/main.js');
  const order = ['./style.css', './designs/designs.css', './designs/aurora.css', './designs/obsidian.css'].map((file) =>
    main.indexOf(`import '${file}';`),
  );
  assert.ok(order.every((index) => index >= 0), 'all four are imported');
  assert.deepEqual([...order].sort((a, b) => a - b), order);
});

// ------------------------------------------------------------------ Prism

const PRISM_PAGES = ['/', '/product', '/pricing', '/faq', '/contact'];
const prismFile = (path) => `prism${path === '/' ? '' : path}/index.html`;
const prism = (path) => load(fillPartials(read(prismFile(path))));

test('the bar finds the same page in Prism and the way back', () => {
  assert.equal(prismPath('/'), '/prism');
  assert.equal(prismPath('/pricing'), '/prism/pricing');
  assert.equal(prismPath('/pricing/'), '/prism/pricing');
  assert.equal(prismPath('/de'), '/prism', 'Prism is English only');
  assert.equal(prismPath('/de/faq'), '/prism/faq');
  assert.equal(prismPath('/privacy'), '/prism', 'a page Prism does not draw goes to its home page');
  assert.equal(classicPath('/prism'), '/');
  assert.equal(classicPath('/prism/'), '/');
  assert.equal(classicPath('/prism/contact'), '/contact');
  for (const path of PRISM_PAGES) assert.equal(classicPath(prismPath(path)), path);
});

test('every Prism page is a preview: not indexed, canonical to the public page', () => {
  for (const path of PRISM_PAGES) {
    const $ = prism(path);
    const name = prismFile(path);
    assert.equal($('html').attr('data-study'), 'prism', `${name} is marked as a study`);
    assert.equal($('html').attr('lang'), 'en');
    assert.match($('meta[name="robots"]').attr('content') || '', /noindex.*nofollow/, `${name} asks not to be indexed`);
    assert.equal($('link[rel="canonical"]').length, 1);
    assert.equal($('link[rel="canonical"]').attr('href'), `https://ocur.ai${path === '/' ? '/' : path}`, `${name} points at the public page`);
    assert.equal($('link[rel="alternate"][hreflang]').length, 0);
    assert.equal($('script[type="application/ld+json"]').length, 0);
    assert.equal($('main h1').length, 1, `${name} has one headline`);
    assert.ok($('title').text().trim().length > 10);
    assert.equal($('script[src="/src/prism/main.js"]').length, 1, `${name} loads Prism’s own script`);
    assert.equal($('script[src="/src/main.js"]').length, 0, 'and not the classic one');
    assert.equal($('link[href*="style.css"]').length, 0);
  }
});

test('a Prism page carries the bar and keeps its visitor inside Prism', () => {
  for (const path of PRISM_PAGES) {
    const $ = prism(path);
    assert.deepEqual(
      $('#dz-bar [data-design-pick]')
        .toArray()
        .map((button) => $(button).attr('data-design-pick')),
      DESIGNS,
    );
    const nav = $('#pz-nav a[href^="/"]')
      .toArray()
      .map((link) => $(link).attr('href'));
    assert.ok(nav.length >= 5, 'the nav links to the other pages');
    for (const href of nav) assert.match(href, /^\/prism(\/|$)/, `${prismFile(path)}: the nav leaves Prism at ${href}`);
    // links inside the page: a marketing page has a Prism twin, so use it
    $('main a[href^="/"], .pz-menu a[href^="/"]').each((_, link) => {
      const href = $(link).attr('href');
      const to = href.split(/[?#]/)[0];
      assert.ok(!['/product', '/pricing', '/faq', '/contact'].includes(to), `${prismFile(path)}: ${href} leaves Prism for a page it draws itself`);
    });
    assert.equal($('.pz-gl').length, 1, 'one canvas for the lens');
    assert.equal($('.pz-glass .pz-glass').length, 0, 'no pane inside a pane: the inner one would have nothing to frost');
  }
});

test('the Prism pricing and contact pages keep the hooks the shared scripts drive', () => {
  const pricing = prism('/pricing');
  for (const [interval, plan, count] of [
    ['data-solo-interval', 'data-solo-plan', 3],
    ['data-billing-interval', 'data-company-plan', 3],
  ]) {
    assert.ok(pricing(`[${interval}]`).length >= 2);
    const cards = pricing(`[${plan}]`);
    assert.equal(cards.length, count);
    cards.each((_, card) => {
      for (const part of ['.g-price', '.g-price-alt', '.g-price-saving']) assert.equal(pricing(card).find(part).length, 1);
      const buy = pricing(card).find('a[href^="https://app.ocur.ai"]');
      assert.equal(buy.length, 1);
      assert.match(buy.attr('href'), new RegExp(`plan=${pricing(card).attr(plan)}&checkout=1`));
    });
  }
  // the same prices as the classic page, card by card
  const classic = english('/pricing');
  for (const plan of ['starter', 'pro', 'pro-plus']) {
    assert.equal(pricing(`[data-solo-plan="${plan}"] .g-price`).text(), classic(`[data-solo-plan="${plan}"] .g-price`).text());
  }
  for (const plan of ['team', 'growth', 'scale']) {
    assert.equal(pricing(`[data-company-plan="${plan}"] .g-price`).text(), classic(`[data-company-plan="${plan}"] .g-price`).text());
  }

  const contact = prism('/contact');
  const form = contact('#g-talk');
  const original = english('/contact')('#g-talk');
  assert.equal(form.attr('action'), original.attr('action'));
  assert.equal(form.attr('data-endpoint'), original.attr('data-endpoint'));
  const names = (root) =>
    root
      .find('[name]')
      .toArray()
      .map((field) => field.attribs.name)
      .sort();
  assert.deepEqual(names(form), names(original), 'the same fields reach the founder');
  assert.equal(form.find('.g-talk-status[role="status"]').length, 1);
  assert.equal(form.find('.g-talk-plan').length, 1);
  assert.equal(contact('#talk').length, 1, 'the pricing cards link to #talk');
});
