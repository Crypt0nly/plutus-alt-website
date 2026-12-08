// One design, and one preview. Prism is the site's design
// (tests/site.test.mjs). Flute, the other glass design, is kept as a preview
// on pages of its own (docs/glass-designs.md), reached only by its address:
// the bar that once switched between designs is gone, and these tests keep
// it gone. They also guard the promise that the site is untouched by the
// preview, which lives only under its own path (/flute), where no search
// engine is asked to look.
import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { load } from 'cheerio';
import { fillPartials } from '../scripts/lib/partials.mjs';
import { english, german, fileFor, PAGES } from './pages.mjs';

const read = (path) => readFileSync(new URL(`../${path}`, import.meta.url), 'utf8');
const exists = (path) => existsSync(new URL(`../${path}`, import.meta.url));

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

// ------------------------------------------------- the preview: Flute

const STUDY = 'flute';
const PREFIX = 'fl';
const STUDY_PAGES = ['/', '/product', '/pricing', '/faq', '/contact'];
const studyFile = (path) => `${STUDY}${path === '/' ? '' : path}/index.html`;
const page = (path) => load(fillPartials(read(studyFile(path))));

const headScripts = ($) =>
  $('head script:not([type="application/ld+json"])')
    .toArray()
    .map((element) => $(element).html())
    .join('\n');

// ------------------------------------------------- no bar, no selector

test('no page carries a design bar or a way to pick a design', () => {
  const pages = [
    ...PAGES.flatMap((path) => [
      [`${path} (en)`, english(path)],
      [`${path} (de)`, german(path)],
    ]),
    ...STUDY_PAGES.map((path) => [studyFile(path), page(path)]),
  ];
  for (const [name, $] of pages) {
    assert.equal($('#dz-bar, .dz-bar, [class*="dz-"]').length, 0, `${name}: no bar`);
    assert.equal($('[data-design-pick]').length, 0, `${name}: nothing to pick a design with`);
    const head = headScripts($);
    assert.doesNotMatch(head, /ocur-design|designBar|dataset\.design|[?&]design=|get\(['"]design['"]\)/, `${name}: the head decides nothing about designs`);
    for (const attribute of ['data-design', 'data-design-bar']) {
      assert.equal($('html').attr(attribute), undefined, `${name}: no ${attribute} on <html>`);
    }
  }
});

test('the bar’s files are gone, and nothing still makes room for it', () => {
  for (const gone of ['partials/design-bar.html', 'partials/design-head.html', 'src/designs/bar.css', 'src/designs/switch.js', 'src/designs']) {
    assert.equal(exists(gone), false, `${gone} is gone`);
  }
  const sources = [
    ...['prism', STUDY].flatMap((folder) => readdirSync(new URL(`../src/${folder}`, import.meta.url)).map((file) => `src/${folder}/${file}`)),
    ...readdirSync(new URL('../partials', import.meta.url)).map((file) => `partials/${file}`),
    ...PAGES.map(fileFor),
    ...STUDY_PAGES.map(studyFile),
  ];
  assert.ok(sources.length > 20);
  for (const file of sources) {
    const text = read(file);
    assert.doesNotMatch(text, /--dz-bar|dz-bar|designs\/|design-bar|design-head|initDesignSwitch/, `${file} still knows the bar`);
    // the two offsets the pages kept only for the bar's height
    assert.doesNotMatch(text, /--pz-top|--fl-top/, `${file} still makes room for the bar`);
  }
});

test('asking for a design in the address does nothing', () => {
  // the head scripts of a public page, run against a small stand-in for the
  // browser: whatever ?design= says, nobody is sent anywhere, nothing is
  // stored and nothing is marked on <html> beyond theme and motion
  for (const path of PAGES) {
    const $ = load(fillPartials(read(fileFor(path))));
    const scripts = $('head script:not([type="application/ld+json"]):not([src])')
      .toArray()
      .map((element) => $(element).html());
    for (const search of ['?design=flute', '?design=current', '?design=prism']) {
      const store = {};
      const went = [];
      const root = { classList: { add() {} }, dataset: {} };
      const storage = (bag) => ({ getItem: (key) => (key in bag ? bag[key] : null), setItem: (key, value) => (bag[key] = value) });
      for (const script of scripts) {
        // the tracking pixel loads a script of its own; it reads no address
        if (/twq|ads-twitter/.test(script)) continue;
        new Function('document', 'window', 'location', 'localStorage', 'sessionStorage', 'URLSearchParams', 'navigation', script)(
          { documentElement: root },
          { matchMedia: () => ({ matches: false }), addEventListener() {} },
          { hostname: 'localhost', search, pathname: path, href: `http://localhost${path}${search}`, replace: (to) => went.push(to), assign: (to) => went.push(to) },
          storage(store),
          storage({}),
          URLSearchParams,
          undefined,
        );
      }
      assert.deepEqual(went, [], `${path}${search}: stays where it is`);
      assert.deepEqual(Object.keys(store), [], `${path}${search}: stores nothing`);
      assert.deepEqual(Object.keys(root.dataset).sort(), ['theme'], `${path}${search}: marks only the theme`);
    }
  }
});

// The inline scripts of a page's <head>, run against a small stand-in for
// the browser.
function headScript(path, marker) {
  const $ = load(fillPartials(read(fileFor(path))));
  const script = $('head script')
    .toArray()
    .map((element) => $(element).html())
    .find((text) => text.includes(marker));
  assert.ok(script, `${path}: a head script mentions ${marker}`);
  return ({ hostname = 'ocur.ai', search = '', pathname = path, stored = {}, session = {}, dark = false } = {}) => {
    const store = { ...stored };
    const went = [];
    const classes = [];
    const root = { classList: { add: (name) => classes.push(name) }, dataset: {} };
    const document = { documentElement: root };
    const window = { matchMedia: (query) => ({ matches: dark && /dark/.test(query) }), addEventListener() {} };
    const storage = (bag) => ({ getItem: (key) => (key in bag ? bag[key] : null), setItem: (key, value) => (bag[key] = value) });
    new Function('document', 'window', 'location', 'localStorage', 'sessionStorage', 'URLSearchParams', script)(
      document,
      window,
      { hostname, search, pathname, href: `https://${hostname}${pathname}${search}`, replace: (to) => went.push(to) },
      storage(store),
      storage({ ...session }),
      URLSearchParams,
    );
    return { root: root.dataset, classes, store, went };
  };
}

test('the site resolves its theme before first paint, apart from the preview’s', () => {
  for (const path of PAGES) {
    const run = headScript(path, 'ocur-theme');
    assert.equal(run().root.theme, 'light', `${path}: light unless the system or the visitor says otherwise`);
    assert.equal(run({ dark: true }).root.theme, 'dark', 'the system’s choice');
    assert.equal(run({ dark: true, stored: { 'ocur-theme': 'light' } }).root.theme, 'light', 'the visitor’s choice wins');
    assert.equal(run({ stored: { 'ocur-theme': 'dark' } }).root.theme, 'dark');
    assert.equal(run({ stored: { 'ocur-theme-flute': 'dark', 'ocur-theme-prism': 'dark' } }).root.theme, 'light', 'the preview keeps a theme of its own');
    assert.equal(run({ stored: { 'ocur-theme': 'sepia' } }).root.theme, 'light', 'anything else is not a theme');
    assert.ok(run().classes.includes('js'));
  }
});

test('the site loads its own design, and nothing of the preview', () => {
  for (const file of ['src/prism/main.js', 'src/prism/reading.js', 'src/prism/chrome.js']) {
    const script = read(file);
    assert.doesNotMatch(script, new RegExp(`['"]\\.\\./${STUDY}/`), `${file} loads nothing of ${STUDY}`);
  }
  assert.match(read('src/prism/main.js'), /import '\.\/prism\.css';/);
});

test('nothing on the site leads to the preview', () => {
  const inside = new RegExp(`^/${STUDY}(/|$)`);
  for (const path of PAGES) {
    for (const [language, $] of [
      ['en', english(path)],
      ['de', german(path)],
    ]) {
      $('a[href]').each((_, link) => {
        assert.doesNotMatch($(link).attr('href'), inside, `${path} (${language}) links to the preview`);
      });
    }
  }
});

test('the designs before Prism are retired, and Prism’s preview addresses lead to the site', () => {
  for (const gone of [
    'src/main.js',
    'src/hero.js',
    'src/product-showcase.js',
    'src/product-showcase.css',
    'src/legal.js',
    'src/legal.css',
    'src/designs/designs.css',
    'src/designs/aurora.css',
    'src/designs/obsidian.css',
    'partials/head.html',
    'partials/final.html',
    'partials/designs.html',
    'prism/index.html',
  ]) {
    assert.equal(exists(gone), false, `${gone} is gone`);
  }
  const { redirects } = JSON.parse(read('vercel.json'));
  const to = (source) => redirects.find((rule) => rule.source === source);
  assert.equal(to('/prism').destination, '/');
  for (const path of ['/product', '/pricing', '/faq', '/contact']) {
    const rule = to(`/prism${path}`);
    assert.equal(rule.destination, path);
    assert.notEqual(rule.permanent, true, 'not permanent: the address may be wanted again');
  }
});

// ------------------------------------------------- Flute, on its own pages

test('every page of the preview is a preview: not indexed, canonical to the public page', () => {
  for (const path of STUDY_PAGES) {
    const $ = page(path);
    const name = studyFile(path);
    assert.equal($('html').attr('data-study'), STUDY, `${name} is marked as a study`);
    assert.equal($('html').attr('lang'), 'en');
    assert.match($('meta[name="robots"]').attr('content') || '', /noindex.*nofollow/, `${name} asks not to be indexed`);
    assert.equal($('link[rel="canonical"]').length, 1);
    assert.equal($('link[rel="canonical"]').attr('href'), `https://ocur.ai${path === '/' ? '/' : path}`, `${name} points at the public page`);
    assert.equal($('link[rel="alternate"][hreflang]').length, 0);
    assert.equal($('script[type="application/ld+json"]').length, 0);
    assert.equal($('main h1').length, 1, `${name} has one headline`);
    assert.ok($('title').text().trim().length > 10);
    assert.equal($('title').text(), english(path)('title').text(), `${name} keeps the public page’s title`);
    assert.equal($(`script[src="/src/${STUDY}/main.js"]`).length, 1, `${name} loads the design’s own script`);
    assert.equal($('script[src]').length, 1, 'and no other: not the site’s');
    assert.equal($('link[href*="style.css"]').length, 0);
    assert.match(headScripts($), new RegExp(`ocur-theme-${STUDY}`), `${name} keeps a theme of its own`);
  }
});

test('a page of the preview keeps its visitor inside it', () => {
  const inside = new RegExp(`^/${STUDY}(/|$)`);
  for (const path of STUDY_PAGES) {
    const $ = page(path);
    const name = studyFile(path);
    const nav = $(`#${PREFIX}-nav a[href^="/"]`)
      .toArray()
      .map((link) => $(link).attr('href'));
    assert.ok(nav.length >= 5, 'the nav links to the other pages');
    for (const href of nav) assert.match(href, inside, `${name}: the nav leaves ${STUDY} at ${href}`);
    // links inside the page: a marketing page has a twin here, so use it
    $(`main a[href^="/"], .${PREFIX}-menu a[href^="/"], .${PREFIX}-foot a[href^="/"]`).each((_, link) => {
      const href = $(link).attr('href');
      const to = href.split(/[?#]/)[0];
      assert.ok(!['/product', '/pricing', '/faq', '/contact'].includes(to), `${name}: ${href} leaves ${STUDY} for a page it draws itself`);
    });
    assert.equal($(`canvas.${PREFIX}-gl`).length, 1, 'one canvas for the sheet of glass');
    assert.equal($(`.${PREFIX}-still`).length, 1, 'and a still picture for where WebGL is not available');
    assert.equal($(`.${PREFIX}-glass .${PREFIX}-glass`).length, 0, 'no pane inside a pane: the inner one would have nothing to frost');
    assert.equal($(`.${PREFIX}-theme`).length >= 1, true, `${name} has a theme switch`);
    // the site's classes never turn up in the preview's markup
    const foreign = $('[class*="pz-"]')
      .toArray()
      .filter((element) => $(element).attr('class').split(/\s+/).some((token) => token.startsWith('pz-')));
    assert.equal(foreign.length, 0, `${name} uses classes of the site’s design`);
  }
});

test('the preview styles only its own pages', () => {
  const css = read(`src/${STUDY}/${STUDY}.css`);
  const list = selectors(css);
  assert.ok(list.length > 200, `${STUDY}.css has rules`);
  // the hooks the shared scripts write prices and the form's state into
  // (.g-…) are only ever styled inside one of the preview's own elements
  for (const selector of list) {
    for (const part of parts(selector)) {
      if (/\.g-/.test(part)) assert.match(part, new RegExp(`^\\.${PREFIX}(-[a-z]+)*[.\\s]`), `${STUDY}.css: “${part}” is not scoped to the preview`);
    }
  }
  const script = read(`src/${STUDY}/main.js`);
  assert.match(script, new RegExp(`import '\\./${STUDY}\\.css';`));
  assert.doesNotMatch(script, /style\.css|\.\.\/prism\//, 'nothing of the game’s stylesheet or of the site’s design');
});

test('the preview’s pricing and contact pages keep the hooks the shared scripts drive', () => {
  const pricing = page('/pricing');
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
  assert.equal(pricing('[data-ladder-pick]').length, 2, 'the two ladders can be told apart');
  assert.deepEqual(
    pricing('[data-ladder]')
      .toArray()
      .map((ladder) => [ladder.attribs['data-ladder'], 'hidden' in ladder.attribs]),
    [
      ['solo', false],
      ['company', true],
    ],
  );
  // the same prices as the site's page, card by card
  const site = english('/pricing');
  for (const plan of ['starter', 'pro', 'pro-plus']) {
    assert.equal(pricing(`[data-solo-plan="${plan}"] .g-price`).text(), site(`[data-solo-plan="${plan}"] .g-price`).text());
  }
  for (const plan of ['team', 'growth', 'scale']) {
    assert.equal(pricing(`[data-company-plan="${plan}"] .g-price`).text(), site(`[data-company-plan="${plan}"] .g-price`).text());
  }

  const contact = page('/contact');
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

test('the preview tells the same story as the home page', () => {
  // the four promises about control and the products
  const site = english('/');
  const $ = page('/');
  const text = $('main').text().replace(/\s+/g, ' ');
  for (const phrase of ['Asks before anything important', 'Every action on the record', 'Only what you connect', 'Your data stays yours', 'oDrops', 'oWorlds']) {
    assert.ok(text.includes(phrase), `${STUDY} home page says “${phrase}”`);
    assert.ok(site('main').text().includes(phrase), `…as the site’s does`);
  }
  assert.ok($('main a[href="https://app.ocur.ai/?auth=sign-up"]').length >= 2, `${STUDY} home page asks to start free`);
});
